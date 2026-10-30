import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "booknook_super_secure_jwt_secret_key_2026_b14_a8";

/**
 * Middleware to verify JWT token in Authorization header
 */
export function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No authorization token provided.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: "Invalid or expired authorization token.",
      error: error.message,
    });
  }
}

/**
 * Generate a JWT token for authenticated users
 */
export function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}
