import dotenv from "dotenv";
dotenv.config(); // ✅ Load .env before anything else
import cors from "cors";

import express from "express";
import mongoose from "mongoose";
import taskRoutes from "./routes/tasks.routes";
import authRoutes from "./routes/auth.routes";
import { ServerApiVersion } from "mongodb";

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Root route
app.get("/", (_req, res) => {
  res.send("API is running...");
});

// API Routes
app.use("/api/tasks", taskRoutes);
app.use("/api/auth", authRoutes);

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
