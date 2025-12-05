import catchAsync from "../../utils/catchAsync.js";
import AppError from "../../utils/appError.js";
import AboutUs from "../../Modules/AboutUs.model.js";
import { getFullFilePath } from "../../upload/upload.js";

// Create new about us section
export const createAboutUs = catchAsync(async (req, res, next) => {
  const { about_us } = req.body;

  // Validate about_us array
  if (!about_us || !Array.isArray(about_us) || !about_us.length) {
    return next(new AppError("Please provide at least one about_us item", 400));
  }

  // Check if about_us already exists
  const existingAboutUs = await AboutUs.findOne();
  if (existingAboutUs) {
    return next(
      new AppError(
        "About Us section already exists. Please use the update endpoint instead.",
        400
      )
    );
  }

  const aboutUsData = {
    about_us,
  };

  // Handle image upload if present
  if (req.file) {
    aboutUsData.image = getFullFilePath(req, 'about-us', 'image');
  }

  const aboutUsSection = await AboutUs.create(aboutUsData);

  res.status(201).json({
    status: "success",
    message: "About Us section created successfully",
    data: aboutUsSection,
  });
});

// Get about us section
export const getAboutUs = catchAsync(async (req, res) => {
  const aboutUsSection = await AboutUs.findOne();

  res.status(200).json({
    status: "success",
    data: aboutUsSection || null,
  });
});

// Update about us section
export const updateAboutUs = catchAsync(async (req, res, next) => {
  const { about_us } = req.body;

  // Validate about_us array if provided
  if (about_us && (!Array.isArray(about_us) || !about_us.length)) {
    return next(new AppError("Please provide at least one about_us item", 400));
  }

  const updateData = {};

  // Only update fields that are provided
  if (about_us) {
    updateData.about_us = about_us;
  }

  // Handle image upload if present
  if (req.file) {
    updateData.image = getFullFilePath(req, 'about-us', 'image');
  }

  // Find and update about us section
  const aboutUsSection = await AboutUs.findOneAndUpdate({}, updateData, {
    new: true, // Return the updated document
    runValidators: true, // Run validators on update
    upsert: true, // Create if doesn't exist
  });

  res.status(200).json({
    status: "success",
    message: "About Us section updated successfully",
    data: aboutUsSection,
  });
});

// Delete about us section
export const deleteAboutUs = catchAsync(async (req, res, next) => {
  const aboutUsSection = await AboutUs.findOneAndDelete({});

  if (!aboutUsSection) {
    return next(new AppError("No About Us section found", 404));
  }

  res.status(204).json({
    status: "success",
    data: null,
  });
});
