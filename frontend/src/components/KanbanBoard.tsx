import { ITask } from "@/types/task";
import {
  GripVertical,
  Pencil,
  Trash2,
  Plus,
  MoreHorizontal,
} from "lucide-react";
import { useState, useCallback } from "react";

interface KanbanBoardProps {
  tasks: ITask[];
  onStatusChange: (taskId: string, status: ITask["status"]) => void;
  onDelete: (taskId: string) => void;
  onEdit: (task: ITask) => void;
  statusBadgeClasses: Record<ITask["status"], string>;
  priorityBadgeClasses: Record<"low" | "medium" | "high", string>;
}

const COLUMNS: {
  key: ITask["status"];
  label: string;
  color: string;
  bgColor: string;
  headerBg: string;
}[] = [
  {
    key: "pending",
    label: "Pending",
    color: "text-gray-700 dark:text-gray-200",
    bgColor: "bg-gray-50 dark:bg-gray-900/50",
    headerBg: "bg-gray-200 dark:bg-gray-700",
  },
  {
    key: "in-progress",
    label: "In Progress",
    color: "text-amber-700 dark:text-amber-200",
    bgColor: "bg-amber-50 dark:bg-amber-900/10",
    headerBg: "bg-amber-200 dark:bg-amber-800/40",
  },
  {
    key: "completed",
    label: "Completed",
    color: "text-emerald-700 dark:text-emerald-200",
    bgColor: "bg-emerald-50 dark:bg-emerald-900/10",
    headerBg: "bg-emerald-200 dark:bg-emerald-800/40",
  },
];

export default function KanbanBoard({
  tasks,
  onStatusChange,
  onDelete,
  onEdit,
  statusBadgeClasses,
  priorityBadgeClasses,
}: KanbanBoardProps) {
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ITask["status"] | null>(
    null,
  );

  const handleDragStart = useCallback((taskId: string) => {
    setDragTaskId(taskId);
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, column: ITask["status"]) => {
      e.preventDefault();
      setDragOverColumn(column);
    },
    [],
  );

  const handleDragLeave = useCallback(() => {
    setDragOverColumn(null);
  }, []);

  const handleDrop = useCallback(
    (column: ITask["status"]) => {
      if (dragTaskId) {
        const task = tasks.find((t) => t._id === dragTaskId);
        if (task && task.status !== column) {
          onStatusChange(dragTaskId, column);
        }
      }
      setDragTaskId(null);
      setDragOverColumn(null);
    },
    [dragTaskId, tasks, onStatusChange],
  );

  const handleDragEnd = useCallback(() => {
    setDragTaskId(null);
    setDragOverColumn(null);
  }, []);

  const getColumnTasks = (status: ITask["status"]) =>
    tasks.filter((t) => t.status === status);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {COLUMNS.map((col) => {
        const colTasks = getColumnTasks(col.key);
        const isDragOver = dragOverColumn === col.key;

        return (
          <div
            key={col.key}
            className={`rounded-xl border-2 transition-all min-h-[300px] flex flex-col ${
              isDragOver
                ? "border-blue-400 dark:border-blue-500 shadow-lg scale-[1.01]"
                : "border-gray-200 dark:border-gray-700"
            } ${col.bgColor}`}
            onDragOver={(e) => handleDragOver(e, col.key)}
            onDragLeave={handleDragLeave}
            onDrop={() => handleDrop(col.key)}
          >
            {/* Column Header */}
            <div
              className={`px-4 py-3 rounded-t-xl ${col.headerBg} flex items-center justify-between`}
            >
              <div className="flex items-center gap-2">
                <h3 className={`font-semibold text-sm ${col.color}`}>
                  {col.label}
                </h3>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${col.color} bg-white/60 dark:bg-black/20`}
                >
                  {colTasks.length}
                </span>
              </div>
            </div>

            {/* Cards */}
            <div className="flex-1 p-3 space-y-3 overflow-y-auto max-h-[600px]">
              {colTasks.map((task) => (
                <div
                  key={task._id}
                  draggable
                  onDragStart={() => handleDragStart(task._id)}
                  onDragEnd={handleDragEnd}
                  className={`bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700 cursor-grab active:cursor-grabbing hover:shadow-md transition-all group ${
                    dragTaskId === task._id ? "opacity-50 scale-95" : ""
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-tight">
                      {task.title}
                    </h4>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onEdit(task)}
                        className="p-1 text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 rounded"
                        aria-label="Edit task"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => onDelete(task._id)}
                        className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded"
                        aria-label="Delete task"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  {task.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">
                      {task.description}
                    </p>
                  )}

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {task.priority && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          priorityBadgeClasses[task.priority]
                        }`}
                      >
                        {task.priority}
                      </span>
                    )}
                    {task.dueDate && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          new Date(task.dueDate) < new Date() &&
                          task.status !== "completed"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                    {task.tags &&
                      task.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    {task.tags && task.tags.length > 2 && (
                      <span className="text-[10px] text-gray-400 dark:text-gray-500">
                        +{task.tags.length - 2}
                      </span>
                    )}
                  </div>

                  {/* Estimated duration */}
                  {task.estimatedMinutes && (
                    <div className="mt-2 text-[10px] text-gray-400 dark:text-gray-500">
                      ⏱ {task.estimatedMinutes}min
                    </div>
                  )}
                </div>
              ))}

              {colTasks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-8 text-gray-400 dark:text-gray-500">
                  <p className="text-sm">Drop tasks here</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
