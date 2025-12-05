import express from "express";
import {
  createInspiration,
  getInspiration,
  updateInspiration,
  deleteInspiration,
} from "../Controllers/Home/InspirationController.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

// Multiple file uploads for gallery
const inspirationUpload = upload({ folder: "inspiration" }).fields([
  { name: "gallery", maxCount: 50 },
]);

router.get("/", getInspiration);
router.post("/", inspirationUpload, handleMulterError, createInspiration);
router.patch("/", inspirationUpload, handleMulterError, updateInspiration);
router.delete("/", deleteInspiration);

export default router;
