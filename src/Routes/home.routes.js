import express from "express";
import { getHomeContent } from "../Controllers/Home/HomeController.js";

const router = express.Router();

/**
 * @route GET /api/home
 * @desc Get all home page content (Hero, Features, AboutUs)
 * @access Public
 */
router.get("/", getHomeContent);

export default router;
