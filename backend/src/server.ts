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
app.use(express.json());

// Routes
console.log("Registering task routes...");
app.use(cors());
app.use("/api/tasks", taskRoutes);
app.use("/api/auth", authRoutes);

app.use((req, res) => {
  res.status(404).send("Route not found");
});

app.get("/", (_req, res) => {
  res.send("API is running...");
});

console.log("MONGO_URI:", process.env.MONGO_URI);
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
