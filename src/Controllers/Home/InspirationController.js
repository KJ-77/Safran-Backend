import catchAsync from "../../utils/catchAsync.js";
import AppError from "../../utils/appError.js";
import Inspiration from "../../Modules/Inspiration.model.js";

// Helper to combine uploaded files with provided gallery data
const buildGalleryItems = (req, existingGallery = []) => {
  let incomingGallery = [];
  const raw = req.body.gallery || req.body.galleryData;
  if (raw) {
    try {
      incomingGallery = typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (e) {
      // ignore, will validate below
    }
  }

  const uploadedFiles = (req.files && req.files.gallery) || [];
  let fileCursor = 0;

  if (incomingGallery.length) {
    return incomingGallery.map((item) => {
      const hasExistingImage =
        item.image && String(item.image).trim().length > 0;
      const shouldUseUploaded = !hasExistingImage && uploadedFiles[fileCursor];
      const imagePath = shouldUseUploaded
        ? `uploads/inspiration/gallery/${uploadedFiles[fileCursor++].filename}`
        : item.image || "";
      return {
        text: item.text || "",
        image: imagePath,
      };
    });
  }

  if (uploadedFiles.length) {
    // Fallback: build from files only, try to preserve existing texts by index
    return uploadedFiles.map((file, index) => ({
      text: existingGallery[index]?.text || "",
      image: `uploads/inspiration/gallery/${file.filename}`,
    }));
  }

  return existingGallery;
};

// Create Inspiration page (single document)
export const createInspiration = catchAsync(async (req, res, next) => {
  const { page_title, page_description } = req.body;

  if (!page_title || !page_description) {
    return next(
      new AppError("Please provide page_title and page_description", 400)
    );
  }

  const existing = await Inspiration.findOne();
  if (existing) {
    return next(
      new AppError(
        "Inspiration page already exists. Please use the update endpoint instead.",
        400
      )
    );
  }

  const gallery = buildGalleryItems(req, []);

  // Validate gallery items
  const allValid =
    Array.isArray(gallery) &&
    gallery.every(
      (g) =>
        g &&
        g.text &&
        g.text.trim().length > 0 &&
        g.image &&
        g.image.trim().length > 0
    );
  if (!allValid) {
    return next(
      new AppError("Each gallery item requires both image and text", 400)
    );
  }

  const doc = await Inspiration.create({
    page_title,
    page_description,
    gallery,
  });

  res.status(201).json({
    status: "success",
    message: "Inspiration page created successfully",
    data: doc,
  });
});

// Get Inspiration page
export const getInspiration = catchAsync(async (req, res) => {
  const doc = await Inspiration.findOne();
  res.status(200).json({ status: "success", data: doc || null });
});

// Update Inspiration page (upsert)
export const updateInspiration = catchAsync(async (req, res, next) => {
  const { page_title, page_description } = req.body;

  const existing = await Inspiration.findOne();

  const updateData = {};
  if (page_title !== undefined) updateData.page_title = page_title;
  if (page_description !== undefined)
    updateData.page_description = page_description;

  // Merge/replace gallery
  const newGallery = buildGalleryItems(req, existing?.gallery || []);
  if (Array.isArray(newGallery)) {
    // Validate
    const allValidUpdate = newGallery.every(
      (g) =>
        g &&
        g.text &&
        g.text.trim().length > 0 &&
        g.image &&
        g.image.trim().length > 0
    );
    if (!allValidUpdate) {
      return next(
        new AppError("Each gallery item requires both image and text", 400)
      );
    }
    updateData.gallery = newGallery;
  }

  const doc = await Inspiration.findOneAndUpdate({}, updateData, {
    new: true,
    runValidators: true,
    upsert: true,
  });

  res.status(200).json({
    status: "success",
    message: "Inspiration page updated successfully",
    data: doc,
  });
});

// Delete Inspiration page
export const deleteInspiration = catchAsync(async (req, res, next) => {
  const doc = await Inspiration.findOneAndDelete({});
  if (!doc) {
    return next(new AppError("No Inspiration page found to delete", 404));
  }
  res
    .status(200)
    .json({ status: "success", message: "Deleted successfully", data: null });
});
