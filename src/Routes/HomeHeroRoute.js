import express from "express";
import {
  createHomeHero,
  getAllHomeHeroes,
  getHomeHero,
  updateHomeHero,
  deleteHomeHero,
} from "../Controllers/Home/HomeHeroController.js";
import { upload, handleMulterError } from "../upload/upload.js";

const router = express.Router();

// Set up multer for file uploads - banner and logo
const homeHeroUpload = upload({ folder: 'home-hero' }).fields([
  { name: "banner", maxCount: 1 },
  { name: "logo", maxCount: 1 },
]);

// All routes are public for testing
router.get("/", getAllHomeHeroes);
router.get("/:id", getHomeHero);
router.post("/", homeHeroUpload, handleMulterError, createHomeHero);
router.patch("/:id", homeHeroUpload, handleMulterError, updateHomeHero);
router.delete("/:id", deleteHomeHero);

export default router;
