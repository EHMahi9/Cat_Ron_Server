import { Router } from "express";
import { generateToken, verifyToken } from "../middleware/auth.js";

const router = Router();

/**
 * POST /jwt - Issue JWT token for logged in user
 */
router.post("/jwt", (req, res) => {
  try {
    const { email, name, id } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required to generate JWT token.",
      });
    }

    const payload = {
      email: email.trim().toLowerCase(),
      name: name || "BookNook Member",
      id: id || null,
    };

    const token = generateToken(payload);

    return res.status(200).json({
      success: true,
      token,
      user: payload,
    });
  } catch (error) {
    console.error("Error generating JWT token:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating token",
      error: error.message,
    });
  }
});

/**
 * GET /auth/me - Verify current token and return user data
 */
router.get("/me", verifyToken, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

export default router;
