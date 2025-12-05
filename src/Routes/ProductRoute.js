import express from "express";
import {
  createProduct,
  getProducts,
  getProductBySlug,
  updateProduct,
  deleteProduct,
  getProductsWithCategoryFilter,
  togglePromotedStatus,
} from "../Controllers/ProductController.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

// Admin routes for product management
router.post(
  "/",
  upload({ folder: "products" }).single("image"),
  handleMulterError,
  createProduct
);
router.post(
  "/:slug",
  upload({ folder: "products" }).single("image"),
  handleMulterError,
  updateProduct
);
router.delete("/:slug", deleteProduct);
router.post("/:slug/toggle-promoted", togglePromotedStatus);

// Main route for frontend - returns products with pagination and all categories
router.get("/", getProductsWithCategoryFilter);

// Category filtered products with pagination
router.get("/category/:categorySlug", getProductsWithCategoryFilter);

// Get single product details by slug - new route to match frontend expectation
router.get("/:slug", getProductBySlug);

// Get single product details by slug - legacy route (keeping for backward compatibility)
router.get("/product/:slug", getProductBySlug);

export default router;
