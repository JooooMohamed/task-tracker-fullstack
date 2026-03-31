import { Request, Response } from "express";
import Task from "../models/task.model";
import { AuthRequest } from "../middleware/auth.middleware";

/**
 * AI-powered daily planner.
 * Generates a smart daily schedule by analysing the user's incomplete tasks,
 * factoring in priority, due-date urgency, estimated duration, and a
 * configurable work-day length.
 *
 * POST /api/planner/generate
 * Body (optional): { workStartHour?: number, workEndHour?: number, breakMinutes?: number }
 */
export const generateDailyPlan = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    const {
      workStartHour = 9,
      workEndHour = 17,
      breakMinutes = 15,
    } = req.body || {};

    // Fetch all incomplete tasks for the user
    const tasks = await Task.find({
      user: userId,
      status: { $ne: "completed" },
    }).lean();

    if (tasks.length === 0) {
      return res.json({
        message: "No pending tasks to schedule.",
        schedule: [],
        stats: {
          totalTasks: 0,
          scheduledTasks: 0,
          unscheduledTasks: 0,
          totalMinutes: 0,
        },
      });
    }

    // ─── Scoring Algorithm ──────────────────────────────────
    // Each task gets a score; higher = should be scheduled first.
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const scored = tasks.map((task) => {
      let score = 0;

      // 1. Priority weight (high=30, medium=15, low=5)
      const priorityWeights: Record<string, number> = {
        high: 30,
        medium: 15,
        low: 5,
      };
      score += priorityWeights[task.priority || "medium"] || 15;

      // 2. Due-date urgency
      if (task.dueDate) {
        const due = new Date(task.dueDate);
        const hoursUntilDue =
          (due.getTime() - now.getTime()) / (1000 * 60 * 60);

        if (hoursUntilDue < 0) {
          // Overdue — highest urgency
          score += 50;
        } else if (hoursUntilDue < 24) {
          score += 40;
        } else if (hoursUntilDue < 48) {
          score += 25;
        } else if (hoursUntilDue < 168) {
          // Within a week
          score += 10;
        }
      }

      // 3. Status boost – in-progress tasks get a bump to maintain momentum
      if (task.status === "in-progress") {
        score += 20;
      }

      // 4. Short-task bias: if est ≤ 30 min give slight bump (quick wins)
      const est = task.estimatedMinutes || 30; // default 30m if unset
      if (est <= 30) {
        score += 5;
      }

      return {
        _id: task._id,
        title: task.title,
        description: task.description,
        priority: task.priority || "medium",
        status: task.status,
        dueDate: task.dueDate,
        tags: task.tags,
        estimatedMinutes: est,
        score,
      };
    });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // ─── Time-block Packing ─────────────────────────────────
    const totalWorkMinutes = (workEndHour - workStartHour) * 60;
    let availableMinutes = totalWorkMinutes;
    const schedule: Array<{
      startTime: string;
      endTime: string;
      task: (typeof scored)[0];
      type: "task" | "break";
    }> = [];

    let cursor = new Date(todayStart);
    cursor.setHours(workStartHour, 0, 0, 0);

    const scheduledIds: string[] = [];

    for (const task of scored) {
      if (availableMinutes <= 0) break;

      const taskDuration = Math.min(task.estimatedMinutes, availableMinutes);
      const startTime = new Date(cursor);
      const endTime = new Date(cursor.getTime() + taskDuration * 60 * 1000);

      schedule.push({
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        task,
        type: "task",
      });

      scheduledIds.push(String(task._id));
      cursor = new Date(endTime);
      availableMinutes -= taskDuration;

      // Add break between tasks (except after last task)
      if (availableMinutes > breakMinutes && breakMinutes > 0) {
        const breakStart = new Date(cursor);
        const breakEnd = new Date(cursor.getTime() + breakMinutes * 60 * 1000);
        schedule.push({
          startTime: breakStart.toISOString(),
          endTime: breakEnd.toISOString(),
          task: {
            _id: "break",
            title: "Break",
            description: "Take a short break",
            priority: "low",
            status: "pending",
            dueDate: undefined,
            tags: [],
            estimatedMinutes: breakMinutes,
            score: 0,
          } as any,
          type: "break",
        });
        cursor = new Date(breakEnd);
        availableMinutes -= breakMinutes;
      }
    }

    const unscheduled = scored.filter(
      (t) => !scheduledIds.includes(String(t._id)),
    );

    // ─── AI Insights ────────────────────────────────────────
    const insights: string[] = [];
    const overdueTasks = scored.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now,
    );
    if (overdueTasks.length > 0) {
      insights.push(
        `⚠️ You have ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""}. They've been prioritized at the top of your schedule.`,
      );
    }

    const highPriorityCount = scored.filter(
      (t) => t.priority === "high",
    ).length;
    if (highPriorityCount > 3) {
      insights.push(
        `🔥 ${highPriorityCount} high-priority tasks detected. Consider delegating or rescheduling some.`,
      );
    }

    const totalEstimated = scored.reduce(
      (acc, t) => acc + t.estimatedMinutes,
      0,
    );
    if (totalEstimated > totalWorkMinutes) {
      insights.push(
        `📊 Your tasks total ${totalEstimated} min but your work day is ${totalWorkMinutes} min. ${unscheduled.length} task${unscheduled.length !== 1 ? "s" : ""} couldn't be scheduled today.`,
      );
    }

    const quickWins = scored.filter(
      (t) => t.estimatedMinutes <= 15 && t.status === "pending",
    );
    if (quickWins.length > 0) {
      insights.push(
        `⚡ ${quickWins.length} quick win${quickWins.length > 1 ? "s" : ""} (≤15 min) available. Knocking these out first builds momentum!`,
      );
    }

    return res.json({
      schedule,
      unscheduled,
      insights,
      stats: {
        totalTasks: scored.length,
        scheduledTasks: scheduledIds.length,
        unscheduledTasks: unscheduled.length,
        totalMinutes: totalEstimated,
        availableMinutes: totalWorkMinutes,
      },
      config: { workStartHour, workEndHour, breakMinutes },
    });
  } catch (error) {
    console.error("Planner endpoint error:", error);
    return res.status(500).json({ message: "Failed to generate daily plan" });
  }
};
