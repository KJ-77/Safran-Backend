import express from "express";
import {
  createOrder,
  getUserOrders,
  getOrderDetails,
  updateOrderStatus,
  resendOrderConfirmation,
} from "../Controllers/OrderController.js";
import { Identifier } from "../middlewares/Identifications.js";
import { AdminIdentifier } from "../middlewares/AdminIdentifications.js";

const router = express.Router();

// User routes require user authentication
router.use(Identifier);

// Create order (Checkout)
router.post("/checkout", createOrder);

// Get user's order history
router.get("/", getUserOrders);

// Get single order details
router.get("/:orderId", getOrderDetails);

// Resend order confirmation email
router.post("/resend-confirmation/:orderNumber", resendOrderConfirmation);

// Admin routes require admin authentication
router.put("/:orderId/status", AdminIdentifier, updateOrderStatus);

export default router;
