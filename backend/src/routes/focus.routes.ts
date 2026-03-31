import express from "express";
import {
  startSession,
  stopSession,
  getActiveSession,
  getTaskSessions,
  getFocusStats,
} from "../controllers/focus.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();
router.use(protect);

router.post("/start", startSession);
router.put("/:id/stop", stopSession);
router.get("/active", getActiveSession);
router.get("/stats", getFocusStats);
router.get("/task/:taskId", getTaskSessions);

export default router;
