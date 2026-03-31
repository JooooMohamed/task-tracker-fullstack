import { Request, Response } from "express";
import Notification from "../models/notification.model";
import Task from "../models/task.model";

// GET /api/notifications
export const getNotifications = async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 30;
    const notifications = await Notification.find({
      user: (req as any).user.id,
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("task", "title");
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/notifications/unread-count
export const getUnreadCount = async (req: Request, res: Response) => {
  try {
    const count = await Notification.countDocuments({
      user: (req as any).user.id,
      read: false,
    });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/notifications/:id/read
export const markAsRead = async (req: Request, res: Response) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: (req as any).user.id },
      { read: true },
      { new: true },
    );
    if (!notification) return res.status(404).json({ message: "Not found" });
    res.json(notification);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/notifications/read-all
export const markAllAsRead = async (req: Request, res: Response) => {
  try {
    await Notification.updateMany(
      { user: (req as any).user.id, read: false },
      { read: true },
    );
    res.json({ message: "All marked as read" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/notifications/:id
export const deleteNotification = async (req: Request, res: Response) => {
  try {
    await Notification.findOneAndDelete({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/notifications/check-deadlines  (called by cron or manually)
export const checkDeadlines = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
    const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Tasks due within 1 hour
    const dueSoon = await Task.find({
      user: userId,
      status: { $ne: "completed" },
      dueDate: { $gte: now, $lte: oneHourLater },
    });

    for (const task of dueSoon) {
      const exists = await Notification.findOne({
        user: userId,
        task: task._id,
        type: "due_soon",
        createdAt: { $gte: new Date(now.getTime() - 60 * 60 * 1000) },
      });
      if (!exists) {
        await Notification.create({
          user: userId,
          type: "due_soon",
          title: "Task Due Soon",
          message: `"${task.title}" is due within the next hour`,
          task: task._id,
        });
      }
    }

    // Overdue tasks
    const overdue = await Task.find({
      user: userId,
      status: { $ne: "completed" },
      dueDate: { $lt: now },
    });

    for (const task of overdue) {
      const exists = await Notification.findOne({
        user: userId,
        task: task._id,
        type: "overdue",
        createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      });
      if (!exists) {
        await Notification.create({
          user: userId,
          type: "overdue",
          title: "Task Overdue",
          message: `"${task.title}" is past its due date`,
          task: task._id,
        });
      }
    }

    // Tasks due within 24 hours
    const dueToday = await Task.find({
      user: userId,
      status: { $ne: "completed" },
      dueDate: { $gte: oneHourLater, $lte: oneDayLater },
    });

    for (const task of dueToday) {
      const exists = await Notification.findOne({
        user: userId,
        task: task._id,
        type: "due_soon",
        createdAt: { $gte: new Date(now.getTime() - 12 * 60 * 60 * 1000) },
      });
      if (!exists) {
        await Notification.create({
          user: userId,
          type: "due_soon",
          title: "Task Due Today",
          message: `"${task.title}" is due within 24 hours`,
          task: task._id,
        });
      }
    }

    res.json({ message: "Deadline check complete" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
