import HomeHero from "../../Modules/HomeHero.model.js";
import Features from "../../Modules/Features.model.js";
import AboutUs from "../../Modules/AboutUs.model.js";
import Career from "../../Modules/Career.model.js";

/**
 * Get all home page content (Hero, Features, AboutUs, Career)
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} Combined home page content
 */
export const getHomeContent = async (req, res) => {
  try {
    // Fetch data from all models
    const heroData = await HomeHero.findOne().sort({ createdAt: -1 });
    const featuresData = await Features.findOne();
    const aboutUsData = await AboutUs.findOne();
    const careerData = await Career.findOne();

    // Prepare response object
    const homeContent = {
      hero: heroData || null,
      features: featuresData || null,
      about_us: aboutUsData || null,
      career: careerData || null,
    };

    return res.status(200).json(homeContent);
  } catch (error) {
    console.error("Error fetching home content:", error);
    return res.status(500).json({
      message: "Failed to fetch home content",
      error: error.message,
    });
  }
};
