import Admin from "../../Modules/Admin.model.js";
import { hashPassword } from "../../utils/hashing.js";
import { getUsers } from "../../Services/crud/UserService.js";
import User from "../../Modules/User.model.js";
import Cart from "../../Modules/Cart.model.js";
import Order from "../../Modules/Order.model.js";
import transporter from "../../middlewares/SendMail.js";
import { getFullFilePath } from "../../upload/upload.js";

// Get all admin users
export const getAdmins = async (req, res) => {
  try {
    console.log("getAdmins called by admin:", req.admin);

    // Only super admin can view admin list
    if (req.admin.role !== "super_admin") {
      console.log("Access denied: Not a super admin");
      return res.status(403).json({
        status: 403,
        success: false,
        message: "Only super admin can access admin list",
      });
    }

    const admins = await Admin.find()
      .select(
        "-password -failedLoginAttempts -accountLocked -accountLockedUntil"
      )
      .sort("-createdAt");
    console.log(`Found ${admins.length} admin users`);

    res.status(200).json({
      status: 200,
      success: true,
      message: "Admin users retrieved successfully",
      data: admins,
    });
  } catch (error) {
    console.error("Error getting admin users:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving admin users",
    });
  }
};

// Get single admin by ID
export const getAdminById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(
      `Getting admin with ID: ${id}, requested by: ${req.admin.email}`
    );

    // Only super admin can view admin details
    if (req.admin.role !== "super_admin") {
      console.log("Access denied: Not a super admin");
      return res.status(403).json({
        status: 403,
        success: false,
        message: "Only super admin can access admin details",
      });
    }

    const admin = await Admin.findById(id).select(
      "-password -failedLoginAttempts -accountLocked -accountLockedUntil"
    );

    if (!admin) {
      console.log(`Admin not found with ID: ${id}`);
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Admin user not found",
      });
    }

    console.log(`Admin found: ${admin.email}`);
    res.status(200).json({
      status: 200,
      success: true,
      message: "Admin user retrieved successfully",
      data: admin,
    });
  } catch (error) {
    console.error("Error getting admin user:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving admin user",
    });
  }
};

// Create new admin
export const createAdmin = async (req, res) => {
  try {
    const { fullName, email, password, role, phoneNumber } = req.body;

    // Only super admin can create admin users
    if (req.admin.role !== "super_admin") {
      return res.status(403).json({
        status: 403,
        success: false,
        message: "Only super admin can create admin users",
      });
    }

    // Check if admin with email already exists
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(409).json({
        status: 409,
        success: false,
        message: "Admin with this email already exists",
      });
    }

    // Prepare admin data
    const adminData = {
      fullName,
      email,
      password: await hashPassword(password),
      role,
      phoneNumber,
    };

    // Handle image upload if present
    if (req.file) {
      adminData.profileImage = getFullFilePath(req, 'admins', 'image');
    }

    // Create new admin
    const newAdmin = new Admin(adminData);
    await newAdmin.save();

    // Return admin without sensitive data
    const adminResponse = {
      _id: newAdmin._id,
      fullName: newAdmin.fullName,
      email: newAdmin.email,
      role: newAdmin.role,
      phoneNumber: newAdmin.phoneNumber,
      profileImage: newAdmin.profileImage,
      createdAt: newAdmin.createdAt,
    };

    res.status(201).json({
      status: 201,
      success: true,
      message: "Admin user created successfully",
      data: adminResponse,
    });
  } catch (error) {
    console.error("Error creating admin user:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while creating admin user",
    });
  }
};

// Update admin
export const updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, email, password, role, phoneNumber } = req.body;

    // Only super admin can update admin users
    if (req.admin.role !== "super_admin") {
      return res.status(403).json({
        status: 403,
        success: false,
        message: "Only super admin can update admin users",
      });
    }

    // Find admin
    const admin = await Admin.findById(id);
    if (!admin) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Admin user not found",
      });
    }

    // Check email uniqueness if changing
    if (email !== admin.email) {
      const existingAdmin = await Admin.findOne({ email });
      if (existingAdmin) {
        return res.status(409).json({
          status: 409,
          success: false,
          message: "Another admin with this email already exists",
        });
      }
    }

    // Update fields
    admin.fullName = fullName;
    admin.email = email;
    admin.role = role;
    admin.phoneNumber = phoneNumber;

    // Handle image upload if present
    if (req.file) {
      admin.profileImage = getFullFilePath(req, 'admins', 'image');
    }

    // Update password if provided
    if (password) {
      admin.password = await hashPassword(password);
    }

    await admin.save();

    // Return updated admin without sensitive data
    const adminResponse = {
      _id: admin._id,
      fullName: admin.fullName,
      email: admin.email,
      role: admin.role,
      phoneNumber: admin.phoneNumber,
      profileImage: admin.profileImage,
      updatedAt: admin.updatedAt,
    };

    res.status(200).json({
      status: 200,
      success: true,
      message: "Admin user updated successfully",
      data: adminResponse,
    });
  } catch (error) {
    console.error("Error updating admin user:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while updating admin user",
    });
  }
};

// Delete admin
export const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    // Only super admin can delete admin users
    if (req.admin.role !== "super_admin") {
      return res.status(403).json({
        status: 403,
        success: false,
        message: "Only super admin can delete admin users",
      });
    }

    // Prevent deleting self
    if (id === req.admin._id.toString()) {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "You cannot delete your own admin account",
      });
    }

    // Find and delete admin
    const admin = await Admin.findByIdAndDelete(id);
    if (!admin) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Admin user not found",
      });
    }

    res.status(200).json({
      status: 200,
      success: true,
      message: "Admin user deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting admin user:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while deleting admin user",
    });
  }
};

// Get all regular users
export const getAllUsers = async (req, res) => {
  try {
    // Get query parameters
    const { search, searchField, isVerified, page = 1, limit = 10 } = req.query;

    // Build query
    let query = {};

    // Add search filter if provided
    if (search) {
      if (searchField === "name") {
        // Search by name only
        query.fullName = { $regex: search, $options: "i" };
      } else if (searchField === "phone") {
        // Search by phone only
        query.phoneNumber = { $regex: search, $options: "i" };
      } else {
        // Search across multiple fields (default)
        query.$or = [
          { fullName: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
          { phoneNumber: { $regex: search, $options: "i" } },
        ];
      }
    }

    // Add verification status filter if provided
    if (isVerified !== undefined) {
      // Convert string 'true'/'false' to boolean
      query.verified = isVerified === "true";
    }

    // Calculate pagination values
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Execute query with pagination
    const users = await User.find(query)
      .select("-password -verificationCode -forgotPasswordCode")
      .sort("-createdAt")
      .skip(skip)
      .limit(limitNum);

    // Get total count for pagination
    const total = await User.countDocuments(query);

    // Calculate total pages
    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      status: 200,
      success: true,
      message: "Users retrieved successfully",
      data: users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems: total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Error getting users:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving users",
    });
  }
};

// Get single user by ID
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    // Allow both admin and super_admin to view user details
    const user = await User.findById(id).select(
      "-password -verificationCode -forgotPasswordCode"
    );

    if (!user) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "User not found",
      });
    }

    console.log(`User found: ${user.email}`);

    res.status(200).json({
      status: 200,
      success: true,
      message: "User retrieved successfully",
      data: user,
    });
  } catch (error) {
    console.error("Error getting user:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving user",
    });
  }
};

// Add this function to get a user's cart
export const getUserCart = async (req, res) => {
  try {
    const { userId } = req.params;

    // Allow both admin and super_admin to view user cart
    // Find the user's cart and populate product details
    const cart = await Cart.findOne({ user: userId }).populate({
      path: "products.productId",
      select: "name slug price image description",
    });

    if (!cart) {
      return res.status(200).json({
        status: 200,
        success: true,
        message: "No cart found for this user",
        data: {
          _id: null,
          user: userId,
          products: [],
          total: 0,
          createdAt: null,
          updatedAt: null,
        },
      });
    }

    // Format cart data to include complete product information
    const formattedCart = {
      ...cart.toObject(),
      products: cart.products.map((item) => {
        const product = item.productId;
        return {
          _id: item._id,
          productId: {
            _id: product?._id || null,
            name: product?.name || "Unknown Product",
            slug: product?.slug || "",
            price: product?.price || 0,
            description: product?.description || "",
            image: product?.image || null,
          },
          quantity: item.quantity,
          price: item.price,
          // Additional fields for easier access
          productName: product?.name || "Unknown Product",
          image: product?.image || null,
          totalPrice: item.price * item.quantity,
        };
      }),
    };

    res.status(200).json({
      status: 200,
      success: true,
      message: "User cart retrieved successfully",
      data: formattedCart,
    });
  } catch (error) {
    console.error("Error getting user cart:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving user cart",
    });
  }
};

// Get user's orders
export const getUserOrders = async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate user ID
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    // Find user orders
    const orders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .populate("items.productId", "name slug image");

    console.log(`Found ${orders.length} orders for user ${userId}`);

    return res.status(200).json({
      status: 200,
      success: true,
      message: "User orders retrieved successfully",
      data: {
        orders: orders,
      },
    });
  } catch (error) {
    console.error("Error retrieving user orders:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve user orders",
      error: error.message,
    });
  }
};

// Update order status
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

// Create order from cart (Admin action)
export const createOrderFromCart = async (req, res) => {
  try {
    const { userId } = req.params;
    const { deliveryInfo, paymentMethod = "cash_on_delivery" } = req.body;

    // Validate required fields
    if (!deliveryInfo) {
      return res.status(400).json({
        success: false,
        message: "Delivery information is required",
      });
    }

    // Find the user's cart
    const cart = await Cart.findOne({ user: userId }).populate({
      path: "products.productId",
      select: "name slug price image description",
    });

    if (!cart || !cart.products || cart.products.length === 0) {
      return res.status(400).json({
        success: false,
        message: "User's cart is empty",
      });
    }

    // Find the user to get their details
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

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

    // Calculate totals
    const subtotal = cart.total;
    const deliveryFee = 0; // You can implement delivery fee logic here
    const total = subtotal + deliveryFee;

    // Create order
    const newOrder = new Order({
      user: userId,
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      deliveryInfo,
      paymentMethod,
      orderStatus: "pending", // All orders start as pending
    });

    await newOrder.save();

    // Send confirmation email to the user
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || "noreply@yourcompany.com",
        to: user.email,
        subject: `Order Confirmation - ${newOrder.orderNumber}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Order Confirmation</h2>
            
            <p>Dear ${user.fullName},</p>
            
            <p>We're pleased to inform you that an order has been created on your behalf by our admin team.</p>
            
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0;">Order Details</h3>
              <p><strong>Order Number:</strong> ${newOrder.orderNumber}</p>
              <p><strong>Order Date:</strong> ${new Date().toLocaleDateString()}</p>
              <p><strong>Payment Method:</strong> ${
                paymentMethod === "cash_on_delivery"
                  ? "Cash on Delivery"
                  : "Online Payment"
              }</p>
              <p><strong>Total Amount:</strong> $${total.toFixed(2)}</p>
            </div>
            
            <p>If you have any questions about this order, please contact our customer support.</p>
            
            <p>Best regards,<br>The Team</p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
    } catch (emailError) {
      console.error("Error sending order confirmation email:", emailError);
      // Don't fail the order creation if email fails
    }

    // Clear the cart after successful order creation
    cart.products = [];
    cart.total = 0;
    await cart.save();

    return res.status(201).json({
      success: true,
      message: "Order created successfully by admin",
      data: {
        orderNumber: newOrder.orderNumber,
        orderId: newOrder._id,
        total: newOrder.total,
        orderStatus: newOrder.orderStatus,
      },
    });
  } catch (error) {
    console.error("Error creating order from cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};
