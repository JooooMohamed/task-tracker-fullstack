import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import api from "@/utils/api";
import toast from "react-hot-toast";
import { useDarkMode } from "@/context/DarkModeContext";
import { IBoard, ITask } from "@/types/task";
import SubtaskList from "@/components/SubtaskList";
import Link from "next/link";
import {
  ArrowLeft,
  Moon,
  Sun,
  Plus,
  Users,
  Trash2,
  Settings,
  UserPlus,
  Crown,
  Shield,
  UserMinus,
  X,
  CheckCircle2,
  Clock,
  AlertCircle,
  LayoutGrid,
  GripVertical,
} from "lucide-react";

export default function Boards() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const initialize = useAuthStore((s) => s.initialize);
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useDarkMode();

  const [boards, setBoards] = useState<IBoard[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [newBoardDesc, setNewBoardDesc] = useState("");

  // Active board view
  const [activeBoard, setActiveBoard] = useState<IBoard | null>(null);
  const [boardTasks, setBoardTasks] = useState<ITask[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");

  // New task form
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState<"low" | "medium" | "high">(
    "medium",
  );
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskStatus, setTaskStatus] = useState<
    "pending" | "in-progress" | "completed"
  >("pending");

  // Drag-and-drop state
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  const fetchBoards = async () => {
    try {
      const res = await api.get("/api/boards");
      setBoards(res.data);
    } catch {
      toast.error("Failed to load boards");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchBoards();
  }, [user]);

  const createBoard = async () => {
    if (!newBoardName.trim()) return;
    try {
      await api.post("/api/boards", {
        name: newBoardName.trim(),
        description: newBoardDesc.trim(),
      });
      setNewBoardName("");
      setNewBoardDesc("");
      setShowCreate(false);
      toast.success("Board created!");
      fetchBoards();
    } catch {
      toast.error("Failed to create board");
    }
  };

  const deleteBoard = async (boardId: string) => {
    if (!confirm("Delete this board? All task associations will be removed."))
      return;
    try {
      await api.delete(`/api/boards/${boardId}`);
      toast.success("Board deleted");
      if (activeBoard?._id === boardId) setActiveBoard(null);
      fetchBoards();
    } catch {
      toast.error("Failed to delete board");
    }
  };

  const openBoard = async (boardId: string) => {
    try {
      const res = await api.get(`/api/boards/${boardId}`);
      setActiveBoard(res.data.board);
      setBoardTasks(res.data.tasks);
    } catch {
      toast.error("Failed to open board");
    }
  };

  const refreshBoard = async () => {
    if (!activeBoard) return;
    await openBoard(activeBoard._id);
  };

  const inviteMember = async () => {
    if (!inviteEmail.trim() || !activeBoard) return;
    try {
      const res = await api.post(`/api/boards/${activeBoard._id}/invite`, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      toast.success(res.data.message);
      setInviteEmail("");
      setShowInvite(false);
      refreshBoard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to invite");
    }
  };

  const removeMember = async (memberId: string) => {
    if (!activeBoard || !confirm("Remove this member?")) return;
    try {
      await api.delete(`/api/boards/${activeBoard._id}/members/${memberId}`);
      toast.success("Member removed");
      refreshBoard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to remove member");
    }
  };

  const createBoardTask = async () => {
    if (!taskTitle.trim() || !activeBoard) return;
    try {
      await api.post(`/api/boards/${activeBoard._id}/tasks`, {
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        priority: taskPriority,
        dueDate: taskDueDate || undefined,
        assignedTo: taskAssignee || undefined,
        status: taskStatus,
      });
      setTaskTitle("");
      setTaskDesc("");
      setTaskPriority("medium");
      setTaskDueDate("");
      setTaskAssignee("");
      setTaskStatus("pending");
      setShowTaskForm(false);
      toast.success("Task created!");
      refreshBoard();
    } catch {
      toast.error("Failed to create task");
    }
  };

  const updateBoardTaskStatus = async (taskId: string, status: string) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { status });
      toast.success("Status updated");
      refreshBoard();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const assignTask = async (taskId: string, assignedTo: string) => {
    try {
      await api.put(`/api/boards/tasks/${taskId}/assign`, {
        assignedTo: assignedTo || null,
      });
      toast.success("Task assigned");
      refreshBoard();
    } catch {
      toast.error("Failed to assign task");
    }
  };

  const deleteBoardTask = async (taskId: string) => {
    try {
      await api.delete(`/api/tasks/${taskId}`);
      toast.success("Task deleted");
      refreshBoard();
    } catch {
      toast.error("Failed to delete task");
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "owner":
        return <Crown size={14} className="text-amber-500" />;
      case "admin":
        return <Shield size={14} className="text-blue-500" />;
      default:
        return <Users size={14} className="text-gray-400" />;
    }
  };

  const myRole = activeBoard?.members.find(
    (m) => m.user._id === (user as any)?._id,
  )?.role;

  const statusClasses: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    "in-progress":
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    completed:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  };

  const priorityClasses: Record<string, string> = {
    low: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
    medium:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
    high: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-screen gradient-mesh bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  // ─── Board Detail View ────────────────────────────────────
  if (activeBoard) {
    const columns: { key: string; label: string; icon: React.ReactNode }[] = [
      {
        key: "pending",
        label: "Pending",
        icon: <Clock size={16} className="text-gray-500" />,
      },
      {
        key: "in-progress",
        label: "In Progress",
        icon: <AlertCircle size={16} className="text-amber-500" />,
      },
      {
        key: "completed",
        label: "Completed",
        icon: <CheckCircle2 size={16} className="text-emerald-500" />,
      },
    ];

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
        <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveBoard(null)}
                className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h1 className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                  <LayoutGrid size={18} className="text-indigo-500" />
                  {activeBoard.name}
                </h1>
                {activeBoard.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {activeBoard.description}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowInvite(true)}
                className="flex items-center gap-1 text-sm bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-3 py-1.5 rounded-xl hover:bg-indigo-500/20 transition-all font-medium"
              >
                <UserPlus size={16} />
                <span className="hidden sm:inline">Invite</span>
              </button>
              <button
                onClick={() => setShowTaskForm(true)}
                className="flex items-center gap-1 text-sm btn-primary py-1.5 px-3"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Add Task</span>
              </button>
              <button
                onClick={toggleDarkMode}
                className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              >
                {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-slide-up">
          {/* Members Bar */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Users size={16} /> Members ({activeBoard.members.length})
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeBoard.members.map((m) => (
                <div
                  key={m.user._id}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-50/80 dark:bg-gray-800/80 rounded-xl text-sm border border-gray-200/50 dark:border-gray-700/50"
                >
                  {getRoleIcon(m.role)}
                  <span className="text-gray-800 dark:text-gray-200">
                    {m.user.name}
                  </span>
                  <span className="text-xs text-gray-400">({m.role})</span>
                  {(myRole === "owner" || myRole === "admin") &&
                    m.role !== "owner" && (
                      <button
                        onClick={() => removeMember(m.user._id)}
                        className="text-red-400 hover:text-red-600 ml-1"
                      >
                        <UserMinus size={14} />
                      </button>
                    )}
                </div>
              ))}
            </div>
          </div>

          {/* Invite Modal */}
          {showInvite && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 w-full max-w-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Invite Member
                  </h2>
                  <button
                    onClick={() => setShowInvite(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    type="email"
                    placeholder="Email address"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyDown={(e) => e.key === "Enter" && inviteMember()}
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as "member" | "admin")
                    }
                    className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    onClick={inviteMember}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Send Invite
                  </button>
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                    If the user is already registered, they will be added
                    instantly. Otherwise the invite is saved for when they sign
                    up.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* New Task Modal */}
          {showTaskForm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 w-full max-w-lg">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    New Board Task
                  </h2>
                  <button
                    onClick={() => setShowTaskForm(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Task title"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyDown={(e) => e.key === "Enter" && createBoardTask()}
                  />
                  <textarea
                    placeholder="Description (optional)"
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as any)}
                      className="px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                    <select
                      value={taskStatus}
                      onChange={(e) => setTaskStatus(e.target.value as any)}
                      className="px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      className="px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Unassigned</option>
                      {activeBoard.members.map((m) => (
                        <option key={m.user._id} value={m.user._id}>
                          {m.user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={createBoardTask}
                    className="w-full bg-emerald-600 text-white py-2 rounded-lg hover:bg-emerald-700 transition-colors"
                  >
                    Create Task
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Kanban Columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {columns.map((col) => {
              const colTasks = boardTasks.filter((t) => t.status === col.key);
              return (
                <div
                  key={col.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col.key);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={async () => {
                    setDragOverCol(null);
                    if (dragTaskId) {
                      const task = boardTasks.find((t) => t._id === dragTaskId);
                      if (task && task.status !== col.key) {
                        await updateBoardTaskStatus(dragTaskId, col.key);
                      }
                      setDragTaskId(null);
                    }
                  }}
                  className={`bg-gray-100 dark:bg-gray-800/50 rounded-xl p-4 min-h-[200px] transition-all ${
                    dragOverCol === col.key
                      ? "ring-2 ring-blue-400 dark:ring-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : ""
                  }`}
                >
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    {col.icon}
                    {col.label}
                    <span className="ml-auto text-xs bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full">
                      {colTasks.length}
                    </span>
                  </h3>
                  <div className="space-y-2">
                    {colTasks.map((task) => {
                      const assignee =
                        task.assignedTo && typeof task.assignedTo === "object"
                          ? task.assignedTo
                          : null;
                      return (
                        <div
                          key={task._id}
                          draggable
                          onDragStart={() => setDragTaskId(task._id)}
                          onDragEnd={() => {
                            setDragTaskId(null);
                            setDragOverCol(null);
                          }}
                          className={`bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all cursor-grab active:cursor-grabbing ${
                            dragTaskId === task._id ? "opacity-50 scale-95" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div className="flex items-center gap-1">
                              <span
                                className="text-gray-400 cursor-grab active:cursor-grabbing"
                                aria-hidden="true"
                              >
                                <GripVertical size={14} />
                              </span>
                              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {task.title}
                              </h4>
                            </div>
                            <button
                              onClick={() => deleteBoardTask(task._id)}
                              className="text-gray-400 hover:text-red-500 flex-shrink-0"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          {task.description && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                              {task.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1 mb-2">
                            <span
                              className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                                priorityClasses[task.priority || "medium"]
                              }`}
                            >
                              {task.priority || "medium"}
                            </span>
                            {task.dueDate && (
                              <span className="text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
                                {new Date(task.dueDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          {/* Subtasks */}
                          <SubtaskList
                            taskId={task._id}
                            subtasks={task.subtasks || []}
                            onUpdate={refreshBoard}
                          />
                          <div className="flex items-center gap-2 mt-2">
                            <select
                              value={task.status}
                              onChange={(e) =>
                                updateBoardTaskStatus(task._id, e.target.value)
                              }
                              className="flex-1 text-xs px-1.5 py-1 border dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 outline-none"
                            >
                              <option value="pending">Pending</option>
                              <option value="in-progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                            <select
                              value={assignee ? assignee._id : ""}
                              onChange={(e) =>
                                assignTask(task._id, e.target.value)
                              }
                              className="flex-1 text-xs px-1.5 py-1 border dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 outline-none"
                            >
                              <option value="">Unassigned</option>
                              {activeBoard.members.map((m) => (
                                <option key={m.user._id} value={m.user._id}>
                                  {m.user.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          {assignee && (
                            <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                              <Users size={12} />
                              {assignee.name}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {colTasks.length === 0 && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-4">
                        No tasks
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ─── Boards List View ─────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
            >
              <ArrowLeft size={18} />
            </Link>
            <h1 className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <Users size={18} className="text-indigo-500" />
              Shared Boards
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCreate(true)}
              className="btn-primary flex items-center gap-1 text-sm py-1.5 px-3"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">New Board</span>
            </button>
            <button
              onClick={toggleDarkMode}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4 animate-slide-up">
        {/* Create Board Modal */}
        {showCreate && (
          <div className="glass-card p-5 animate-scale-in">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3">
              Create New Board
            </h2>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Board name"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                className="input-field"
                onKeyDown={(e) => e.key === "Enter" && createBoard()}
                autoFocus
              />
              <textarea
                placeholder="Description (optional)"
                value={newBoardDesc}
                onChange={(e) => setNewBoardDesc(e.target.value)}
                rows={2}
                className="input-field resize-none"
              />
              <div className="flex gap-2">
                <button onClick={createBoard} className="btn-primary py-2 px-4">
                  Create
                </button>
                <button
                  onClick={() => setShowCreate(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Boards Grid */}
        {boards.length === 0 ? (
          <div className="text-center py-16">
            <Users
              size={48}
              className="mx-auto text-gray-300 dark:text-gray-600 mb-4"
            />
            <h2 className="text-lg font-semibold text-gray-600 dark:text-gray-400 mb-2">
              No boards yet
            </h2>
            <p className="text-gray-500 dark:text-gray-500 mb-4">
              Create a board to start collaborating with your team.
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="btn-primary py-2 px-4"
            >
              Create Your First Board
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {boards.map((board) => (
              <div
                key={board._id}
                className="glass-card hover:shadow-lg transition-all cursor-pointer group"
                onClick={() => openBoard(board._id)}
              >
                <div className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {board.name}
                    </h3>
                    {board.owner._id === (user as any)?._id && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteBoard(board._id);
                        }}
                        className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  {board.description && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">
                      {board.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
                    <span className="flex items-center gap-1">
                      <Users size={12} />
                      {board.members.length} member
                      {board.members.length !== 1 ? "s" : ""}
                    </span>
                    <span>
                      {board.completedCount ?? 0}/{board.taskCount ?? 0} tasks
                      done
                    </span>
                  </div>
                  {(board.taskCount ?? 0) > 0 && (
                    <div className="mt-2 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{
                          width: `${Math.round(
                            ((board.completedCount ?? 0) /
                              (board.taskCount ?? 1)) *
                              100,
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
