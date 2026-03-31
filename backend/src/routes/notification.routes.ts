import express from "express";
import { protect } from "../middleware/auth.middleware";
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  checkDeadlines,
} from "../controllers/notification.controller";

const router = express.Router();

router.use(protect);
router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);
router.put("/read-all", markAllAsRead);
router.put("/:id/read", markAsRead);
router.delete("/:id", deleteNotification);
router.post("/check-deadlines", checkDeadlines);

export default router;
