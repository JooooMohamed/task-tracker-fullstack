import { useEffect, useState, useRef, useCallback } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import api from "@/utils/api";
import toast from "react-hot-toast";
import { useDarkMode } from "@/context/DarkModeContext";
import { ITask, IFocusStats } from "@/types/task";
import Link from "next/link";
import {
  ArrowLeft,
  Moon,
  Sun,
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Zap,
  Timer,
  Flame,
  Target,
  TrendingUp,
  CheckCircle2,
  SkipForward,
} from "lucide-react";

type TimerMode = "focus" | "shortBreak" | "longBreak";

const MODES: Record<
  TimerMode,
  { label: string; minutes: number; color: string }
> = {
  focus: { label: "Focus", minutes: 25, color: "indigo" },
  shortBreak: { label: "Short Break", minutes: 5, color: "emerald" },
  longBreak: { label: "Long Break", minutes: 15, color: "amber" },
};

export default function FocusTimer() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const initialize = useAuthStore((s) => s.initialize);
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useDarkMode();

  const [tasks, setTasks] = useState<ITask[]>([]);
  const [selectedTask, setSelectedTask] = useState<ITask | null>(null);
  const [mode, setMode] = useState<TimerMode>("focus");
  const [timeLeft, setTimeLeft] = useState(MODES.focus.minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionsCompleted, setSessions] = useState(0);
  const [stats, setStats] = useState<IFocusStats | null>(null);
  const [loadingTasks, setLoadingTasks] = useState(true);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  // Load tasks + stats
  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [tasksRes, statsRes] = await Promise.all([
          api.get("/api/tasks?limit=100&personal=true"),
          api.get("/api/focus/stats"),
        ]);
        const pending = tasksRes.data.tasks.filter(
          (t: ITask) => t.status !== "completed",
        );
        setTasks(pending);
        setStats(statsRes.data);

        // Auto-select from query param
        const taskId = router.query.taskId as string;
        if (taskId) {
          const found = pending.find((t: ITask) => t._id === taskId);
          if (found) setSelectedTask(found);
        }
      } catch {
        toast.error("Failed to load tasks");
      } finally {
        setLoadingTasks(false);
      }
    };
    load();
  }, [user, router.query.taskId]);

  // Timer tick
  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => t - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      handleTimerComplete();
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timeLeft]);

  const handleTimerComplete = async () => {
    setIsRunning(false);

    // Play notification sound
    try {
      const audio = new Audio(
        "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVggoqEbVhbaYmak3plTUNYdX18aFFQXHyIgm1YUl15g35pVVJbdYF+aVdTXXmDfmlXU157g35pV1Nee4N+aVdTXnuDfmlXU117g35pV1Nde4R/aldUXXqEf2pXVF17hH9qV1Rde4R/aldUXXuEf2pXVF17hH9qV1Rde4R/aldUXXuEf2pXVFx7",
      );
      audio.volume = 0.5;
      audio.play().catch(() => {});
    } catch {}

    // Stop session on server
    if (sessionId) {
      try {
        await api.put(`/api/focus/${sessionId}/stop`, { completed: true });
      } catch {}
      setSessionId(null);
    }

    if (mode === "focus") {
      const newCount = sessionsCompleted + 1;
      setSessions(newCount);
      toast.success(`Focus session #${newCount} complete!`);

      // Auto-switch to break
      if (newCount % 4 === 0) {
        switchMode("longBreak");
      } else {
        switchMode("shortBreak");
      }
    } else {
      toast.success("Break over — time to focus!");
      switchMode("focus");
    }

    // Refresh stats
    try {
      const res = await api.get("/api/focus/stats");
      setStats(res.data);
    } catch {}
  };

  const switchMode = (newMode: TimerMode) => {
    setMode(newMode);
    setTimeLeft(MODES[newMode].minutes * 60);
    setIsRunning(false);
  };

  const startTimer = async () => {
    if (mode === "focus" && !selectedTask) {
      toast.error("Select a task first");
      return;
    }

    setIsRunning(true);

    // Start session on server (focus only)
    if (mode === "focus" && selectedTask) {
      try {
        const res = await api.post("/api/focus/start", {
          taskId: selectedTask._id,
          type: "focus",
          duration: MODES.focus.minutes,
        });
        setSessionId(res.data._id);
      } catch {}
    }
  };

  const pauseTimer = () => {
    setIsRunning(false);
  };

  const resetTimer = async () => {
    setIsRunning(false);
    setTimeLeft(MODES[mode].minutes * 60);

    if (sessionId) {
      try {
        await api.put(`/api/focus/${sessionId}/stop`, { completed: false });
      } catch {}
      setSessionId(null);
    }
  };

  const skipToNext = () => {
    resetTimer();
    if (mode === "focus") {
      switchMode("shortBreak");
    } else {
      switchMode("focus");
    }
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const progress =
    ((MODES[mode].minutes * 60 - timeLeft) / (MODES[mode].minutes * 60)) * 100;

  if (isLoading || !user) {
    return (
      <div className="min-h-screen gradient-mesh bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center shadow-md shadow-red-500/20">
                <Timer size={16} className="text-white" />
              </div>
              <h1 className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight">
                Focus Timer
              </h1>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6 animate-slide-up">
        {/* Stats Bar */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl">
                <Target
                  size={18}
                  className="text-indigo-600 dark:text-indigo-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Today
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {stats.today.minutes}m
                </div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl">
                <CheckCircle2
                  size={18}
                  className="text-emerald-600 dark:text-emerald-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Sessions
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {stats.today.sessions}
                </div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
                <Flame
                  size={18}
                  className="text-amber-600 dark:text-amber-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Streak
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {stats.streak} day{stats.streak !== 1 ? "s" : ""}
                </div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                <TrendingUp
                  size={18}
                  className="text-purple-600 dark:text-purple-400"
                />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  All Time
                </div>
                <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {Math.floor(stats.allTime.minutes / 60)}h{" "}
                  {stats.allTime.minutes % 60}m
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Timer */}
          <div className="lg:col-span-2">
            <div className="glass-card p-8 text-center">
              {/* Mode Tabs */}
              <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 mb-8 max-w-md mx-auto">
                {(Object.keys(MODES) as TimerMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => !isRunning && switchMode(m)}
                    disabled={isRunning}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                      mode === m
                        ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                    } disabled:opacity-50`}
                  >
                    {m === "focus" ? (
                      <Zap size={14} className="inline mr-1" />
                    ) : (
                      <Coffee size={14} className="inline mr-1" />
                    )}
                    {MODES[m].label}
                  </button>
                ))}
              </div>

              {/* Timer Circle */}
              <div className="relative w-64 h-64 mx-auto mb-8">
                <svg
                  className="w-full h-full transform -rotate-90"
                  viewBox="0 0 100 100"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="currentColor"
                    className="text-gray-200 dark:text-gray-800"
                    strokeWidth="4"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="url(#timerGradient)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${progress * 2.827} ${283 - progress * 2.827}`}
                    className="transition-all duration-1000"
                  />
                  <defs>
                    <linearGradient
                      id="timerGradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop
                        offset="0%"
                        stopColor={
                          mode === "focus"
                            ? "#6366f1"
                            : mode === "shortBreak"
                              ? "#10b981"
                              : "#f59e0b"
                        }
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          mode === "focus"
                            ? "#3b82f6"
                            : mode === "shortBreak"
                              ? "#34d399"
                              : "#fbbf24"
                        }
                      />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-extrabold text-gray-900 dark:text-white tabular-nums">
                    {formatTimer(timeLeft)}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {MODES[mode].label}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={resetTimer}
                  className="p-3 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
                  title="Reset"
                >
                  <RotateCcw size={20} />
                </button>
                <button
                  onClick={isRunning ? pauseTimer : startTimer}
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg transition-all active:scale-95 ${
                    mode === "focus"
                      ? "bg-gradient-to-br from-indigo-500 to-blue-600 shadow-indigo-500/25"
                      : mode === "shortBreak"
                        ? "bg-gradient-to-br from-emerald-500 to-green-600 shadow-emerald-500/25"
                        : "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/25"
                  }`}
                >
                  {isRunning ? (
                    <Pause size={24} />
                  ) : (
                    <Play size={24} className="ml-1" />
                  )}
                </button>
                <button
                  onClick={skipToNext}
                  className="p-3 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
                  title="Skip"
                >
                  <SkipForward size={20} />
                </button>
              </div>

              {/* Session dots */}
              <div className="flex items-center justify-center gap-2 mt-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full transition-all ${
                      i < sessionsCompleted % 4
                        ? "bg-indigo-500 scale-110"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  />
                ))}
                <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">
                  #{sessionsCompleted + 1}
                </span>
              </div>
            </div>
          </div>

          {/* Task Selector */}
          <div className="space-y-4">
            <div className="glass-card p-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Target size={16} className="text-indigo-500" />
                Working On
              </h3>
              {selectedTask ? (
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-xl border border-indigo-200/50 dark:border-indigo-800/50">
                  <p className="font-medium text-gray-900 dark:text-white text-sm">
                    {selectedTask.title}
                  </p>
                  {selectedTask.estimatedMinutes && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Est: {selectedTask.estimatedMinutes}m
                      {selectedTask.actualMinutes
                        ? ` · Spent: ${selectedTask.actualMinutes}m`
                        : ""}
                    </p>
                  )}
                  <button
                    onClick={() => setSelectedTask(null)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 hover:underline"
                  >
                    Change task
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Select a task below to start focusing
                </p>
              )}
            </div>

            <div className="glass-card p-4 max-h-[400px] overflow-y-auto">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                Pending Tasks
              </h3>
              {loadingTasks ? (
                <div className="flex justify-center py-4">
                  <div className="w-4 h-4 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                </div>
              ) : tasks.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-4">
                  No pending tasks
                </p>
              ) : (
                <div className="space-y-1.5">
                  {tasks.map((task) => (
                    <button
                      key={task._id}
                      onClick={() => setSelectedTask(task)}
                      className={`w-full text-left p-2.5 rounded-xl text-sm transition-all ${
                        selectedTask?._id === task._id
                          ? "bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200/50 dark:border-indigo-800/50 text-indigo-700 dark:text-indigo-300"
                          : "hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-700 dark:text-gray-300 border border-transparent"
                      }`}
                    >
                      <span className="font-medium">{task.title}</span>
                      {task.estimatedMinutes && (
                        <span className="text-xs text-gray-400 ml-2">
                          {task.estimatedMinutes}m
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
