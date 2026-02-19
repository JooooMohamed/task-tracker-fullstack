import { ITask } from "@/types/task";
import React, { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import api from "@/utils/api";
import {
  LogOut,
  User,
  Loader2,
  Moon,
  Sun,
  Bell,
  BellOff,
  Calendar,
  List,
  Clock,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Filter,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

export default function Home() {
  const [tasks, setTasks] = useState<ITask[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  // Track notified task IDs to avoid duplicate notifications
  const [notifiedTaskIds, setNotifiedTaskIds] = useState<string[]>([]);
  const [newTask, setNewTask] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<"low" | "medium" | "high">(
    "medium",
  );
  const [newDueDate, setNewDueDate] = useState("");
  const [newTags, setNewTags] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [tagFilter, setTagFilter] = useState("All");
  const [dueDateFilter, setDueDateFilter] = useState("All");
  const [sortBy, setSortBy] = useState<
    "manual" | "dueDate" | "priority" | "createdAt"
  >("createdAt");
  const [view, setView] = useState<"list" | "calendar" | "timeline">("list");
  const [calendarView, setCalendarView] = useState<"month" | "week">("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [editingId, setEditingId] = useState("");
  const [editText, setEditText] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<"low" | "medium" | "high">(
    "medium",
  );
  const [editDueDate, setEditDueDate] = useState("");
  const [editTags, setEditTags] = useState("");
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isLoading = useAuthStore((state) => state.isLoading);
  const initialize = useAuthStore((state) => state.initialize);
  const router = useRouter();

  const statusBorderClasses: Record<ITask["status"], string> = {
    pending: "border-gray-300 dark:border-gray-600",
    "in-progress": "border-amber-400 dark:border-amber-500",
    completed: "border-emerald-400 dark:border-emerald-500",
  };

  const statusBadgeClasses: Record<ITask["status"], string> = {
    pending: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    "in-progress":
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    completed:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  };

  const priorityBadgeClasses: Record<"low" | "medium" | "high", string> = {
    low: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
    medium:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
    high: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  };

  // Initialize notification preference from localStorage
  useEffect(() => {
    const savedNotifications =
      localStorage.getItem("notificationsEnabled") === "true";
    setNotificationsEnabled(savedNotifications);
  }, []);

  // Request notification permission when user enables notifications
  useEffect(() => {
    if (!notificationsEnabled) return;
    if (!("Notification" in window)) {
      toast.error("Notifications are not supported in this browser.");
      setNotificationsEnabled(false);
      localStorage.setItem("notificationsEnabled", "false");
      return;
    }
    if (Notification.permission === "default") {
      Notification.requestPermission().then((permission) => {
        if (permission !== "granted") {
          toast.error("Notifications are blocked in the browser.");
          setNotificationsEnabled(false);
          localStorage.setItem("notificationsEnabled", "false");
        }
      });
    }
    if (Notification.permission === "denied") {
      toast.error("Notifications are blocked in the browser.");
      setNotificationsEnabled(false);
      localStorage.setItem("notificationsEnabled", "false");
    }
  }, [notificationsEnabled]);

  // Notify for overdue tasks
  useEffect(() => {
    if (!Array.isArray(tasks) || !tasks.length) return;
    if (!notificationsEnabled) return;
    if (!("Notification" in window) || Notification.permission !== "granted")
      return;
    const now = new Date();
    const overdue = tasks.filter(
      (task) =>
        task.dueDate &&
        task.status !== "completed" &&
        !notifiedTaskIds.includes(task._id) &&
        new Date(task.dueDate).getTime() < now.getTime(),
    );
    if (overdue.length > 0) {
      overdue.forEach((task) => {
        new Notification("Task Overdue!", {
          body: `${task.title} was due at ${task.dueDate ? new Date(task.dueDate).toLocaleTimeString() : "unknown time"}`,
        });
      });
      setNotifiedTaskIds((prev) => [...prev, ...overdue.map((t) => t._id)]);
    }
  }, [tasks, notifiedTaskIds]);

  // Notify for tasks due within 1 hour
  useEffect(() => {
    if (!Array.isArray(tasks) || !tasks.length) return;
    if (!notificationsEnabled) return;
    if (!("Notification" in window) || Notification.permission !== "granted")
      return;
    const now = new Date();
    const oneHour = 60 * 60 * 1000;
    const dueSoon = tasks.filter(
      (task) =>
        task.dueDate &&
        task.status !== "completed" &&
        !notifiedTaskIds.includes(task._id) &&
        new Date(task.dueDate).getTime() > now.getTime() &&
        new Date(task.dueDate).getTime() - now.getTime() <= oneHour,
    );
    if (dueSoon.length > 0) {
      dueSoon.forEach((task) => {
        new Notification("Task Due Soon", {
          body: `${task.title} is due at ${task.dueDate ? new Date(task.dueDate).toLocaleTimeString() : "unknown time"}`,
        });
      });
      setNotifiedTaskIds((prev) => [...prev, ...dueSoon.map((t) => t._id)]);
    }
  }, [tasks, notifiedTaskIds]);

  // Initialize auth state on mount
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Initialize dark mode from localStorage
  useEffect(() => {
    const savedDarkMode = localStorage.getItem("darkMode") === "true";
    setDarkMode(savedDarkMode);
    if (savedDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // Toggle dark mode
  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const newDarkMode = !prev;
      localStorage.setItem("darkMode", String(newDarkMode));
      if (newDarkMode) {
        document.documentElement.classList.add("dark");
        console.log("✅ Dark mode enabled - added 'dark' class to <html>");
      } else {
        document.documentElement.classList.remove("dark");
        console.log("✅ Light mode enabled - removed 'dark' class from <html>");
      }
      console.log("Current HTML classes:", document.documentElement.className);
      return newDarkMode;
    });
  }, []);

  const toggleNotifications = useCallback(() => {
    setNotificationsEnabled((prev) => {
      const next = !prev;
      localStorage.setItem("notificationsEnabled", String(next));
      return next;
    });
  }, []);

  const handleDragStart = useCallback((taskId: string) => {
    setDragTaskId(taskId);
  }, []);

  const handleDropOnTask = useCallback(
    (targetTaskId: string) => {
      if (!dragTaskId || dragTaskId === targetTaskId) return;
      const currentIndex = tasks.findIndex((task) => task._id === dragTaskId);
      const targetIndex = tasks.findIndex((task) => task._id === targetTaskId);
      if (currentIndex === -1 || targetIndex === -1) return;
      const next = [...tasks];
      const [moved] = next.splice(currentIndex, 1);
      next.splice(targetIndex, 0, moved);
      setTasks(next);
      api
        .put("/api/tasks/reorder", {
          orderedIds: next.map((task) => task._id),
        })
        .catch((error) => {
          console.error("Failed to reorder tasks:", error);
          toast.error("Failed to save task order");
        });
      setDragTaskId(null);
    },
    [dragTaskId, tasks],
  );

  const handleDropOnStatus = useCallback(
    (status: "pending" | "in-progress" | "completed") => {
      if (!dragTaskId) return;
      updateTaskStatus(dragTaskId, status);
      setDragTaskId(null);
    },
    [dragTaskId],
  );

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setIsLoadingTasks(true);
    try {
      const response = await api.get("/api/tasks");
      setTasks(response.data);
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
      toast.error("Failed to load tasks");
    } finally {
      setIsLoadingTasks(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user, fetchTasks]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input/textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        // Allow Escape to blur the input
        if (e.key === "Escape") {
          (e.target as HTMLElement).blur();
        }
        return;
      }

      // N - Focus on new task input
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        const taskInput = document.querySelector(
          'input[placeholder="Task title"]',
        ) as HTMLInputElement;
        if (taskInput) taskInput.focus();
      }

      // / - Focus on search input
      if (e.key === "/") {
        e.preventDefault();
        const searchInput = document.querySelector(
          'input[placeholder="Search..."]',
        ) as HTMLInputElement;
        if (searchInput) searchInput.focus();
      }

      // D - Toggle dark mode
      if (e.key === "d" || e.key === "D") {
        e.preventDefault();
        toggleDarkMode();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleDarkMode]);

  // Add Task
  const addTask = async () => {
    if (!newTask.trim()) {
      toast.error("Task title is required");
      return;
    }
    try {
      await api.post("/api/tasks", {
        title: newTask,
        description: newDescription,
        priority: newPriority,
        dueDate: newDueDate || undefined,
        tags: newTags ? newTags.split(",").map((t) => t.trim()) : [],
      });
      setNewTask("");
      setNewDescription("");
      setNewPriority("medium");
      setNewDueDate("");
      setNewTags("");
      toast.success("Task created successfully!");
      fetchTasks();
    } catch (error) {
      console.error("Failed to add task:", error);
      toast.error("Failed to create task");
    }
  };

  // Delete Task
  const deleteTask = async (id: string) => {
    try {
      await api.delete(`/api/tasks/${id}`);
      toast.success("Task deleted successfully!");
      fetchTasks();
    } catch (error) {
      console.error("Failed to delete task:", error);
      toast.error("Failed to delete task");
    }
  };

  // Update Task Status
  const updateTaskStatus = async (
    id: string,
    status: "pending" | "in-progress" | "completed",
  ) => {
    try {
      await api.put(`/api/tasks/${id}`, { status });
      toast.success("Status updated!");
      fetchTasks();
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Failed to update status");
    }
  };

  // Export Tasks
  const exportTasks = (format: "json" | "csv") => {
    if (format === "json") {
      const dataStr = JSON.stringify(tasks, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tasks-${new Date().toISOString().split("T")[0]}.json`;
      link.click();
      toast.success("Tasks exported as JSON!");
    } else {
      const headers = [
        "Title",
        "Description",
        "Status",
        "Priority",
        "Due Date",
        "Tags",
        "Created At",
      ];
      const csvRows = [
        headers.join(","),
        ...tasks.map((task) =>
          [
            `"${task.title}"`,
            `"${task.description || ""}"`,
            task.status,
            task.priority || "medium",
            task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "",
            `"${task.tags?.join(", ") || ""}"`,
            task.createdAt ? new Date(task.createdAt).toLocaleDateString() : "",
          ].join(","),
        ),
      ];
      const csvStr = csvRows.join("\n");
      const dataBlob = new Blob([csvStr], { type: "text/csv" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tasks-${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      toast.success("Tasks exported as CSV!");
    }
  };

  // Start Editing
  const startEdit = (task: ITask) => {
    setEditingId(task._id);
    setEditText(task.title);
    setEditDescription(task.description || "");
    setEditPriority(task.priority || "medium");
    setEditDueDate(task.dueDate ? task.dueDate.split("T")[0] : "");
    setEditTags(task.tags ? task.tags.join(", ") : "");
  };

  // Save Edit
  const saveEdit = async (id: string) => {
    if (!editText.trim()) {
      toast.error("Task title cannot be empty");
      return;
    }
    try {
      await api.put(`/api/tasks/${id}`, {
        title: editText,
        description: editDescription,
        priority: editPriority,
        dueDate: editDueDate || undefined,
        tags: editTags ? editTags.split(",").map((t) => t.trim()) : [],
      });
      setEditingId("");
      toast.success("Task updated successfully!");
      fetchTasks();
    } catch (error) {
      console.error("Failed to update task:", error);
      toast.error("Failed to update task");
    }
  };

  // Calendar Helper Functions
  const getDaysInMonth = (date: Date): Date[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: Date[] = [];

    // Add days from previous month to fill the first week
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push(new Date(year, month - 1, prevMonthLastDay - i));
    }

    // Add days from current month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    // Add days from next month to fill the last week
    const remainingDays = 42 - days.length; // 6 rows * 7 days = 42
    for (let i = 1; i <= remainingDays; i++) {
      days.push(new Date(year, month + 1, i));
    }

    return days;
  };

  // Get unique tags from all tasks
  const getAllTags = (): string[] => {
    const tagSet = new Set<string>();
    tasks.forEach((task) => {
      if (task.tags && task.tags.length > 0) {
        task.tags.forEach((tag) => tagSet.add(tag));
      }
    });
    return Array.from(tagSet).sort();
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setTagFilter("All");
    setDueDateFilter("All");
    toast.success("Filters cleared");
  };

  // Check if any filters are active
  const hasActiveFilters = () => {
    return (
      search !== "" ||
      statusFilter !== "All" ||
      priorityFilter !== "All" ||
      tagFilter !== "All" ||
      dueDateFilter !== "All"
    );
  };

  // Count active filters
  const getActiveFilterCount = () => {
    let count = 0;
    if (search !== "") count++;
    if (statusFilter !== "All") count++;
    if (priorityFilter !== "All") count++;
    if (tagFilter !== "All") count++;
    if (dueDateFilter !== "All") count++;
    return count;
  };

  const getTasksForDate = (date: Date) => {
    return tasks.filter((task) => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return (
        taskDate.getDate() === date.getDate() &&
        taskDate.getMonth() === date.getMonth() &&
        taskDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      if (direction === "prev") {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  const navigateWeek = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      if (direction === "prev") {
        newDate.setDate(newDate.getDate() - 7);
      } else {
        newDate.setDate(newDate.getDate() + 7);
      }
      return newDate;
    });
  };

  const getWeekDays = (date: Date) => {
    const curr = new Date(date);
    const first = curr.getDate() - curr.getDay();
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(curr.setDate(first + i));
      days.push(new Date(day));
    }
    return days;
  };

  const handleDateClick = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0];
    setNewDueDate(dateStr);
    setView("list");
    // Focus on task input
    setTimeout(() => {
      const taskInput = document.querySelector(
        'input[placeholder="Task title"]',
      ) as HTMLInputElement;
      if (taskInput) taskInput.focus();
    }, 100);
    toast.success(`Due date set to ${date.toLocaleDateString()}`);
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Navbar */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm border-b dark:border-gray-700">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100">
              📋 <span className="hidden sm:inline">Task Tracker</span>
              <span className="sm:hidden">Tasks</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden sm:flex items-center gap-2 text-gray-700 dark:text-gray-300">
              <User size={20} />
              <span className="font-medium">{user.name}</span>
            </div>
            <button
              onClick={() => router.push("/profile")}
              className="flex items-center gap-1 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 px-2 py-1 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Open profile"
            >
              <User size={18} />
              <span className="hidden sm:inline">Profile</span>
            </button>
            <button
              onClick={toggleNotifications}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Toggle notifications"
              aria-pressed={notificationsEnabled}
              title={
                notificationsEnabled
                  ? "Notifications enabled"
                  : "Notifications disabled"
              }
            >
              {notificationsEnabled ? (
                <Bell size={20} />
              ) : (
                <BellOff size={20} />
              )}
            </button>
            <button
              onClick={toggleDarkMode}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Toggle dark mode"
              aria-pressed={darkMode}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-1 sm:gap-2 bg-red-500 text-white px-3 sm:px-4 py-2 rounded-lg hover:bg-red-600 transition-colors text-sm sm:text-base"
            >
              <LogOut size={16} className="sm:w-[18px] sm:h-[18px]" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        {/* Statistics Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-3 sm:p-4">
            <div className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm font-medium">
              Total Tasks
            </div>
            <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">
              {tasks.length}
            </div>
            {sortBy === "manual" && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Manual sort enables drag-and-drop reordering.
              </p>
            )}
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-3 sm:p-4">
            <div className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm font-medium">
              Pending
            </div>
            <div className="text-xl sm:text-2xl font-bold text-gray-600 dark:text-gray-300 mt-1">
              {tasks.filter((t) => t.status === "pending").length}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-3 sm:p-4">
            <div className="text-orange-500 dark:text-orange-400 text-xs sm:text-sm font-medium">
              In Progress
            </div>
            <div className="text-xl sm:text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
              {tasks.filter((t) => t.status === "in-progress").length}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-3 sm:p-4">
            <div className="text-green-500 dark:text-green-400 text-xs sm:text-sm font-medium">
              Completed
            </div>
            <div className="text-xl sm:text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
              {tasks.filter((t) => t.status === "completed").length}
            </div>
          </div>
        </div>

        {/* Keyboard Shortcuts Info */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-2 sm:p-3 mb-4 sm:mb-6">
          <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-300">
            <span className="font-semibold">Keyboard shortcuts:</span>{" "}
            <span className="hidden sm:inline">
              Press{" "}
              <kbd className="px-2 py-1 bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-700 rounded text-xs font-mono">
                N
              </kbd>{" "}
              to add task,{" "}
              <kbd className="px-2 py-1 bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-700 rounded text-xs font-mono">
                /
              </kbd>{" "}
              to search,{" "}
              <kbd className="px-2 py-1 bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-700 rounded text-xs font-mono">
                D
              </kbd>{" "}
              to toggle dark mode,{" "}
              <kbd className="px-2 py-1 bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-700 rounded text-xs font-mono">
                Esc
              </kbd>{" "}
              to cancel
            </span>
            <span className="sm:hidden">
              N = add, / = search, D = dark mode, Esc = cancel
              {notificationsEnabled
                ? " | Notifications: On"
                : " | Notifications: Off"}
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-4">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-100">
              My Tasks
            </h2>
            <div className="flex gap-2 w-full sm:w-auto">
              {/* View Toggle */}
              <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setView("list")}
                  className={`px-3 py-1.5 rounded text-sm transition-colors ${
                    view === "list"
                      ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                  }`}
                  title="List View"
                >
                  <List size={18} />
                </button>
                <button
                  onClick={() => setView("calendar")}
                  className={`px-3 py-1.5 rounded text-sm transition-colors ${
                    view === "calendar"
                      ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                  }`}
                  title="Calendar View"
                >
                  <Calendar size={18} />
                </button>
                <button
                  onClick={() => setView("timeline")}
                  className={`px-3 py-1.5 rounded text-sm transition-colors ${
                    view === "timeline"
                      ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                  }`}
                  title="Timeline View"
                >
                  <Clock size={18} />
                </button>
              </div>

              <button
                onClick={() => exportTasks("json")}
                className="flex-1 sm:flex-none text-xs sm:text-sm px-2 sm:px-3 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 transition-colors"
              >
                <span className="hidden sm:inline">Export JSON</span>
                <span className="sm:hidden">JSON</span>
              </button>
              <button
                onClick={() => exportTasks("csv")}
                className="flex-1 sm:flex-none text-xs sm:text-sm px-2 sm:px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
              >
                <span className="hidden sm:inline">Export CSV</span>
                <span className="sm:hidden">CSV</span>
              </button>
            </div>
          </div>

          {/* Add Task */}
          <div className="mb-4 space-y-2">
            <input
              type="text"
              placeholder="Task title"
              className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addTask()}
            />
            <textarea
              placeholder="Task description (optional)"
              className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
            />
            <input
              type="text"
              placeholder="Tags (comma-separated, e.g., work, urgent, personal)"
              className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm sm:text-base"
                value={newPriority}
                onChange={(e) =>
                  setNewPriority(e.target.value as "low" | "medium" | "high")
                }
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
              <input
                type="date"
                className="flex-1 border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm sm:text-base"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
              />
              <button
                onClick={addTask}
                className="bg-blue-500 text-white px-6 py-2 rounded hover:bg-blue-600 transition-colors"
              >
                Add Task
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="space-y-3 mb-4">
            {/* Filter Header with Clear Button */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Filter size={16} />
                <span className="font-medium">Filters</span>
                {hasActiveFilters() && (
                  <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-xs font-semibold">
                    {getActiveFilterCount()}
                  </span>
                )}
              </div>
              {hasActiveFilters() && (
                <button
                  onClick={clearAllFilters}
                  className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                >
                  <X size={14} />
                  Clear All
                </button>
              )}
            </div>

            {/* Search Bar */}
            <input
              type="text"
              placeholder="Search tasks..."
              className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm sm:text-base"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search tasks"
            />

            {/* Filter Dropdowns */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {/* Status Filter */}
              <select
                className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-xs sm:text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
              >
                <option value="All">All Status</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>

              {/* Priority Filter */}
              <select
                className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-xs sm:text-sm"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
              >
                <option value="All">All Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              {/* Tag Filter */}
              <select
                className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-xs sm:text-sm"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                aria-label="Filter by tag"
              >
                <option value="All">All Tags</option>
                {getAllTags().map((tag) => (
                  <option key={tag} value={tag}>
                    #{tag}
                  </option>
                ))}
              </select>

              {/* Due Date Filter */}
              <select
                className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-xs sm:text-sm"
                value={dueDateFilter}
                onChange={(e) => setDueDateFilter(e.target.value)}
                aria-label="Filter by due date"
              >
                <option value="All">All Dates</option>
                <option value="overdue">Overdue</option>
                <option value="today">Due Today</option>
                <option value="this-week">This Week</option>
                <option value="this-month">This Month</option>
                <option value="no-date">No Due Date</option>
              </select>

              {/* Sort By */}
              <select
                className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-xs sm:text-sm col-span-2 sm:col-span-1"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | "manual"
                      | "dueDate"
                      | "priority"
                      | "createdAt",
                  )
                }
                aria-label="Sort tasks"
              >
                <option value="manual">Sort: Manual</option>
                <option value="createdAt">Sort: Date Created</option>
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
              </select>
            </div>
          </div>

          {/* View-based Content */}
          {view === "list" && (
            <div className="space-y-3">
              {sortBy === "manual" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnStatus("pending")}
                    className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 text-center"
                  >
                    Drop to mark Pending
                  </div>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnStatus("in-progress")}
                    className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 text-center"
                  >
                    Drop to mark In Progress
                  </div>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnStatus("completed")}
                    className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 text-center"
                  >
                    Drop to mark Completed
                  </div>
                </div>
              )}
              <ul className="space-y-3">
                {tasks
                  .filter((task) => {
                    const matchesSearch =
                      task.title.toLowerCase().includes(search.toLowerCase()) ||
                      (task.description &&
                        task.description
                          .toLowerCase()
                          .includes(search.toLowerCase()));

                    const matchesStatus =
                      statusFilter === "All" || task.status === statusFilter;

                    const matchesPriority =
                      priorityFilter === "All" ||
                      (task.priority || "medium") === priorityFilter;

                    const matchesTag =
                      tagFilter === "All" ||
                      (task.tags && task.tags.includes(tagFilter));

                    let matchesDueDate = true;
                    if (dueDateFilter !== "All") {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const taskDate = task.dueDate
                        ? new Date(task.dueDate)
                        : null;
                      if (taskDate) {
                        taskDate.setHours(0, 0, 0, 0);
                      }

                      switch (dueDateFilter) {
                        case "overdue":
                          matchesDueDate =
                            taskDate !== null &&
                            taskDate < today &&
                            task.status !== "completed";
                          break;
                        case "today":
                          matchesDueDate =
                            taskDate !== null &&
                            taskDate.getTime() === today.getTime();
                          break;
                        case "this-week":
                          if (taskDate) {
                            const weekEnd = new Date(today);
                            weekEnd.setDate(today.getDate() + 7);
                            matchesDueDate =
                              taskDate >= today && taskDate <= weekEnd;
                          } else {
                            matchesDueDate = false;
                          }
                          break;
                        case "this-month":
                          if (taskDate) {
                            matchesDueDate =
                              taskDate.getMonth() === today.getMonth() &&
                              taskDate.getFullYear() === today.getFullYear();
                          } else {
                            matchesDueDate = false;
                          }
                          break;
                        case "no-date":
                          matchesDueDate = task.dueDate === undefined;
                          break;
                      }
                    }

                    return (
                      matchesSearch &&
                      matchesStatus &&
                      matchesPriority &&
                      matchesTag &&
                      matchesDueDate
                    );
                  })
                  .sort((a, b) => {
                    if (sortBy === "priority") {
                      const priorityOrder = { high: 3, medium: 2, low: 1 };
                      return (
                        (priorityOrder[b.priority || "medium"] || 2) -
                        (priorityOrder[a.priority || "medium"] || 2)
                      );
                    } else if (sortBy === "manual") {
                      if (
                        typeof a.order === "number" &&
                        typeof b.order === "number"
                      ) {
                        return a.order - b.order;
                      }
                      return 0;
                    } else if (sortBy === "dueDate") {
                      if (!a.dueDate) return 1;
                      if (!b.dueDate) return -1;
                      return (
                        new Date(a.dueDate).getTime() -
                        new Date(b.dueDate).getTime()
                      );
                    }
                    return (
                      new Date(b.createdAt || 0).getTime() -
                      new Date(a.createdAt || 0).getTime()
                    );
                  })
                  .map((task: ITask) => (
                    <li
                      key={task._id}
                      draggable={sortBy === "manual"}
                      onDragStart={
                        sortBy === "manual"
                          ? () => handleDragStart(task._id)
                          : undefined
                      }
                      onDragOver={
                        sortBy === "manual"
                          ? (e) => e.preventDefault()
                          : undefined
                      }
                      onDrop={
                        sortBy === "manual"
                          ? () => handleDropOnTask(task._id)
                          : undefined
                      }
                      className={`bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 border-l-4 shadow-sm hover:shadow-md transition-all ${
                        statusBorderClasses[task.status]
                      } ${
                        sortBy === "manual"
                          ? "cursor-grab active:cursor-grabbing"
                          : ""
                      }`}
                    >
                      {editingId === task._id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            onKeyPress={(e) =>
                              e.key === "Enter" && saveEdit(task._id)
                            }
                          />
                          <textarea
                            className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                            rows={2}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                          />
                          <input
                            type="text"
                            placeholder="Tags (comma-separated)"
                            className="w-full border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                            value={editTags}
                            onChange={(e) => setEditTags(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <select
                              className="border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                              value={editPriority}
                              onChange={(e) =>
                                setEditPriority(
                                  e.target.value as "low" | "medium" | "high",
                                )
                              }
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                            </select>
                            <input
                              type="date"
                              className="flex-1 border dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                              value={editDueDate}
                              onChange={(e) => setEditDueDate(e.target.value)}
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => saveEdit(task._id)}
                              className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition-colors"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingId("")}
                              className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-start gap-2">
                              {sortBy === "manual" && (
                                <span
                                  className="text-gray-400 mt-1"
                                  aria-hidden="true"
                                >
                                  <GripVertical size={16} />
                                </span>
                              )}
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="text-gray-900 dark:text-gray-100 font-semibold">
                                    {task.title}
                                  </h3>
                                  {task.priority && (
                                    <span
                                      className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                        priorityBadgeClasses[
                                          task.priority || "medium"
                                        ]
                                      }`}
                                    >
                                      {task.priority}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                      statusBadgeClasses[task.status]
                                    }`}
                                  >
                                    {task.status}
                                  </span>
                                  <select
                                    value={task.status}
                                    onChange={(e) =>
                                      updateTaskStatus(
                                        task._id,
                                        e.target.value as
                                          | "pending"
                                          | "in-progress"
                                          | "completed",
                                      )
                                    }
                                    className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                    aria-label="Update task status"
                                  >
                                    <option value="pending">Pending</option>
                                    <option value="in-progress">
                                      In Progress
                                    </option>
                                    <option value="completed">Completed</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          </div>
                          {task.description && (
                            <p className="text-gray-600 dark:text-gray-300 text-sm mt-1">
                              {task.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2 mt-2">
                            {task.tags &&
                              task.tags.length > 0 &&
                              task.tags.map((tag, index) => (
                                <span
                                  key={index}
                                  className="text-xs px-2 py-1 bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 rounded-full"
                                >
                                  #{tag}
                                </span>
                              ))}
                            {task.dueDate && (
                              <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
                                Due:{" "}
                                {new Date(task.dueDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          <div className="flex gap-2 mt-3">
                            <button
                              onClick={() => startEdit(task)}
                              className="flex-1 sm:flex-none bg-yellow-500 text-white px-3 py-1.5 text-xs sm:text-sm rounded hover:bg-yellow-600 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteTask(task._id)}
                              className="flex-1 sm:flex-none bg-red-500 text-white px-3 py-1.5 text-xs sm:text-sm rounded hover:bg-red-600 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Calendar View */}
          {view === "calendar" && (
            <div className="space-y-4">
              {/* Calendar Controls */}
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    onClick={() => setCalendarView("month")}
                    className={`px-3 py-1 rounded text-sm ${
                      calendarView === "month"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    Month
                  </button>
                  <button
                    onClick={() => setCalendarView("week")}
                    className={`px-3 py-1 rounded text-sm ${
                      calendarView === "week"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    Week
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      calendarView === "month"
                        ? navigateMonth("prev")
                        : navigateWeek("prev")
                    }
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="font-medium text-gray-800 dark:text-gray-100">
                    {currentDate.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  <button
                    onClick={() =>
                      calendarView === "month"
                        ? navigateMonth("next")
                        : navigateWeek("next")
                    }
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    <ChevronRight size={20} />
                  </button>
                  <button
                    onClick={() => setCurrentDate(new Date())}
                    className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                  >
                    Today
                  </button>
                </div>
              </div>

              {/* Month View */}
              {calendarView === "month" && (
                <div className="border dark:border-gray-600 rounded-lg overflow-hidden">
                  {/* Day Headers */}
                  <div className="grid grid-cols-7 bg-gray-100 dark:bg-gray-700">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                      (day) => (
                        <div
                          key={day}
                          className="p-2 text-center text-sm font-medium text-gray-700 dark:text-gray-300"
                        >
                          {day}
                        </div>
                      ),
                    )}
                  </div>
                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 bg-white dark:bg-gray-800">
                    {getDaysInMonth(currentDate).map((date, index) => {
                      const dayTasks = getTasksForDate(date);
                      const isToday =
                        date.toDateString() === new Date().toDateString();
                      const isCurrentMonth =
                        date.getMonth() === currentDate.getMonth();

                      return (
                        <div
                          key={index}
                          onClick={() => handleDateClick(date)}
                          className={`min-h-[80px] p-2 border-t border-r dark:border-gray-600 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                            !isCurrentMonth
                              ? "bg-gray-50 dark:bg-gray-900 opacity-50"
                              : ""
                          } ${isToday ? "bg-blue-50 dark:bg-blue-900/20" : ""}`}
                        >
                          <div
                            className={`text-sm font-medium mb-1 ${
                              isToday
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-gray-700 dark:text-gray-300"
                            }`}
                          >
                            {date.getDate()}
                          </div>
                          <div className="space-y-1">
                            {dayTasks.slice(0, 2).map((task) => (
                              <div
                                key={task._id}
                                className={`text-xs px-2 py-1 rounded-full truncate ${
                                  statusBadgeClasses[task.status]
                                }`}
                              >
                                {task.title}
                              </div>
                            ))}
                            {dayTasks.length > 2 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                +{dayTasks.length - 2} more
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Week View */}
              {calendarView === "week" && (
                <div className="border dark:border-gray-600 rounded-lg overflow-hidden">
                  <div className="grid grid-cols-7 gap-2 p-4">
                    {getWeekDays(currentDate).map((date, index) => {
                      const dayTasks = getTasksForDate(date);
                      const isToday =
                        date.toDateString() === new Date().toDateString();

                      return (
                        <div
                          key={index}
                          onClick={() => handleDateClick(date)}
                          className={`border dark:border-gray-600 rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow ${
                            isToday
                              ? "bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700"
                              : "bg-white dark:bg-gray-800"
                          }`}
                        >
                          <div className="text-center mb-3">
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {date.toLocaleDateString("en-US", {
                                weekday: "short",
                              })}
                            </div>
                            <div
                              className={`text-2xl font-bold ${
                                isToday
                                  ? "text-blue-600 dark:text-blue-400"
                                  : "text-gray-800 dark:text-gray-100"
                              }`}
                            >
                              {date.getDate()}
                            </div>
                          </div>
                          <div className="space-y-2">
                            {dayTasks.map((task) => (
                              <div
                                key={task._id}
                                className="text-xs p-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-medium truncate text-gray-900 dark:text-gray-100">
                                    {task.title}
                                  </span>
                                  <span
                                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                      statusBadgeClasses[task.status]
                                    }`}
                                  >
                                    {task.status}
                                  </span>
                                </div>
                                {task.priority && (
                                  <div
                                    className={`text-[10px] mt-1 inline-flex px-2 py-0.5 rounded-full font-semibold ${
                                      priorityBadgeClasses[task.priority]
                                    }`}
                                  >
                                    {task.priority}
                                  </div>
                                )}
                              </div>
                            ))}
                            {dayTasks.length === 0 && (
                              <div className="text-xs text-gray-400 dark:text-gray-500 text-center py-2">
                                No tasks
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Timeline View */}
          {view === "timeline" && (
            <div className="space-y-4">
              {/* Overdue Tasks */}
              {tasks.filter(
                (t) =>
                  t.dueDate &&
                  new Date(t.dueDate) < new Date() &&
                  t.status !== "completed",
              ).length > 0 && (
                <div>
                  <h3 className="text-red-600 dark:text-red-400 font-semibold mb-2 flex items-center gap-2">
                    <AlertCircle size={20} />
                    Overdue
                  </h3>
                  <div className="space-y-2">
                    {tasks
                      .filter(
                        (t) =>
                          t.dueDate &&
                          new Date(t.dueDate) < new Date() &&
                          t.status !== "completed",
                      )
                      .map((task) => (
                        <div
                          key={task._id}
                          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-4 border-red-400 dark:border-red-500 p-4 rounded-xl shadow-sm hover:shadow-md transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                                {task.title}
                              </h4>
                              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                Due:{" "}
                                {new Date(task.dueDate!).toLocaleDateString()}
                              </p>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                statusBadgeClasses[task.status]
                              }`}
                            >
                              {task.status}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Today */}
              {tasks.filter(
                (t) =>
                  t.dueDate &&
                  new Date(t.dueDate).toDateString() ===
                    new Date().toDateString(),
              ).length > 0 && (
                <div>
                  <h3 className="text-blue-600 dark:text-blue-400 font-semibold mb-2">
                    Today
                  </h3>
                  <div className="space-y-2">
                    {tasks
                      .filter(
                        (t) =>
                          t.dueDate &&
                          new Date(t.dueDate).toDateString() ===
                            new Date().toDateString(),
                      )
                      .map((task) => (
                        <div
                          key={task._id}
                          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-4 border-blue-400 dark:border-blue-500 p-4 rounded-xl shadow-sm hover:shadow-md transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                                {task.title}
                              </h4>
                              {task.description && (
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                  {task.description}
                                </p>
                              )}
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                statusBadgeClasses[task.status]
                              }`}
                            >
                              {task.status}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Upcoming */}
              {tasks.filter(
                (t) =>
                  t.dueDate &&
                  new Date(t.dueDate) > new Date() &&
                  t.status !== "completed",
              ).length > 0 && (
                <div>
                  <h3 className="text-gray-700 dark:text-gray-300 font-semibold mb-2">
                    Upcoming
                  </h3>
                  <div className="space-y-2">
                    {tasks
                      .filter(
                        (t) =>
                          t.dueDate &&
                          new Date(t.dueDate) > new Date() &&
                          t.status !== "completed",
                      )
                      .sort(
                        (a, b) =>
                          new Date(a.dueDate!).getTime() -
                          new Date(b.dueDate!).getTime(),
                      )
                      .map((task) => (
                        <div
                          key={task._id}
                          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-4 border-gray-300 dark:border-gray-600 p-4 rounded-xl shadow-sm hover:shadow-md transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                                {task.title}
                              </h4>
                              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                Due:{" "}
                                {new Date(task.dueDate!).toLocaleDateString()}
                              </p>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                priorityBadgeClasses[task.priority || "medium"]
                              }`}
                            >
                              {task.priority || "medium"}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* No Due Date */}
              {tasks.filter((t) => !t.dueDate && t.status !== "completed")
                .length > 0 && (
                <div>
                  <h3 className="text-gray-500 dark:text-gray-400 font-semibold mb-2">
                    No Due Date
                  </h3>
                  <div className="space-y-2">
                    {tasks
                      .filter((t) => !t.dueDate && t.status !== "completed")
                      .map((task) => (
                        <div
                          key={task._id}
                          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-4 border-gray-200 dark:border-gray-600 p-4 rounded-xl shadow-sm hover:shadow-md transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                                {task.title}
                              </h4>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                statusBadgeClasses[task.status]
                              }`}
                            >
                              {task.status}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {isLoadingTasks && (
            <div className="flex items-center justify-center py-12">
              <Loader2
                className="animate-spin text-blue-500 dark:text-blue-400"
                size={32}
              />
              <span className="ml-3 text-gray-600 dark:text-gray-300">
                Loading tasks...
              </span>
            </div>
          )}

          {!isLoadingTasks && tasks.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 dark:text-gray-500 mb-2">
                <svg
                  className="mx-auto h-12 w-12"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <p className="text-gray-600 dark:text-gray-300 font-medium">
                No tasks yet
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Create your first task to get started!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
