import express from "express";
import {
  createCareer,
  getCareer,
  updateCareer,
  deleteCareer,
  submitApplication,
} from "../Controllers/Home/CareerController.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

// Career routes
router.get("/", getCareer);
router.post(
  "/",
  upload({ folder: "careers" }).single("image"),
  handleMulterError,
  createCareer
);
router.patch(
  "/",
  upload({ folder: "careers" }).single("image"),
  handleMulterError,
  updateCareer
);
router.delete("/", deleteCareer);

// Career application route
router.post("/apply", submitApplication);

export default router;
