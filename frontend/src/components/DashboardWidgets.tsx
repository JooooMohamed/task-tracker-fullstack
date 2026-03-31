import { useState, useEffect, useCallback } from "react";
import api from "@/utils/api";
import { IFocusStats, IActivity } from "@/types/task";
import { useTaskStore } from "@/store/taskStore";
import {
  Timer,
  Flame,
  TrendingUp,
  CalendarClock,
  Activity,
  CheckCircle2,
  AlertTriangle,
  GripVertical,
  Eye,
  EyeOff,
  BarChart3,
} from "lucide-react";

interface WidgetConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
}

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: "streak", label: "Focus Streak", visible: true, order: 0 },
  { id: "focusToday", label: "Focus Today", visible: true, order: 1 },
  { id: "upcoming", label: "Upcoming Deadlines", visible: true, order: 2 },
  { id: "recentActivity", label: "Recent Activity", visible: true, order: 3 },
  { id: "productivity", label: "Weekly Productivity", visible: true, order: 4 },
  { id: "overdue", label: "Overdue Tasks", visible: true, order: 5 },
];

export default function DashboardWidgets() {
  const tasks = useTaskStore((s) => s.tasks);
  const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_WIDGETS);
  const [focusStats, setFocusStats] = useState<IFocusStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<IActivity[]>([]);
  const [isConfiguring, setIsConfiguring] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("dashboardWidgets");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Merge with defaults to handle new widgets
        const merged = DEFAULT_WIDGETS.map((dw) => {
          const existing = parsed.find((p: WidgetConfig) => p.id === dw.id);
          return existing
            ? { ...dw, visible: existing.visible, order: existing.order }
            : dw;
        });
        merged.sort((a: WidgetConfig, b: WidgetConfig) => a.order - b.order);
        setWidgets(merged);
      } catch {}
    }
  }, []);

  const saveWidgets = useCallback((w: WidgetConfig[]) => {
    setWidgets(w);
    localStorage.setItem("dashboardWidgets", JSON.stringify(w));
  }, []);

  const toggleWidget = (id: string) => {
    const updated = widgets.map((w) =>
      w.id === id ? { ...w, visible: !w.visible } : w,
    );
    saveWidgets(updated);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, activityRes] = await Promise.all([
          api.get("/api/focus/stats"),
          api.get("/api/activity/recent"),
        ]);
        setFocusStats(statsRes.data);
        setRecentActivity(activityRes.data);
      } catch {}
    };
    fetchData();
  }, []);

  const now = new Date();
  const overdueTasks = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "completed",
  );
  const upcomingTasks = tasks
    .filter(
      (t) =>
        t.dueDate && new Date(t.dueDate) >= now && t.status !== "completed",
    )
    .sort(
      (a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime(),
    )
    .slice(0, 5);

  const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  const visibleWidgets = widgets.filter((w) => w.visible);

  const renderWidget = (wid: string) => {
    switch (wid) {
      case "streak":
        return (
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Flame size={16} className="text-orange-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Focus Streak
              </span>
            </div>
            <div className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {focusStats?.streak || 0}
              <span className="text-sm font-normal text-gray-400 ml-1">
                days
              </span>
            </div>
          </div>
        );

      case "focusToday":
        return (
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Timer size={16} className="text-rose-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Focus Today
              </span>
            </div>
            <div className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {focusStats?.today.minutes || 0}
              <span className="text-sm font-normal text-gray-400 ml-1">
                min
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {focusStats?.today.sessions || 0} sessions
            </p>
          </div>
        );

      case "upcoming":
        return (
          <div className="glass-card p-4 col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <CalendarClock size={16} className="text-blue-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Upcoming Deadlines
              </span>
            </div>
            {upcomingTasks.length === 0 ? (
              <p className="text-xs text-gray-400">No upcoming deadlines</p>
            ) : (
              <div className="space-y-2">
                {upcomingTasks.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-gray-700 dark:text-gray-300 truncate flex-1">
                      {t.title}
                    </span>
                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                      {new Date(t.dueDate!).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "recentActivity":
        return (
          <div className="glass-card p-4 col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <Activity size={16} className="text-indigo-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Recent Activity
              </span>
            </div>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-gray-400">No recent activity</p>
            ) : (
              <div className="space-y-2">
                {recentActivity.slice(0, 5).map((a) => (
                  <div key={a._id} className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {a.user.name}
                    </span>
                    <span className="text-gray-400">
                      {a.action.replace(/_/g, " ")}
                    </span>
                    {a.details && (
                      <span className="text-gray-500 truncate">
                        — {a.details}
                      </span>
                    )}
                    <span className="text-gray-400 ml-auto shrink-0">
                      {timeAgo(a.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "productivity":
        return (
          <div className="glass-card p-4 col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={16} className="text-emerald-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Weekly Focus
              </span>
            </div>
            <div className="flex items-end gap-1 h-16">
              {(focusStats?.weeklyTrend || []).map((d, i) => {
                const maxMin = Math.max(
                  ...(focusStats?.weeklyTrend || []).map((x) => x.totalMinutes),
                  1,
                );
                const height = (d.totalMinutes / maxMin) * 100;
                return (
                  <div
                    key={i}
                    className="flex-1 flex flex-col items-center gap-1"
                  >
                    <div
                      className="w-full bg-indigo-500/20 dark:bg-indigo-400/20 rounded-t"
                      style={{ height: `${Math.max(height, 4)}%` }}
                    >
                      <div
                        className="w-full bg-indigo-500 dark:bg-indigo-400 rounded-t transition-all"
                        style={{ height: `${Math.max(height, 4)}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-gray-400">
                      {new Date(d._id).toLocaleDateString("en-US", {
                        weekday: "narrow",
                      })}
                    </span>
                  </div>
                );
              })}
              {(!focusStats?.weeklyTrend ||
                focusStats.weeklyTrend.length === 0) && (
                <p className="text-xs text-gray-400 w-full text-center">
                  No data yet
                </p>
              )}
            </div>
          </div>
        );

      case "overdue":
        return (
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={16} className="text-red-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Overdue
              </span>
            </div>
            <div className="text-3xl font-extrabold text-red-600 dark:text-red-400">
              {overdueTasks.length}
            </div>
            {overdueTasks.length > 0 && (
              <p className="text-xs text-gray-400 mt-1 truncate">
                {overdueTasks[0].title}
                {overdueTasks.length > 1 && ` +${overdueTasks.length - 1} more`}
              </p>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-3 mb-4 sm:mb-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
          <BarChart3 size={14} />
          Dashboard
        </h3>
        <button
          onClick={() => setIsConfiguring(!isConfiguring)}
          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {isConfiguring ? "Done" : "Customize"}
        </button>
      </div>

      {isConfiguring && (
        <div className="glass-card p-4 space-y-2">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
            Toggle widgets to show/hide:
          </p>
          {widgets.map((w) => (
            <button
              key={w.id}
              onClick={() => toggleWidget(w.id)}
              className={`flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm transition-colors ${
                w.visible
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300"
                  : "bg-gray-50 dark:bg-gray-800 text-gray-400"
              }`}
            >
              {w.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              {w.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {visibleWidgets.map((w) => (
          <div
            key={w.id}
            className={
              ["upcoming", "recentActivity", "productivity"].includes(w.id)
                ? "col-span-2"
                : ""
            }
          >
            {renderWidget(w.id)}
          </div>
        ))}
      </div>
    </div>
  );
}
