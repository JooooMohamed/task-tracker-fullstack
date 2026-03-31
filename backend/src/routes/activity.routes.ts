import express from "express";
import {
  getTaskActivity,
  getRecentActivity,
} from "../controllers/activity.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();
router.use(protect);

router.get("/recent", getRecentActivity);
router.get("/task/:taskId", getTaskActivity);

export default router;
