import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Google token is required",
      });
    }

    // Verify Google token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub, email, name, picture } = payload;

    // Restrict domain if needed
    if (!email.endsWith("@paruluniversity.ac.in")) {
      return res.status(403).json({
        success: false,
        message: "Only @paruluniversity.ac.in emails are allowed",
      });
    }

    // Find or create user
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        name,
        email,
        googleId: sub,
        avatar: picture,
      });
    } else {
      // Update Google ID or avatar if missing
      if (!user.googleId) user.googleId = sub;
      if (!user.avatar) user.avatar = picture;
      await user.save();
    }
    console.log("JWT secret in googleAuthController: ", process.env.JWT_SECRET);
    // Generate JWT directly here
    const jwtToken = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET ||
        "your-super-secret-jwt-key-change-this-in-production",
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      data: {
        token: jwtToken,
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          totalFilesProcessed: user.totalFilesProcessed,
          totalRecords: user.totalRecords,
          cleanRecords: user.cleanRecords,
          duplicatesFound: user.duplicatesFound,
          overallProcessed: user.overallProcessed,
        },
      },
    });
  } catch (error) {
    console.error("Error in Google OAuth:", error);
    return res.status(500).json({
      success: false,
      message: "Error processing Google authentication",
    });
  }
};
