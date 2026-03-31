import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import api from "@/utils/api";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Clock,
  Coffee,
  Zap,
  AlertTriangle,
  BarChart3,
  RefreshCw,
  Moon,
  Sun,
  Settings,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Play,
  Trash2,
  ArrowUp,
  ArrowDown,
  SkipForward,
  Timer,
  GripVertical,
  X,
} from "lucide-react";
import { useDarkMode } from "@/context/DarkModeContext";

interface ScheduleItem {
  startTime: string;
  endTime: string;
  type: "task" | "break";
  task: {
    _id: string;
    title: string;
    description?: string;
    priority: string;
    status: string;
    dueDate?: string;
    tags?: string[];
    estimatedMinutes: number;
    score: number;
  };
}

interface PlannerResponse {
  schedule: ScheduleItem[];
  unscheduled: ScheduleItem["task"][];
  insights: string[];
  stats: {
    totalTasks: number;
    scheduledTasks: number;
    unscheduledTasks: number;
    totalMinutes: number;
    availableMinutes: number;
  };
  config: {
    workStartHour: number;
    workEndHour: number;
    breakMinutes: number;
  };
  message?: string;
}

const priorityColors: Record<string, string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200 border-red-300 dark:border-red-700",
  medium:
    "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200 border-orange-300 dark:border-orange-700",
  low: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 border-blue-300 dark:border-blue-700",
};

const priorityDot: Record<string, string> = {
  high: "bg-red-500",
  medium: "bg-orange-500",
  low: "bg-blue-500",
};

export default function Planner() {
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const initialize = useAuthStore((state) => state.initialize);
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useDarkMode();

  const [plan, setPlan] = useState<PlannerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [workStartHour, setWorkStartHour] = useState(9);
  const [workEndHour, setWorkEndHour] = useState(17);
  const [breakMinutes, setBreakMinutes] = useState(15);
  const [editingDuration, setEditingDuration] = useState<string | null>(null);
  const [durationValue, setDurationValue] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  const generatePlan = async () => {
    if (loading) return; // prevent overlapping calls
    setLoading(true);
    try {
      const response = await api.post("/api/planner/generate", {
        workStartHour,
        workEndHour,
        breakMinutes,
      });
      setPlan(response.data);
      toast.success(
        response.data.schedule?.length > 0
          ? `Plan regenerated — ${response.data.stats?.scheduledTasks ?? 0} tasks scheduled!`
          : "No pending tasks to schedule.",
      );
    } catch (error: any) {
      console.error("Failed to generate plan:", error);
      const msg =
        error?.response?.data?.message || "Failed to generate daily plan";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Always regenerate fresh when user arrives
  useEffect(() => {
    if (user) {
      generatePlan();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // ─── Task Actions ─────────────────────────────────────────
  const markComplete = async (taskId: string) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { status: "completed" });
      toast.success("Task completed!");
      await generatePlan();
    } catch {
      toast.error("Failed to update task");
    }
  };

  const startTask = async (taskId: string) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { status: "in-progress" });
      toast.success("Task started!");
      await generatePlan();
    } catch {
      toast.error("Failed to start task");
    }
  };

  const changePriority = async (taskId: string, priority: string) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { priority });
      toast.success(`Priority set to ${priority}`);
      await generatePlan();
    } catch {
      toast.error("Failed to change priority");
    }
  };

  const updateEstimatedMinutes = async (taskId: string, minutes: number) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { estimatedMinutes: minutes });
      toast.success(`Duration updated to ${minutes}m`);
      setEditingDuration(null);
      await generatePlan();
    } catch {
      toast.error("Failed to update duration");
    }
  };

  const removeFromSchedule = async (taskId: string) => {
    // "Skip" for today: we set the task to a lower priority temporarily via a tag
    // Actually, simplest UX: remove from local schedule without touching DB
    if (!plan) return;
    const newSchedule = plan.schedule.filter(
      (item) => !(item.type === "task" && item.task._id === taskId),
    );
    const skipped = plan.schedule.find(
      (item) => item.type === "task" && item.task._id === taskId,
    );
    setPlan({
      ...plan,
      schedule: newSchedule,
      unscheduled: skipped
        ? [...plan.unscheduled, skipped.task]
        : plan.unscheduled,
      stats: {
        ...plan.stats,
        scheduledTasks: plan.stats.scheduledTasks - 1,
        unscheduledTasks: plan.stats.unscheduledTasks + 1,
      },
    });
    toast.success("Task moved to backlog");
  };

  const promoteFromBacklog = (taskId: string) => {
    if (!plan) return;
    const task = plan.unscheduled.find((t) => t._id === taskId);
    if (!task) return;
    const lastScheduledTask = [...plan.schedule]
      .reverse()
      .find((s) => s.type === "task");
    const lastEnd = lastScheduledTask
      ? new Date(lastScheduledTask.endTime)
      : new Date();

    // Add break then task
    const items: ScheduleItem[] = [];
    if (breakMinutes > 0 && plan.schedule.length > 0) {
      const breakEnd = new Date(lastEnd.getTime() + breakMinutes * 60 * 1000);
      items.push({
        startTime: lastEnd.toISOString(),
        endTime: breakEnd.toISOString(),
        type: "break",
        task: {
          _id: "break",
          title: "Break",
          description: "Take a short break",
          priority: "low",
          status: "pending",
          estimatedMinutes: breakMinutes,
          score: 0,
        },
      });
    }
    const taskStart =
      items.length > 0
        ? new Date(items[items.length - 1].endTime)
        : new Date(lastEnd);
    const taskEnd = new Date(
      taskStart.getTime() + task.estimatedMinutes * 60 * 1000,
    );
    items.push({
      startTime: taskStart.toISOString(),
      endTime: taskEnd.toISOString(),
      type: "task",
      task,
    });

    setPlan({
      ...plan,
      schedule: [...plan.schedule, ...items],
      unscheduled: plan.unscheduled.filter((t) => t._id !== taskId),
      stats: {
        ...plan.stats,
        scheduledTasks: plan.stats.scheduledTasks + 1,
        unscheduledTasks: plan.stats.unscheduledTasks - 1,
      },
    });
    toast.success("Task added to schedule");
  };

  // ─── Drag to Reorder ──────────────────────────────────────
  const handleDragStart = (index: number) => setDragIndex(index);
  const handleDragEnd = () => setDragIndex(null);
  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex || !plan) return;
    const taskItems = plan.schedule.filter((s) => s.type === "task");
    const breaks = plan.schedule.filter((s) => s.type === "break");

    const src = taskItems[dragIndex];
    const tgt = taskItems[targetIndex];
    if (!src || !tgt) return;

    // Swap them
    const newTaskItems = [...taskItems];
    newTaskItems.splice(dragIndex, 1);
    newTaskItems.splice(targetIndex, 0, src);

    // Rebuild schedule with recalculated times
    const config = plan.config;
    const todayStart = new Date();
    todayStart.setHours(config.workStartHour, 0, 0, 0);
    let cursor = todayStart;
    const newSchedule: ScheduleItem[] = [];

    newTaskItems.forEach((item, i) => {
      const startTime = new Date(cursor);
      const endTime = new Date(
        cursor.getTime() + item.task.estimatedMinutes * 60 * 1000,
      );
      newSchedule.push({
        ...item,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      });
      cursor = endTime;

      if (i < newTaskItems.length - 1 && config.breakMinutes > 0) {
        const breakStart = new Date(cursor);
        const breakEnd = new Date(
          cursor.getTime() + config.breakMinutes * 60 * 1000,
        );
        newSchedule.push({
          startTime: breakStart.toISOString(),
          endTime: breakEnd.toISOString(),
          type: "break",
          task: {
            _id: "break",
            title: "Break",
            description: "Take a short break",
            priority: "low",
            status: "pending",
            estimatedMinutes: config.breakMinutes,
            score: 0,
          },
        });
        cursor = breakEnd;
      }
    });

    setPlan({ ...plan, schedule: newSchedule });
    setDragIndex(null);
    toast.success("Schedule reordered");
  };

  // taskOnlyIndex: get index among task-only items for drag
  const getTaskOnlyIndex = (overallIndex: number): number => {
    if (!plan) return -1;
    let taskIdx = -1;
    for (let i = 0; i <= overallIndex; i++) {
      if (plan.schedule[i].type === "task") taskIdx++;
    }
    return taskIdx;
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen gradient-mesh bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
                <span className="text-sm">🧠</span>
              </div>
              <h1 className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight">
                AI Planner
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              aria-label="Settings"
            >
              <Settings size={18} />
            </button>
            <button
              onClick={toggleDarkMode}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              onClick={generatePlan}
              disabled={loading}
              className="btn-primary flex items-center gap-2 py-1.5 px-4 text-sm disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              {loading ? "Generating..." : "Regenerate"}
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6 animate-slide-up">
        {/* Settings Panel */}
        {showSettings && (
          <div className="glass-card p-5 animate-scale-in">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Schedule Settings
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Work Start Hour
                </label>
                <select
                  value={workStartHour}
                  onChange={(e) => setWorkStartHour(Number(e.target.value))}
                  className="input-field"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 5).map((h) => (
                    <option key={h} value={h}>
                      {h}:00 {h < 12 ? "AM" : "PM"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Work End Hour
                </label>
                <select
                  value={workEndHour}
                  onChange={(e) => setWorkEndHour(Number(e.target.value))}
                  className="input-field"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 12).map((h) => (
                    <option key={h} value={h}>
                      {h > 12 ? h - 12 : h}:00 PM
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Break Between Tasks
                </label>
                <select
                  value={breakMinutes}
                  onChange={(e) => setBreakMinutes(Number(e.target.value))}
                  className="input-field"
                >
                  <option value={0}>No break</option>
                  <option value={5}>5 min</option>
                  <option value={10}>10 min</option>
                  <option value={15}>15 min</option>
                  <option value={20}>20 min</option>
                  <option value={30}>30 min</option>
                </select>
              </div>
            </div>
            <button
              onClick={() => {
                setShowSettings(false);
                generatePlan();
              }}
              className="mt-4 btn-primary py-2 px-4"
            >
              Apply & Regenerate
            </button>
          </div>
        )}

        {/* Stats Bar */}
        {plan?.stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                <BarChart3
                  size={18}
                  className="text-blue-600 dark:text-blue-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Total Tasks
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {plan.stats.totalTasks}
                </div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                <CheckCircle2
                  size={18}
                  className="text-green-600 dark:text-green-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Scheduled
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {plan.stats.scheduledTasks}
                </div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
                <Clock
                  size={18}
                  className="text-orange-600 dark:text-orange-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Total Est.
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {Math.floor(plan.stats.totalMinutes / 60)}h{" "}
                  {plan.stats.totalMinutes % 60}m
                </div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                <Zap
                  size={18}
                  className="text-purple-600 dark:text-purple-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Work Day
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {plan.stats.availableMinutes / 60}h
                </div>
              </div>
            </div>
          </div>
        )}

        {/* AI Insights */}
        {plan?.insights && plan.insights.length > 0 && (
          <div className="bg-gradient-to-r from-indigo-50/80 to-purple-50/80 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-2xl border border-indigo-200/50 dark:border-indigo-800/50 p-5">
            <h2 className="text-lg font-semibold text-indigo-900 dark:text-indigo-200 mb-3 flex items-center gap-2">
              🧠 AI Insights
            </h2>
            <div className="space-y-2">
              {plan.insights.map((insight, i) => (
                <p
                  key={i}
                  className="text-sm text-indigo-800 dark:text-indigo-300"
                >
                  {insight}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Schedule Timeline */}
        {plan?.schedule && plan.schedule.length > 0 && (
          <div className="glass-card p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Clock size={18} />
              Today&apos;s Schedule
              <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-2">
                Drag tasks to reorder
              </span>
            </h2>

            <div className="space-y-1">
              {plan.schedule.map((item, index) => {
                const taskIdx =
                  item.type === "task" ? getTaskOnlyIndex(index) : -1;

                return (
                  <div
                    key={`${item.task._id}-${index}`}
                    draggable={item.type === "task"}
                    onDragStart={
                      item.type === "task"
                        ? () => handleDragStart(taskIdx)
                        : undefined
                    }
                    onDragEnd={handleDragEnd}
                    onDragOver={
                      item.type === "task"
                        ? (e) => e.preventDefault()
                        : undefined
                    }
                    onDrop={
                      item.type === "task"
                        ? () => handleDrop(taskIdx)
                        : undefined
                    }
                    className={`flex items-stretch gap-4 ${
                      item.type === "break" ? "opacity-60" : ""
                    } ${
                      item.type === "task" && dragIndex === taskIdx
                        ? "opacity-50 scale-[0.98]"
                        : ""
                    }`}
                  >
                    {/* Time Column */}
                    <div className="w-20 flex-shrink-0 text-right pt-3">
                      <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                        {formatTime(item.startTime)}
                      </span>
                    </div>

                    {/* Timeline Line */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-3 h-3 rounded-full mt-3 flex-shrink-0 ${
                          item.type === "break"
                            ? "bg-gray-300 dark:bg-gray-600"
                            : priorityDot[item.task.priority] || "bg-gray-400"
                        }`}
                      />
                      {index < plan.schedule.length - 1 && (
                        <div className="w-0.5 flex-1 bg-gray-200 dark:bg-gray-700" />
                      )}
                    </div>

                    {/* Card */}
                    <div
                      className={`flex-1 mb-2 rounded-lg p-3 border transition-all group ${
                        item.type === "break"
                          ? "bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                          : `${priorityColors[item.task.priority] || "bg-gray-50 border-gray-200"} ${
                              item.type === "task"
                                ? "cursor-grab active:cursor-grabbing"
                                : ""
                            }`
                      }`}
                    >
                      {/* Row 1: Title + quick actions */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {item.type === "task" && (
                            <GripVertical
                              size={14}
                              className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab"
                            />
                          )}
                          {item.type === "break" && (
                            <Coffee size={14} className="text-gray-400" />
                          )}
                          <h3
                            className={`font-medium text-sm ${
                              item.type === "break"
                                ? "text-gray-500 dark:text-gray-400"
                                : "text-gray-900 dark:text-gray-100"
                            }`}
                          >
                            {item.task.title}
                          </h3>
                          {item.type === "task" &&
                            item.task.status === "in-progress" && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 font-semibold">
                                IN PROGRESS
                              </span>
                            )}
                        </div>

                        {/* Duration (editable) + action buttons */}
                        {item.type === "task" && (
                          <div className="flex items-center gap-1">
                            {/* Editable duration */}
                            {editingDuration === item.task._id ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="5"
                                  max="480"
                                  className="w-14 text-xs border dark:border-gray-600 rounded px-1 py-0.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-center"
                                  value={durationValue}
                                  onChange={(e) =>
                                    setDurationValue(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      const v = parseInt(durationValue);
                                      if (v >= 5 && v <= 480)
                                        updateEstimatedMinutes(
                                          item.task._id,
                                          v,
                                        );
                                    }
                                    if (e.key === "Escape")
                                      setEditingDuration(null);
                                  }}
                                  autoFocus
                                />
                                <span className="text-[10px] text-gray-400">
                                  min
                                </span>
                                <button
                                  onClick={() => {
                                    const v = parseInt(durationValue);
                                    if (v >= 5 && v <= 480)
                                      updateEstimatedMinutes(item.task._id, v);
                                  }}
                                  className="text-green-500 hover:text-green-600"
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <button
                                  onClick={() => setEditingDuration(null)}
                                  className="text-gray-400 hover:text-gray-600"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setEditingDuration(item.task._id);
                                  setDurationValue(
                                    String(item.task.estimatedMinutes),
                                  );
                                }}
                                className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                title="Click to edit duration"
                              >
                                <Timer size={12} />
                                {item.task.estimatedMinutes}m
                              </button>
                            )}

                            {/* Action buttons - visible on hover */}
                            <div className="flex items-center gap-0.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {/* Start task */}
                              {item.task.status === "pending" && (
                                <button
                                  onClick={() => startTask(item.task._id)}
                                  className="p-1 text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 rounded transition-colors"
                                  title="Start task"
                                >
                                  <Play size={14} />
                                </button>
                              )}

                              {/* Mark complete */}
                              <button
                                onClick={() => markComplete(item.task._id)}
                                className="p-1 text-gray-400 hover:text-green-500 dark:hover:text-green-400 rounded transition-colors"
                                title="Mark complete"
                              >
                                <CheckCircle2 size={14} />
                              </button>

                              {/* Priority cycle */}
                              <select
                                className="text-[10px] bg-transparent border-none cursor-pointer text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-0.5"
                                value={item.task.priority}
                                onChange={(e) =>
                                  changePriority(item.task._id, e.target.value)
                                }
                                title="Change priority"
                              >
                                <option value="high">🔴 High</option>
                                <option value="medium">🟠 Med</option>
                                <option value="low">🔵 Low</option>
                              </select>

                              {/* Skip / remove from schedule */}
                              <button
                                onClick={() =>
                                  removeFromSchedule(item.task._id)
                                }
                                className="p-1 text-gray-400 hover:text-orange-500 dark:hover:text-orange-400 rounded transition-colors"
                                title="Skip for today"
                              >
                                <SkipForward size={14} />
                              </button>
                            </div>
                          </div>
                        )}

                        {item.type === "break" && (
                          <span className="text-xs text-gray-400">
                            {item.task.estimatedMinutes}m
                          </span>
                        )}
                      </div>

                      {/* Row 2: Description */}
                      {item.task.description && item.type === "task" && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {item.task.description}
                        </p>
                      )}

                      {/* Row 3: Tags & metadata */}
                      {item.type === "task" && (
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          {item.task.dueDate && (
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full ${
                                new Date(item.task.dueDate) < new Date()
                                  ? "bg-red-200 text-red-800 dark:bg-red-900/50 dark:text-red-300"
                                  : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                              }`}
                            >
                              Due:{" "}
                              {new Date(item.task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                          {item.task.tags?.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
                            >
                              #{tag}
                            </span>
                          ))}
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            Score: {item.task.score}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Unscheduled / Overflow Tasks */}
        {plan?.unscheduled && plan.unscheduled.length > 0 && (
          <div className="glass-card p-5 ring-1 ring-amber-200/50 dark:ring-amber-800/30">
            <h2 className="text-lg font-semibold text-orange-700 dark:text-orange-300 mb-3 flex items-center gap-2">
              <AlertTriangle size={20} />
              Backlog ({plan.unscheduled.length} tasks)
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
              These tasks didn&apos;t fit into today&apos;s work hours. Click +
              to add them to the end of your schedule.
            </p>
            <div className="space-y-2">
              {plan.unscheduled.map((task) => (
                <div
                  key={task._id}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 group"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${priorityDot[task.priority]}`}
                    />
                    <span className="text-sm text-gray-900 dark:text-gray-100 truncate">
                      {task.title}
                    </span>
                    {task.dueDate && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                          new Date(task.dueDate) < new Date()
                            ? "bg-red-200 text-red-700 dark:bg-red-900/50 dark:text-red-300"
                            : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {task.estimatedMinutes}m
                    </span>
                    <button
                      onClick={() => promoteFromBacklog(task._id)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:border-blue-300 dark:hover:border-blue-600 transition-all opacity-0 group-hover:opacity-100"
                      title="Add to schedule"
                    >
                      <Zap size={14} />
                    </button>
                    <button
                      onClick={() => markComplete(task._id)}
                      className="p-1.5 text-gray-400 hover:text-green-500 dark:hover:text-green-400 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:border-green-300 dark:hover:border-green-600 transition-all opacity-0 group-hover:opacity-100"
                      title="Mark complete"
                    >
                      <CheckCircle2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {plan?.message && plan.schedule?.length === 0 && (
          <div className="glass-card p-12 text-center">
            <div className="text-4xl mb-4">🎉</div>
            <h2 className="text-xl font-extrabold text-gray-900 dark:text-white mb-2">
              All Clear!
            </h2>
            <p className="text-gray-500 dark:text-gray-400">{plan.message}</p>
            <button
              onClick={() => router.push("/")}
              className="mt-4 btn-primary inline-flex items-center gap-2"
            >
              Go create some tasks
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
