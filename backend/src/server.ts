import dotenv from "dotenv";
dotenv.config(); // ✅ Load .env before anything else
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import express from "express";
import mongoose from "mongoose";
import path from "path";
import taskRoutes from "./routes/tasks.routes";
import authRoutes from "./routes/auth.routes";
import plannerRoutes from "./routes/planner.routes";
import analyticsRoutes from "./routes/analytics.routes";
import boardRoutes from "./routes/board.routes";
import focusRoutes from "./routes/focus.routes";
import commentRoutes from "./routes/comment.routes";
import activityRoutes from "./routes/activity.routes";
import labelRoutes from "./routes/label.routes";
import notificationRoutes from "./routes/notification.routes";
import templateRoutes from "./routes/template.routes";
import { ServerApiVersion } from "mongodb";

const app = express();
const PORT = process.env.PORT || 5001;

// Security middleware
app.use(helmet());

// Rate limiting – general: 100 req / 15 min per IP
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

// Stricter limiter for auth endpoints: 20 req / 15 min
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many auth attempts, please try again later." },
});

// Middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(generalLimiter);

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Root route
app.get("/", (_req, res) => {
  res.send("API is running...");
});

// API Routes
app.use("/api/tasks", taskRoutes);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/focus", focusRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/labels", labelRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/templates", templateRoutes);

// 404 handler (must be last)
app.use((req, res) => {
  res.status(404).send("Route not found");
});
// MongoDB connection
const clientOptions = {
  serverApi: ServerApiVersion.v1,
};

mongoose
  .connect(process.env.MONGO_URI as string, clientOptions)
  .then(() => {
    console.log("✅ Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
  });
