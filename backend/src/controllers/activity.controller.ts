import { Response } from "express";
import Activity from "../models/activity.model";
import { AuthRequest } from "../middleware/auth.middleware";

/** GET /api/activity/task/:taskId — activity feed for a task */
export const getTaskActivity = async (req: AuthRequest, res: Response) => {
  try {
    const activities = await Activity.find({ task: req.params.taskId })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json(activities);
  } catch (error) {
    console.error("Get task activity error:", error);
    return res.status(500).json({ message: "Failed to get activity" });
  }
};

/** GET /api/activity/recent — recent activity for the user's tasks */
export const getRecentActivity = async (req: AuthRequest, res: Response) => {
  try {
    const activities = await Activity.find({ user: req.user!._id })
      .populate("user", "name email")
      .populate("task", "title")
      .sort({ createdAt: -1 })
      .limit(30);

    return res.json(activities);
  } catch (error) {
    console.error("Get recent activity error:", error);
    return res.status(500).json({ message: "Failed to get recent activity" });
  }
};
