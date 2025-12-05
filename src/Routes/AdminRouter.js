import express from "express";
import {
  adminLogin,
  adminLogout,
  verifyAdminToken,
} from "../Controllers/Auth/AdminLoginController.js";
import { createNewAdmin } from "../Controllers/Auth/AdminController.js";
import {
  getAdmins,
  getAdminById,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  getAllUsers,
  getUserById,
  getUserCart,
  getUserOrders,
  updateOrderStatus,
  createOrderFromCart,
} from "../Controllers/Auth/AdminUserController.js";
import { AdminIdentifier } from "../middlewares/AdminIdentifications.js";
import { addSecurityHeaders } from "../middlewares/securityHeadersMiddleware.js";
import { loginLimiter } from "../middlewares/loginLimiter.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

router.use(addSecurityHeaders);

// Admin auth routes
router.post("/login", adminLogin);
router.post("/logout", adminLogout);

// Protected admin routes
router.use(AdminIdentifier); // All routes below require admin authentication

// Admin management (only super_admin)
router.post("/create", createNewAdmin);

// User management routes with permission checks
router.get("/users", getAdmins);
router.get("/users/:id", getAdminById);
router.post("/create", upload({ folder: 'admins' }).single('image'), handleMulterError, createAdmin);
router.post("/users/:id", upload({ folder: 'admins' }).single('image'), handleMulterError, updateAdmin);
router.delete("/users/:id", deleteAdmin);

// Regular user management routes for super_admin
router.get("/regular-users", getAllUsers);
router.get("/regular-users/:id", getUserById);
router.get("/regular-users/:userId/cart", getUserCart);
router.get("/regular-users/:userId/orders", getUserOrders);

// Order management routes
router.post("/users/:userId/create-order", createOrderFromCart);
router.put("/orders/:orderId/status", updateOrderStatus);

router.get("/verify", verifyAdminToken);

export default router;
