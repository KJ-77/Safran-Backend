import express from "express";
import {
  createFeatures,
  getFeatures,
  updateFeatures,
  deleteFeatures,
} from "../Controllers/Home/FeaturesController.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

// Features routes
router.get("/", getFeatures);
router.post("/", upload({ folder: 'features' }).single('image'), handleMulterError, createFeatures);
router.patch("/", upload({ folder: 'features' }).single('image'), handleMulterError, updateFeatures);
router.delete("/", deleteFeatures);

export default router;
