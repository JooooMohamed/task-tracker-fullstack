import { Response } from "express";
import FocusSession from "../models/focusSession.model";
import Task from "../models/task.model";
import Activity from "../models/activity.model";
import { AuthRequest } from "../middleware/auth.middleware";

/** POST /api/focus/start — start a focus or break session */
export const startSession = async (req: AuthRequest, res: Response) => {
  try {
    const { taskId, type = "focus", duration = 25 } = req.body;
    if (!taskId) return res.status(400).json({ message: "taskId is required" });

    const task = await Task.findOne({
      _id: taskId,
      user: req.user!._id,
    });
    if (!task) return res.status(404).json({ message: "Task not found" });

    // End any active session for this user first
    await FocusSession.updateMany(
      { user: req.user!._id, endTime: { $exists: false } },
      { $set: { endTime: new Date(), completed: false } },
    );

    const session = await FocusSession.create({
      user: req.user!._id,
      task: taskId,
      startTime: new Date(),
      type,
      duration,
      completed: false,
    });

    return res.status(201).json(session);
  } catch (error) {
    console.error("Start focus session error:", error);
    return res.status(500).json({ message: "Failed to start session" });
  }
};

/** PUT /api/focus/:id/stop — stop a running session */
export const stopSession = async (req: AuthRequest, res: Response) => {
  try {
    const session = await FocusSession.findOne({
      _id: req.params.id,
      user: req.user!._id,
    });
    if (!session) return res.status(404).json({ message: "Session not found" });

    const now = new Date();
    const elapsedMs = now.getTime() - session.startTime.getTime();
    const elapsedMinutes = Math.round(elapsedMs / 60000);

    session.endTime = now;
    session.duration = elapsedMinutes;
    session.completed =
      req.body.completed ?? elapsedMinutes >= session.duration;
    await session.save();

    // Update actual minutes on the task (only for focus sessions)
    if (session.type === "focus" && elapsedMinutes > 0) {
      await Task.findByIdAndUpdate(session.task, {
        $inc: { actualMinutes: elapsedMinutes },
      });
    }

    // Log activity if completed
    if (session.completed && session.type === "focus") {
      await Activity.create({
        task: session.task,
        user: req.user!._id,
        action: "focus_completed",
        details: `Completed ${elapsedMinutes}m focus session`,
      });
    }

    return res.json(session);
  } catch (error) {
    console.error("Stop focus session error:", error);
    return res.status(500).json({ message: "Failed to stop session" });
  }
};

/** GET /api/focus/active — get any currently running session */
export const getActiveSession = async (req: AuthRequest, res: Response) => {
  try {
    const session = await FocusSession.findOne({
      user: req.user!._id,
      endTime: { $exists: false },
    }).populate("task", "title");

    return res.json(session || null);
  } catch (error) {
    console.error("Get active session error:", error);
    return res.status(500).json({ message: "Failed to get active session" });
  }
};

/** GET /api/focus/task/:taskId — get sessions for a specific task */
export const getTaskSessions = async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await FocusSession.find({
      task: req.params.taskId,
      user: req.user!._id,
      endTime: { $exists: true },
    }).sort({ createdAt: -1 });

    const totalMinutes = sessions.reduce(
      (sum, s) => sum + (s.duration || 0),
      0,
    );
    const completedSessions = sessions.filter((s) => s.completed).length;

    return res.json({ sessions, totalMinutes, completedSessions });
  } catch (error) {
    console.error("Get task sessions error:", error);
    return res.status(500).json({ message: "Failed to get sessions" });
  }
};

/** GET /api/focus/stats — focus stats for analytics */
export const getFocusStats = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!._id;

    // Today's stats
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [todaySessions, allSessions, weeklyAgg] = await Promise.all([
      FocusSession.find({
        user: userId,
        type: "focus",
        endTime: { $gte: todayStart },
      }),
      FocusSession.find({
        user: userId,
        type: "focus",
        completed: true,
      }),
      FocusSession.aggregate([
        {
          $match: {
            user: userId,
            type: "focus",
            completed: true,
            endTime: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$endTime" },
            },
            totalMinutes: { $sum: "$duration" },
            sessions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const todayMinutes = todaySessions.reduce(
      (sum, s) => sum + (s.duration || 0),
      0,
    );
    const todayCompleted = todaySessions.filter((s) => s.completed).length;
    const totalMinutes = allSessions.reduce(
      (sum, s) => sum + (s.duration || 0),
      0,
    );
    const totalCompleted = allSessions.length;

    // Current streak (consecutive days with at least 1 completed session)
    let streak = 0;
    const dayMs = 24 * 60 * 60 * 1000;
    const checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);

    for (let i = 0; i < 365; i++) {
      const dayStart = new Date(checkDate.getTime() - i * dayMs);
      const dayEnd = new Date(dayStart.getTime() + dayMs);
      const hasSession = allSessions.some(
        (s) => s.endTime && s.endTime >= dayStart && s.endTime < dayEnd,
      );
      if (hasSession) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return res.json({
      today: { minutes: todayMinutes, sessions: todayCompleted },
      allTime: { minutes: totalMinutes, sessions: totalCompleted },
      streak,
      weeklyTrend: weeklyAgg,
    });
  } catch (error) {
    console.error("Get focus stats error:", error);
    return res.status(500).json({ message: "Failed to get focus stats" });
  }
};
