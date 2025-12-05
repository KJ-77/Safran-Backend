import express from "express";
import {
  createAboutUs,
  getAboutUs,
  updateAboutUs,
  deleteAboutUs,
} from "../Controllers/Home/AboutUsController.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

// About Us routes
router.get("/", getAboutUs);
router.post("/", upload({ folder: 'about-us' }).single('image'), handleMulterError, createAboutUs);
router.patch("/", upload({ folder: 'about-us' }).single('image'), handleMulterError, updateAboutUs);
router.delete("/", deleteAboutUs);

export default router;
