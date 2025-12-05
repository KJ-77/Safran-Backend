// CartRoutes.js
import express from "express";
import {
  getCart,
  addToCart,
  updateQuantity,
  removeFromCart,
  clearCart,
} from "../Controllers/CartController.js";
import { Identifier } from "../middlewares/Identifications.js";

const router = express.Router();

// All routes require authentication
router.use(Identifier);

// Get user's cart
router.get("/", getCart);

// Add item to cart
router.post("/add", addToCart);

// Update product quantity in cart
router.post("/update-quantity", updateQuantity);

// Remove item from cart
router.post("/remove", removeFromCart);

// Clear cart
router.delete("/clear", clearCart);

export default router;
