import jwt from "jsonwebtoken";

// Read after dotenv initialization. Reject legacy tokens issued without a session.
const issuer = "booknook:session-v1";

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }
  return secret;
}

/**
 * Middleware to verify JWT token in Authorization header
 */
export function verifyToken(req, res, next) {
  let secret;
  try {
    secret = jwtSecret();
  } catch {
    return res.status(500).json({ success: false, message: "JWT configuration error" });
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No authorization token provided.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, secret, { issuer, algorithms: ["HS256"] });
    if (typeof decoded.email !== "string" || !decoded.email.trim()) {
      return res.status(403).json({ success: false, message: "Invalid token identity" });
    }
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
  return jwt.sign(payload, jwtSecret(), { issuer, expiresIn: "7d" });
}
