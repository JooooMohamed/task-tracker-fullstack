import { Response } from "express";
import Task from "../models/task.model";
import { AuthRequest } from "../middleware/auth.middleware";

/**
 * GET /api/analytics/dashboard
 * Returns aggregated statistics for the authenticated user.
 */
export const getDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;

    // ── Totals by status ────────────────────────────────────
    const statusCounts = await Task.aggregate([
      { $match: { user: userId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const byStatus: Record<string, number> = {
      pending: 0,
      "in-progress": 0,
      completed: 0,
    };
    statusCounts.forEach((s) => (byStatus[s._id] = s.count));

    // ── Totals by priority ──────────────────────────────────
    const priorityCounts = await Task.aggregate([
      { $match: { user: userId } },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]);
    const byPriority: Record<string, number> = { low: 0, medium: 0, high: 0 };
    priorityCounts.forEach((p) => (byPriority[p._id || "medium"] = p.count));

    // ── Completion trend (last 30 days) ─────────────────────
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const completionTrend = await Task.aggregate([
      {
        $match: {
          user: userId,
          status: "completed",
          updatedAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill in missing days with 0
    const trendMap = new Map<string, number>();
    completionTrend.forEach((d) => trendMap.set(d._id, d.count));
    const dailyCompletions: { date: string; completed: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      dailyCompletions.push({ date: key, completed: trendMap.get(key) || 0 });
    }

    // ── Task creation trend (last 30 days) ──────────────────
    const creationTrend = await Task.aggregate([
      {
        $match: {
          user: userId,
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    const creationMap = new Map<string, number>();
    creationTrend.forEach((d) => creationMap.set(d._id, d.count));

    // Merge into dailyCompletions → productivityTrend
    const productivityTrend = dailyCompletions.map((d) => ({
      date: d.date,
      completed: d.completed,
      created: creationMap.get(d.date) || 0,
    }));

    // ── Overdue tasks ───────────────────────────────────────
    const now = new Date();
    const overdueCount = await Task.countDocuments({
      user: userId,
      status: { $ne: "completed" },
      dueDate: { $lt: now },
    });

    // ── Tags distribution ───────────────────────────────────
    const tagDist = await Task.aggregate([
      { $match: { user: userId } },
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    // ── Average completion time (hours) ─────────────────────
    const avgCompletion = await Task.aggregate([
      { $match: { user: userId, status: "completed" } },
      {
        $project: {
          duration: {
            $divide: [
              { $subtract: ["$updatedAt", "$createdAt"] },
              3600000, // ms → hours
            ],
          },
        },
      },
      { $group: { _id: null, avg: { $avg: "$duration" } } },
    ]);

    // ── Weekly completion (last 12 weeks) ───────────────────
    const twelveWeeksAgo = new Date();
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84);

    const weeklyTrend = await Task.aggregate([
      {
        $match: {
          user: userId,
          status: "completed",
          updatedAt: { $gte: twelveWeeksAgo },
        },
      },
      {
        $group: {
          _id: { $isoWeek: "$updatedAt" },
          year: { $first: { $isoWeekYear: "$updatedAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { year: 1, _id: 1 } },
    ]);

    const totalTasks =
      (byStatus.pending || 0) +
      (byStatus["in-progress"] || 0) +
      (byStatus.completed || 0);

    return res.json({
      totalTasks,
      byStatus,
      byPriority,
      productivityTrend,
      overdueCount,
      tagDistribution: tagDist.map((t) => ({ tag: t._id, count: t.count })),
      avgCompletionHours: avgCompletion[0]?.avg
        ? Math.round(avgCompletion[0].avg * 10) / 10
        : 0,
      weeklyTrend: weeklyTrend.map((w) => ({
        week: `W${w._id}`,
        year: w.year,
        completed: w.count,
      })),
      completionRate:
        totalTasks > 0
          ? Math.round(((byStatus.completed || 0) / totalTasks) * 100)
          : 0,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return res.status(500).json({ message: "Failed to load analytics" });
  }
};
