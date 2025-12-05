import Order from "../Modules/Order.model.js";
import Cart from "../Modules/Cart.model.js";
import Product from "../Modules/Product.model.js";
import User from "../Modules/User.model.js";
import transporter from "../middlewares/SendMail.js";

// Helper function to check if user is verified
const checkUserVerified = async (userId) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      return {
        success: false,
        status: 404,
        message: "User not found",
      };
    }

    if (!user.verified) {
      return {
        success: false,
        status: 403,
        message:
          "Account not verified. Please verify your account before proceeding.",
      };
    }

    return { success: true, user };
  } catch (error) {
    console.error("Error checking user verification:", error);
    return {
      success: false,
      status: 500,
      message: "Failed to check user verification status",
    };
  }
};

// Create order from cart (Checkout)
export const createOrder = async (req, res) => {
  try {
    console.log("Starting order creation process");
    console.log("Request body:", JSON.stringify(req.body));

    const { deliveryInfo, paymentMethod = "cash_on_delivery" } = req.body;

    // Validate required fields
    if (!deliveryInfo) {
      console.log("Missing delivery info");
      return res.status(400).json({
        success: false,
        message: "Delivery information is required",
      });
    }

    console.log("Delivery info:", JSON.stringify(deliveryInfo));

    const {
      contactName,
      phoneNumber,
      street,
      city,
      country,
      state,
      postalCode,
      specialInstructions,
      preferredDeliveryTime,
    } = deliveryInfo;

    // Validate required delivery fields
    if (!contactName || !phoneNumber || !street || !city || !country) {
      console.log("Missing required delivery fields");
      return res.status(400).json({
        success: false,
        message:
          "Contact name, phone number, street, city, and country are required",
      });
    }

    // Extract user ID from auth token
    const userId = req.user?.id || req.user?._id || req.user?.userId;
    console.log("User ID:", userId);

    if (!userId) {
      console.log("User ID not found");
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Check if user is verified
    console.log("Checking user verification");
    const verificationCheck = await checkUserVerified(userId);
    if (!verificationCheck.success) {
      console.log("User verification failed:", verificationCheck.message);
      return res.status(verificationCheck.status).json({
        success: false,
        message: verificationCheck.message,
      });
    }

    // Get user's cart
    console.log("Fetching user cart");
    const cart = await Cart.findOne({ user: userId }).populate({
      path: "products.productId",
      select: "name slug price image description",
    });

    if (!cart || !cart.products || cart.products.length === 0) {
      console.log("Cart is empty");
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    console.log("Cart retrieved successfully");

    // Prepare order items from cart
    const orderItems = cart.products.map((item) => {
      const product = item.productId;
      return {
        productId: product._id,
        productName: product.name,
        productImage: product.image || null,
        quantity: item.quantity,
        unitPrice: item.price,
        totalPrice: item.price * item.quantity,
      };
    });

    console.log(`Prepared ${orderItems.length} order items`);

    // Calculate totals
    const subtotal = cart.total;
    const deliveryFee = 0; // You can implement delivery fee logic here
    const total = subtotal + deliveryFee;

    console.log("Order totals:", { subtotal, deliveryFee, total });

    // Create order
    console.log("Creating new order");
    const newOrder = new Order({
      user: userId,
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      deliveryInfo: {
        contactName,
        phoneNumber,
        street,
        city,
        state,
        postalCode,
        country,
        specialInstructions,
        preferredDeliveryTime,
      },
      paymentMethod,
      paymentStatus:
        paymentMethod === "cash_on_delivery" ? "pending" : "pending",
      orderStatus: "pending",
    });

    console.log("Saving order to database");
    try {
      await newOrder.save();
      console.log("Order saved successfully with ID:", newOrder._id);
    } catch (saveError) {
      console.error("Error saving order:", saveError);
      throw saveError;
    }

    // Send confirmation email
    try {
      console.log("Sending order confirmation email");
      await sendOrderConfirmationEmail(verificationCheck.user, newOrder);
      console.log("Email sent successfully");
    } catch (emailSendError) {
      console.error("Failed to send order confirmation email:", emailSendError);
      console.error("Email config:", {
        senderEmail: process.env.SENDER_EMAIL ? "SET" : "NOT SET",
        emailPassword: process.env.SENDER_EMAIL_PASSWORD ? "SET" : "NOT SET",
        recipientEmail: verificationCheck.user.email,
      });
      // Don't throw error to prevent order creation failure due to email issues
    }

    // Clear the cart after successful order
    console.log("Clearing user cart");
    cart.products = [];
    cart.total = 0;
    await cart.save();
    console.log("Cart cleared successfully");

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: {
        orderNumber: newOrder.orderNumber,
        orderId: newOrder._id,
        total: newOrder.total,
        orderStatus: newOrder.orderStatus,
        paymentMethod: newOrder.paymentMethod,
      },
    });
  } catch (error) {
    console.error("Error creating order:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};

// Get user's order history
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const orders = await Order.find({ user: userId })
      .populate("items.productId", "name slug image")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments({ user: userId });

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Error retrieving orders:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve orders",
      error: error.message,
    });
  }
};

// Get single order details
export const getOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      user: userId,
    }).populate("items.productId", "name slug image description");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order details retrieved successfully",
      data: order,
    });
  } catch (error) {
    console.error("Error retrieving order details:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve order details",
      error: error.message,
    });
  }
};

// Helper function to send order confirmation email
const sendOrderConfirmationEmail = async (user, order) => {
  try {
    // Check if email sending is properly configured
    if (!process.env.SENDER_EMAIL) {
      console.warn(
        "SENDER_EMAIL not configured, skipping order confirmation email"
      );
      return;
    }

    if (!user.email) {
      console.warn("User email not found, skipping order confirmation email");
      return;
    }

    const mailOptions = {
      from: process.env.SENDER_EMAIL || "noreply@yourcompany.com",
      to: user.email,
      subject: `Order Confirmation - ${order.orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Order Confirmation</h2>
          
          <p>Dear ${user.fullName || user.email},</p>
          
          <p>Thank you for your order! We have received your order and it is being processed.</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Order Details</h3>
            <p><strong>Order Number:</strong> ${order.orderNumber}</p>
            <p><strong>Order Date:</strong> ${new Date(
              order.orderDate || order.createdAt || Date.now()
            ).toLocaleDateString()}</p>
            <p><strong>Payment Method:</strong> ${
              order.paymentMethod === "cash_on_delivery"
                ? "Cash on Delivery"
                : "Online Payment"
            }</p>
            <p><strong>Total Amount:</strong> $${order.total.toFixed(2)}</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Delivery Information</h3>
            <p><strong>Contact:</strong> ${order.deliveryInfo.contactName}</p>
            <p><strong>Phone:</strong> ${order.deliveryInfo.phoneNumber}</p>
            <p><strong>Address:</strong> ${order.deliveryInfo.street}, ${
        order.deliveryInfo.city
      }, ${order.deliveryInfo.state || ""} ${
        order.deliveryInfo.postalCode || ""
      }, ${order.deliveryInfo.country}</p>
            ${
              order.deliveryInfo.specialInstructions
                ? `<p><strong>Special Instructions:</strong> ${order.deliveryInfo.specialInstructions}</p>`
                : ""
            }
            ${
              order.deliveryInfo.preferredDeliveryTime
                ? `<p><strong>Preferred Delivery Time:</strong> ${order.deliveryInfo.preferredDeliveryTime}</p>`
                : ""
            }
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Order Items</h3>
            ${order.items
              .map(
                (item) => `
              <div style="border-bottom: 1px solid #dee2e6; padding: 10px 0;">
                <p><strong>${item.productName}</strong></p>
                <p>Quantity: ${item.quantity} × $${item.unitPrice.toFixed(
                  2
                )} = $${item.totalPrice.toFixed(2)}</p>
              </div>
            `
              )
              .join("")}
          </div>
          
          <p>We will contact you soon to confirm the delivery details.</p>
          
          <p>Best regards,<br>Your Company Team</p>
        </div>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log("Order confirmation email sent successfully");
    } catch (emailSendError) {
      console.error("Failed to send order confirmation email:", emailSendError);
      console.error("Email config:", {
        senderEmail: process.env.SENDER_EMAIL ? "SET" : "NOT SET",
        emailPassword: process.env.SENDER_EMAIL_PASSWORD ? "SET" : "NOT SET",
        recipientEmail: user.email,
      });
      // Don't throw error to prevent order creation failure due to email issues
    }
  } catch (error) {
    console.error("Error preparing order confirmation email:", error);
    // Don't throw error to prevent order creation failure due to email issues
  }
};

// Update order status (Admin only)
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    // Validate order ID
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    // Validate status
    const validStatuses = ["pending", "delivered", "cancelled"];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    // Find and update the order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Update order status
    order.orderStatus = status;

    // If status is delivered, set the delivery date
    if (status === "delivered") {
      order.deliveredAt = new Date();
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        updatedAt: order.updatedAt,
      },
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: error.message,
    });
  }
};

// Resend order confirmation email
export const resendOrderConfirmation = async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Find the order
    const order = await Order.findOne({
      orderNumber,
      user: userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Get user data
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Resend confirmation email
    try {
      await sendOrderConfirmationEmail(user, order);
      console.log(`Confirmation email resent for order ${orderNumber}`);

      return res.status(200).json({
        success: true,
        message: "Order confirmation email resent successfully",
      });
    } catch (emailError) {
      console.error("Error resending confirmation email:", emailError);
      return res.status(500).json({
        success: false,
        message: "Failed to resend order confirmation email",
      });
    }
  } catch (error) {
    console.error("Error in resendOrderConfirmation:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to resend order confirmation",
      error: error.message,
    });
  }
};

// Named exports are already used above
