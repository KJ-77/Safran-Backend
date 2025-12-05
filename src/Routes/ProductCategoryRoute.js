import express from "express";
import {
  createProductCategory,
  getProductCategories,
  getProductCategoryById,
  updateProductCategory,
  deleteProductCategory,
  getProductsByCategory,
} from "../Controllers/ProductCategoryController.js";
import { upload, handleMulterError } from '../upload/upload.js';

const router = express.Router();

router.post("/", upload({ folder: 'categories' }).single('image'), handleMulterError, createProductCategory);
router.get("/", getProductCategories);
router.get("/:slug", getProductCategoryById);
router.post("/:slug", upload({ folder: 'categories' }).single('image'), handleMulterError, updateProductCategory);
router.delete("/:slug", deleteProductCategory);
router.get("/products/:slug", getProductsByCategory);

export default router;
