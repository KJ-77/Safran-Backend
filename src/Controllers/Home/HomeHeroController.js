import catchAsync from "../../utils/catchAsync.js";
import AppError from "../../utils/appError.js";
import HomeHero from "../../Modules/HomeHero.model.js";
import path from "path";
import { fileURLToPath } from "url";
import { getFullFilePaths } from "../../upload/upload.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create new home hero
export const createHomeHero = catchAsync(async (req, res, next) => {
  try {
    console.log("Create HomeHero request:", {
      body: req.body,
      files: req.files ? Object.keys(req.files) : "No files",
    });

    const { slogan } = req.body;
    let aboutUs;

    try {
      aboutUs = JSON.parse(req.body.about_us || "{}");
    } catch (error) {
      console.error("Failed to parse about_us JSON:", error);
      return next(new AppError("Invalid about_us JSON format", 400));
    }

    if (
      !req.files ||
      !req.files.banner ||
      !req.files.logo ||
      req.files.banner.length === 0 ||
      req.files.logo.length === 0
    ) {
      return next(new AppError("Please provide banner and logo images", 400));
    }

    // Get the full file paths for database storage
    const filePaths = getFullFilePaths(req, 'home-hero');
    const bannerPath = filePaths.banner;
    const logoPath = filePaths.logo;

    console.log("File paths:", { bannerPath, logoPath });

    const homeHero = await HomeHero.create({
      banner: bannerPath,
      logo: logoPath,
      slogan,
      about_us: aboutUs,
    });

    console.log("HomeHero created successfully:", homeHero._id);

    res.status(201).json({
      status: "success",
      message: "Home hero created successfully",
      data: homeHero,
    });
  } catch (error) {
    console.error("Error in createHomeHero:", error);
    return next(new AppError("Failed to create home hero", 500));
  }
});

// Get all home heroes
export const getAllHomeHeroes = catchAsync(async (req, res) => {
  const homeHeroes = await HomeHero.find();

  res.status(200).json({
    status: "success",
    results: homeHeroes.length,
    data: homeHeroes,
  });
});

// Get single home hero
export const getHomeHero = catchAsync(async (req, res, next) => {
  const homeHero = await HomeHero.findById(req.params.id);

  if (!homeHero) {
    return next(new AppError("No home hero found with that ID", 404));
  }

  res.status(200).json({
    status: "success",
    data: homeHero,
  });
});

// Update home hero
export const updateHomeHero = catchAsync(async (req, res, next) => {
  try {
    console.log("Update HomeHero request:", {
      id: req.params.id,
      body: req.body,
      files: req.files ? Object.keys(req.files) : "No files",
    });

    const { slogan } = req.body;
    const updateData = {};

    if (slogan) updateData.slogan = slogan;

    // Parse about_us JSON
    if (req.body.about_us) {
      try {
        updateData.about_us = JSON.parse(req.body.about_us);
      } catch (error) {
        console.error("Failed to parse about_us JSON:", error);
        return next(new AppError("Invalid about_us JSON format", 400));
      }
    }

    // Handle file uploads if present
    if (req.files) {
      console.log("Files received:", req.files);
      
      // Get the full file paths for database storage
      const filePaths = getFullFilePaths(req, 'home-hero');

      if (filePaths.banner) {
        updateData.banner = filePaths.banner;
        console.log("Banner file updated:", updateData.banner);
      }

      if (filePaths.logo) {
        updateData.logo = filePaths.logo;
        console.log("Logo file updated:", updateData.logo);
      }
    }

    console.log("Update data:", updateData);

    const homeHero = await HomeHero.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!homeHero) {
      return next(new AppError("No home hero found with that ID", 404));
    }

    console.log("HomeHero updated successfully:", homeHero._id);

    res.status(200).json({
      status: "success",
      message: "Home hero updated successfully",
      data: homeHero,
    });
  } catch (error) {
    console.error("Error in updateHomeHero:", error);
    return next(new AppError("Failed to update home hero", 500));
  }
});

// Delete home hero
export const deleteHomeHero = catchAsync(async (req, res, next) => {
  const homeHero = await HomeHero.findByIdAndDelete(req.params.id);

  if (!homeHero) {
    return next(new AppError("No home hero found with that ID", 404));
  }

  res.status(204).json({
    status: "success",
    data: null,
  });
});
