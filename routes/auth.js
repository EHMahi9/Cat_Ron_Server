import { Router } from "express";
import { generateToken, verifyToken } from "../middleware/auth.js";

const router = Router();

/**
 * Resolve identity from the server-verified session
 */
async function authenticatedUser(req) {
  const cookie = ["__Secure-better-auth.session_token", "better-auth.session_token"]
    .find((key) => typeof req.cookies?.[key] === "string" && req.cookies[key]);
  if (!cookie || !process.env.CLIENT_URL) return null;

  // Better Auth is hosted by the client. Only forward its session cookie.
  const url = new URL("/api/auth/get-session", process.env.CLIENT_URL);
  if (req.headers.origin && req.headers.origin !== url.origin) return null;
  if (url.protocol !== "https:" &&
      !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    return null;
  }

  const response = await fetch(url, {
    headers: { Cookie: `${cookie}=${encodeURIComponent(req.cookies[cookie])}` },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return null;
  const { session, user } = (await response.json()) ?? {};
  if (!user?.id || session?.userId !== user.id ||
      !(Date.parse(session.expiresAt) > Date.now()) ||
      typeof user.email !== "string" || !user.email.trim()) return null;
  return user;
}

router.post("/jwt", async (req, res) => {
  try {
    const user = await authenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, message: "Valid session required" });
    }

    const payload = {
      email: user.email.trim().toLowerCase(),
      name: user.name || "BookNook Member",
      id: user.id,
    };

    const token = generateToken(payload);

    return res.status(200).json({
      success: true,
      token,
      user: payload,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating token",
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
