import catchAsync from "../../utils/catchAsync.js";
import AppError from "../../utils/appError.js";
import Features from "../../Modules/Features.model.js";
import { getFullFilePath } from "../../upload/upload.js";

// Create new features
export const createFeatures = catchAsync(async (req, res, next) => {
  const { about_us, why_us } = req.body;

  // Validate about_us and why_us arrays
  if (!about_us || !Array.isArray(about_us) || !about_us.length) {
    return next(new AppError("Please provide at least one about_us item", 400));
  }

  if (!why_us || !Array.isArray(why_us) || !why_us.length) {
    return next(new AppError("Please provide at least one why_us item", 400));
  }

  // Check if features already exist
  const existingFeatures = await Features.findOne();
  if (existingFeatures) {
    return next(
      new AppError(
        "Features already exist. Please use the update endpoint instead.",
        400
      )
    );
  }

  const featuresData = {
    about_us,
    why_us,
  };

  // Handle image upload if present
  if (req.file) {
    featuresData.image = getFullFilePath(req, 'features', 'image');
  }

  const features = await Features.create(featuresData);

  res.status(201).json({
    status: "success",
    message: "Features created successfully",
    data: features,
  });
});

// Get features
export const getFeatures = catchAsync(async (req, res) => {
  const features = await Features.findOne();

  res.status(200).json({
    status: "success",
    data: features || null,
  });
});

// Update features
export const updateFeatures = catchAsync(async (req, res, next) => {
  const { about_us, why_us } = req.body;
  const updateData = {};

  // Only update fields that are provided
  if (about_us && Array.isArray(about_us)) {
    updateData.about_us = about_us;
  }

  if (why_us && Array.isArray(why_us)) {
    updateData.why_us = why_us;
  }

  // Handle image upload if present
  if (req.file) {
    updateData.image = getFullFilePath(req, 'features', 'image');
  }

  // Find and update features
  const features = await Features.findOneAndUpdate({}, updateData, {
    new: true, // Return the updated document
    runValidators: true, // Run validators on update
    upsert: true, // Create if doesn't exist
  });

  res.status(200).json({
    status: "success",
    message: "Features updated successfully",
    data: features,
  });
});

// Delete features
export const deleteFeatures = catchAsync(async (req, res, next) => {
  const features = await Features.findOneAndDelete({});

  if (!features) {
    return next(new AppError("No features found", 404));
  }

  res.status(204).json({
    status: "success",
    data: null,
  });
});
