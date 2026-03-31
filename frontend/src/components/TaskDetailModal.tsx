import { useState, useEffect } from "react";
import { ITask } from "@/types/task";
import { useTaskStore } from "@/store/taskStore";
import CommentThread from "./CommentThread";
import ActivityFeed from "./ActivityFeed";
import FileAttachments from "./FileAttachments";
import { ILabel } from "@/types/task";
import {
  X,
  Link2,
  Timer,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";
import { useRouter } from "next/router";

interface Props {
  task: ITask;
  allTasks: ITask[];
  onClose: () => void;
  onUpdate: () => void;
}

interface DepInfo {
  _id: string;
  title: string;
  status: string;
  priority: string;
}

export default function TaskDetailModal({
  task,
  allTasks,
  onClose,
  onUpdate,
}: Props) {
  const router = useRouter();
  const getDependenciesAction = useTaskStore((s) => s.getDependencies);
  const addDependencyAction = useTaskStore((s) => s.addDependency);
  const removeDependencyAction = useTaskStore((s) => s.removeDependency);

  const [dependencies, setDependencies] = useState<DepInfo[]>([]);
  const [dependents, setDependents] = useState<DepInfo[]>([]);
  const [showDepPicker, setShowDepPicker] = useState(false);
  const [depSearch, setDepSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"comments" | "activity">(
    "comments",
  );

  const fetchDeps = async () => {
    const data = await getDependenciesAction(task._id);
    setDependencies(data.dependencies);
    setDependents(data.dependents);
  };

  useEffect(() => {
    fetchDeps();
  }, [task._id]);

  const addDep = async (depId: string) => {
    try {
      await addDependencyAction(task._id, depId);
      fetchDeps();
      onUpdate();
    } catch {
      // error handled by store
    }
    setShowDepPicker(false);
    setDepSearch("");
  };

  const removeDep = async (depId: string) => {
    await removeDependencyAction(task._id, depId);
    fetchDeps();
    onUpdate();
  };

  const statusColors: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    "in-progress":
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    completed:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  };

  const availableTasks = allTasks.filter(
    (t) =>
      t._id !== task._id &&
      !dependencies.some((d) => d._id === t._id) &&
      t.title.toLowerCase().includes(depSearch.toLowerCase()),
  );

  const blockedDeps = dependencies.filter((d) => d.status !== "completed");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-200/50 dark:border-gray-700/50 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white truncate">
              {task.title}
            </h2>
            {task.description && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                {task.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span
                className={`text-xs px-2 py-1 rounded-full font-semibold ${statusColors[task.status]}`}
              >
                {task.status}
              </span>
              {task.priority && (
                <span
                  className={`text-xs px-2 py-1 rounded-full font-semibold ${
                    task.priority === "high"
                      ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200"
                      : task.priority === "medium"
                        ? "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                  }`}
                >
                  {task.priority}
                </span>
              )}
              {task.estimatedMinutes && (
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Timer size={12} />
                  {task.estimatedMinutes}m est
                  {task.actualMinutes ? ` / ${task.actualMinutes}m actual` : ""}
                </span>
              )}
            </div>
            {/* Labels */}
            {task.labels && task.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {(task.labels as ILabel[]).map((label) =>
                  typeof label === "object" ? (
                    <span
                      key={label._id}
                      className="text-[10px] px-2 py-0.5 rounded-full font-semibold text-white"
                      style={{ backgroundColor: label.color }}
                    >
                      {label.name}
                    </span>
                  ) : null,
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => router.push(`/focus?taskId=${task._id}`)}
              className="p-2 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-xl transition-colors"
              title="Start Focus Session"
            >
              <Timer size={18} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Dependencies Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Link2 size={14} className="text-orange-500" />
                Dependencies ({dependencies.length})
              </h4>
              <button
                onClick={() => setShowDepPicker(!showDepPicker)}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                {showDepPicker ? (
                  <ChevronUp size={12} />
                ) : (
                  <ChevronDown size={12} />
                )}
                {showDepPicker ? "Cancel" : "Add"}
              </button>
            </div>

            {blockedDeps.length > 0 && task.status !== "completed" && (
              <div className="flex items-center gap-2 p-2 bg-amber-50 dark:bg-amber-900/20 rounded-xl text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle size={14} />
                <span>
                  Blocked by {blockedDeps.length} incomplete{" "}
                  {blockedDeps.length === 1 ? "task" : "tasks"}
                </span>
              </div>
            )}

            {showDepPicker && (
              <div className="space-y-2 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                <input
                  className="input-field text-sm py-1.5"
                  placeholder="Search tasks..."
                  value={depSearch}
                  onChange={(e) => setDepSearch(e.target.value)}
                  autoFocus
                />
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {availableTasks.slice(0, 10).map((t) => (
                    <button
                      key={t._id}
                      onClick={() => addDep(t._id)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-white dark:hover:bg-gray-700 transition-colors flex items-center justify-between group text-sm"
                    >
                      <span className="truncate text-gray-700 dark:text-gray-300">
                        {t.title}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${statusColors[t.status]}`}
                      >
                        {t.status}
                      </span>
                    </button>
                  ))}
                  {availableTasks.length === 0 && (
                    <p className="text-xs text-gray-400 text-center py-2">
                      No tasks available
                    </p>
                  )}
                </div>
              </div>
            )}

            {dependencies.length > 0 && (
              <div className="space-y-1">
                {dependencies.map((dep) => (
                  <div
                    key={dep._id}
                    className="flex items-center justify-between px-3 py-2 bg-gray-50/80 dark:bg-gray-800/80 rounded-xl text-sm group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${dep.status === "completed" ? "bg-emerald-500" : "bg-amber-500"}`}
                      />
                      <span className="truncate text-gray-700 dark:text-gray-300">
                        {dep.title}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${statusColors[dep.status]}`}
                      >
                        {dep.status}
                      </span>
                    </div>
                    <button
                      onClick={() => removeDep(dep._id)}
                      className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {dependents.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">
                  Blocking {dependents.length}{" "}
                  {dependents.length === 1 ? "task" : "tasks"}:
                </p>
                <div className="flex flex-wrap gap-1">
                  {dependents.map((d) => (
                    <span
                      key={d._id}
                      className="text-[11px] px-2 py-1 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 rounded-full"
                    >
                      {d.title}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tabs: Comments / Activity */}
          <div>
            <div className="flex gap-1 mb-3 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
              <button
                onClick={() => setActiveTab("comments")}
                className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === "comments"
                    ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                Comments
              </button>
              <button
                onClick={() => setActiveTab("activity")}
                className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === "activity"
                    ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                Activity
              </button>
            </div>

            {activeTab === "comments" ? (
              <CommentThread taskId={task._id} />
            ) : (
              <ActivityFeed taskId={task._id} />
            )}
          </div>

          {/* File Attachments */}
          <FileAttachments
            taskId={task._id}
            attachments={task.attachments || []}
            onUpdate={onUpdate}
          />
        </div>
      </div>
    </div>
  );
}
