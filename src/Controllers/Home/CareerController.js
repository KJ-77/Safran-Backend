import catchAsync from "../../utils/catchAsync.js";
import AppError from "../../utils/appError.js";
import Career from "../../Modules/Career.model.js";
import { getFullFilePath } from "../../upload/upload.js";
import transporter from "../../middlewares/SendMail.js";

// Create new career section
export const createCareer = catchAsync(async (req, res, next) => {
  const { title, slogan, description } = req.body;

  // Validate required fields
  if (!title || !slogan || !description) {
    return next(
      new AppError("Please provide title, slogan, and description", 400)
    );
  }

  // Check if career section already exists
  const existingCareer = await Career.findOne();
  if (existingCareer) {
    return next(
      new AppError(
        "Career section already exists. Please use the update endpoint instead.",
        400
      )
    );
  }

  const careerData = {
    title,
    slogan,
    description,
  };

  // Handle image upload if present
  if (req.file) {
    careerData.image = getFullFilePath(req, "careers", "image");
  }

  const career = await Career.create(careerData);

  res.status(201).json({
    status: "success",
    message: "Career section created successfully",
    data: career,
  });
});

// Get career section
export const getCareer = catchAsync(async (req, res) => {
  const career = await Career.findOne();

  res.status(200).json({
    status: "success",
    data: career || null,
  });
});

// Update career section
export const updateCareer = catchAsync(async (req, res, next) => {
  const { title, slogan, description } = req.body;
  const updateData = {};

  // Only update fields that are provided
  if (title !== undefined) updateData.title = title;
  if (slogan !== undefined) updateData.slogan = slogan;
  if (description !== undefined) updateData.description = description;

  // Handle image upload if present
  if (req.file) {
    updateData.image = getFullFilePath(req, "careers", "image");
  }

  // Find and update career section
  const career = await Career.findOneAndUpdate({}, updateData, {
    new: true, // Return the updated document
    runValidators: true, // Run validators on update
    upsert: true, // Create if doesn't exist
  });

  res.status(200).json({
    status: "success",
    message: "Career section updated successfully",
    data: career,
  });
});

// Delete career section
export const deleteCareer = catchAsync(async (req, res, next) => {
  const career = await Career.findOneAndDelete({});

  if (!career) {
    return next(new AppError("No career section found to delete", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Career section deleted successfully",
    data: null,
  });
});

// Handle career applications
export const submitApplication = catchAsync(async (req, res, next) => {
  const { firstName, lastName, email, message } = req.body;

  // Validate required fields
  if (!firstName || !lastName || !email || !message) {
    return next(
      new AppError(
        "Please provide first name, last name, email and message",
        400
      )
    );
  }

  try {
    // Send email to Safran
    const mailOptions = {
      from: process.env.SENDER_EMAIL || "noreply@safranduliban.com",
      to: "safranduliban@gmail.com",
      subject: `New Career Application from ${firstName} ${lastName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">New Career Application</h2>
          
          <p>A new application has been submitted through the career form:</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Applicant Information</h3>
            <p><strong>Name:</strong> ${firstName} ${lastName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Message:</strong></p>
            <div style="background-color: white; padding: 15px; border-left: 4px solid #ccc;">
              ${message.replace(/\n/g, "<br>")}
            </div>
          </div>
          
          <p>You can contact the applicant directly by replying to their email address: ${email}</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      status: "success",
      message: "Application submitted successfully",
    });
  } catch (error) {
    console.error("Error sending application email:", error);
    return next(
      new AppError("Failed to send application. Please try again later.", 500)
    );
  }
});
