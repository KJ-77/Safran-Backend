import User from "../../Modules/User.model.js";
import Joi from "joi";
import { getFullFilePath } from "../../upload/upload.js";

export const updateUserProfile = async (req, res) => {
  try {
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({
        status: 401,
        success: false,
        message: "Authentication required",
        data: null,
      });
    }

    const { userId } = req.user;

    // Validation schema
    const schema = Joi.object({
      fullName: Joi.string().trim().min(2).max(100).required(),
      phoneNumber: Joi.string().trim().min(8).max(20).required(),
    });

    // Validate request body
    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        status: 400,
        success: false,
        message: error.details[0].message,
        data: null,
      });
    }

    const { fullName, phoneNumber } = value;

    // Prepare update data
    const updateData = {
      fullName,
      phoneNumber,
    };

    // Handle image upload if present
    if (req.file) {
      updateData.profileImage = getFullFilePath(req, 'profiles', 'image');
    }

    // Find and update user
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true }
    ).select(
      "-password -verificationCode -forgotPasswordCode -passwordHistory"
    );

    if (!updatedUser) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "User not found",
        data: null,
      });
    }

    return res.status(200).json({
      status: 200,
      success: true,
      message: "Profile updated successfully",
      data: {
        user: updatedUser,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while updating profile",
      data: null,
    });
  }
};
