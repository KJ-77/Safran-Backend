import {
  generateAndSendVerificationCode,
  verifyEmailCode,
} from "../../Services/crud/VerificationService.js";

export const sendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body;

    await generateAndSendVerificationCode(email);

    return res.status(200).json({
      status: 200,
      success: true,
      message: "Verification code sent successfully",
      data: null,
    });
  } catch (error) {
    // Handle specific errors
    if (error.message === "user_not_found") {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "User not found",
        data: null,
      });
    }

    if (error.message === "already_verified") {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "User already verified",
        data: null,
      });
    }

    if (error.message === "email_send_failed") {
      return res.status(500).json({
        status: 500,
        success: false,
        message: "Failed to send verification code",
        data: null,
      });
    }

    // Log the error
    console.error("Verification email error:", error);

    // Generic error response
    return res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while sending verification code",
      data: null,
    });
  }
};

export const verifyVerificationCode = async (req, res) => {
  try {
    const { email, code } = req.validatedData;

    await verifyEmailCode(email, code);

    return res.status(200).json({
      status: 200,
      success: true,
      message: "Email verified successfully",
      data: null,
    });
  } catch (error) {
    // Handle specific errors
    if (error.message === "user_not_found") {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "User not found",
        data: null,
      });
    }

    if (error.message === "already_verified") {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "User already verified",
        data: null,
      });
    }

    if (error.message === "code_not_found") {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Verification code not found. Please request a new code",
        data: null,
      });
    }

    if (error.message === "code_expired") {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Verification code expired. Please request a new code",
        data: null,
      });
    }

    if (error.message === "invalid_code") {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Invalid verification code",
        data: null,
      });
    }

    // Log the error
    console.error("Verification code error:", error);

    // Generic error response
    return res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred during verification",
      data: null,
    });
  }
};
