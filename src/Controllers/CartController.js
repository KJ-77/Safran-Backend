import Cart from "../Modules/Cart.model.js";
import Product from "../Modules/Product.model.js";
import User from "../Modules/User.model.js";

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

    return { success: true };
  } catch (error) {
    console.error("Error checking user verification:", error);
    return {
      success: false,
      status: 500,
      message: "Failed to check user verification status",
    };
  }
};

// Get user's cart
export const getCart = async (req, res) => {
  try {
    // Debug user information
    console.log("Auth user object in getCart:", req.user);

    // Extract user ID based on your JWT structure
    // Your JWT might contain id, _id, userId, or be the ID itself
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      console.log("User object structure:", req.user);
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Check if user is verified
    const verificationCheck = await checkUserVerified(userId);
    if (!verificationCheck.success) {
      return res.status(verificationCheck.status).json({
        success: false,
        message: verificationCheck.message,
      });
    }

    let cart = await Cart.findOne({ user: userId });

    // Create cart if it doesn't exist
    if (!cart) {
      try {
        cart = new Cart({
          user: userId, // Explicitly set the user ID
          products: [],
          total: 0,
        });

        await cart.save();
        console.log("Created new cart for user:", userId);
      } catch (saveError) {
        console.error("Error saving new cart:", saveError);
        return res.status(500).json({
          success: false,
          message: "Failed to create new cart",
          error: saveError.message,
        });
      }
    }

    // Populate more details if needed
    let populatedCart = await Cart.findOne({ user: userId }).populate({
      path: "products.productId",
      select: "name slug price image description",
    });

    // Format the response to have flattened structure
    if (populatedCart) {
      // Create a clean copy of the cart to avoid modifying the original document
      const formattedCart = populatedCart.toObject();

      // Process products to extract image information
      formattedCart.products = await Promise.all(
        formattedCart.products.map(async (product) => {
          const productCopy = { ...product };

          // Extract image from productId if available
          if (product.productId && product.productId.image) {
            productCopy.image =
              product.productId.image.data ||
              product.productId.image.filename ||
              "";
          }

          // Copy name, description from productId if available
          if (product.productId) {
            productCopy.name = product.productId.name;
            productCopy.description = product.productId.description;
            productCopy.slug = product.productId.slug;
            // Use the product image or the one stored directly in cart item
            productCopy.image =
              product.image ||
              (product.productId.image
                ? product.productId.image.data ||
                  product.productId.image.filename ||
                  ""
                : "");
            // Keep the productId for frontend operations
            productCopy.productId = {
              _id: product.productId._id,
              name: product.productId.name,
              slug: product.productId.slug,
              price: product.productId.price,
              description: product.productId.description,
              images: product.productId.image ? [product.productId.image] : [],
            };
          }

          return productCopy;
        })
      );

      return res.status(200).json({
        success: true,
        message: "Cart retrieved successfully",
        data: formattedCart,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Cart retrieved successfully",
      data: cart,
    });
  } catch (error) {
    console.error("Error retrieving cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cart",
      error: error.message,
    });
  }
};

// Add item to cart
export const addToCart = async (req, res) => {
  try {
    const { itemId, quantity = 1 } = req.body;

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    // Extract user ID from auth token
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Check if user is verified
    const verificationCheck = await checkUserVerified(userId);
    if (!verificationCheck.success) {
      return res.status(verificationCheck.status).json({
        success: false,
        message: verificationCheck.message,
      });
    }

    // Get the product details
    const product = await Product.findById(itemId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Get or create user's cart
    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({
        user: userId,
        products: [],
        total: 0,
      });
    }

    // Check if the product already exists in the cart
    const existingItemIndex = cart.products.findIndex(
      (item) => item.productId.toString() === itemId
    );

    if (existingItemIndex > -1) {
      // Update quantity if the item already exists
      cart.products[existingItemIndex].quantity += quantity;
    } else {
      // Add new item to cart
      cart.products.push({
        productId: itemId,
        quantity: quantity,
        price: product.price || 0,
        image: product.image || "",
      });
    }

    // Recalculate cart total
    cart.total = calculateCartTotal(cart);

    // Save updated cart
    await cart.save();

    // Return success response
    return res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      data: cart,
    });
  } catch (error) {
    console.error("Error adding product to cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add product to cart",
      error: error.message,
    });
  }
};

// Update product quantity in cart
export const updateQuantity = async (req, res) => {
  try {
    const { itemId, quantity } = req.body;

    if (!itemId || quantity === undefined) {
      return res.status(400).json({
        success: false,
        message: "Product ID and quantity are required",
      });
    }

    if (quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be at least 1",
      });
    }

    // Extract user ID from auth token
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Find user's cart
    let cart = await Cart.findOne({ user: userId });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    // Find the product in the cart
    const existingItemIndex = cart.products.findIndex(
      (item) => item.productId.toString() === itemId
    );

    if (existingItemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart",
      });
    }

    // Update the quantity
    cart.products[existingItemIndex].quantity = quantity;

    // Recalculate cart total
    cart.total = calculateCartTotal(cart);

    // Save updated cart
    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Product quantity updated successfully",
      data: cart,
    });
  } catch (error) {
    console.error("Error updating product quantity:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update product quantity",
      error: error.message,
    });
  }
};

// Helper function to calculate cart total
const calculateCartTotal = (cart) => {
  let total = 0;

  // Add product prices
  cart.products.forEach((product) => {
    total += product.price * product.quantity;
  });

  return total;
};

// Remove item from cart
export const removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.body;

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    // Extract user ID from auth token
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Find user's cart
    let cart = await Cart.findOne({ user: userId });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    // Remove the product from the cart
    cart.products = cart.products.filter(
      (product) => product.productId.toString() !== itemId
    );

    // Recalculate cart total
    cart.total = calculateCartTotal(cart);

    // Save updated cart
    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      data: cart,
    });
  } catch (error) {
    console.error("Error removing product from cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove product from cart",
      error: error.message,
    });
  }
};

// Clear cart
export const clearCart = async (req, res) => {
  try {
    // Extract user ID from auth token
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found in authentication data",
      });
    }

    // Find user's cart
    let cart = await Cart.findOne({ user: userId });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    // Clear the cart
    cart.products = [];
    cart.total = 0;

    // Save updated cart
    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: cart,
    });
  } catch (error) {
    console.error("Error clearing cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to clear cart",
      error: error.message,
    });
  }
};
