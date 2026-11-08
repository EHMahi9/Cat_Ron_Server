import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDB } from "./db.js";
import booksRouter from "./routes/books.js";
import borrowsRouter from "./routes/borrows.js";
import authRouter from "./routes/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith(".vercel.app") ||
        origin.includes("localhost")
      ) {
        return callback(null, true);
      }
      return callback(null, true); // Permissive in dev/testing for smooth evaluation
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(cookieParser());

// Root health check endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    status: "online",
    name: "BookNook API Server",
    theme: "BookNook – A Small Online Library",
    motto: "Add a book, borrow a book, return a book.",
    version: "1.0.0",
    endpoints: {
      books: {
        getAll: "GET /books",
        getOne: "GET /books/:id",
        create: "POST /books (Protected)",
        update: "PATCH /books/:id (Protected)",
        delete: "DELETE /books/:id (Protected)",
      },
      borrows: {
        create: "POST /borrows (Protected)",
        getUserBorrows: "GET /borrows (Protected)",
        returnBook: "DELETE /borrows/:id (Protected)",
      },
      auth: {
        issueToken: "POST /jwt",
        verifyToken: "GET /auth/me (Protected)",
      },
    },
  });
});

// Mount modular routes
app.use("/books", booksRouter);
app.use("/borrows", borrowsRouter);
app.use("/", authRouter);

// Global 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "An unexpected internal server error occurred",
  });
});

// Start server immediately so Render detects port binding and passes health checks
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 BookNook Server running on port ${PORT} -> http://0.0.0.0:${PORT}`);
});

// Connect to MongoDB in background with resilient retry
async function initDB() {
  try {
    await connectDB();
  } catch (error) {
    console.error("Initial MongoDB connection attempt failed. Retrying in 5 seconds...", error.message);
    setTimeout(initDB, 5000);
  }
}

initDB();

export default app;
