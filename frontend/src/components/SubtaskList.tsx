import { useState } from "react";
import { ISubtask } from "@/types/task";
import { useTaskStore } from "@/store/taskStore";
import toast from "react-hot-toast";
import { Plus, Trash2, Check, X, Pencil } from "lucide-react";

interface SubtaskListProps {
  taskId: string;
  subtasks: ISubtask[];
  onUpdate?: () => void;
}

export default function SubtaskList({
  taskId,
  subtasks,
  onUpdate,
}: SubtaskListProps) {
  const addSubtaskAction = useTaskStore((s) => s.addSubtask);
  const updateSubtaskAction = useTaskStore((s) => s.updateSubtask);
  const deleteSubtaskAction = useTaskStore((s) => s.deleteSubtask);
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const completedCount = subtasks.filter((s) => s.completed).length;
  const total = subtasks.length;
  const progress = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const addSubtask = async () => {
    if (!newTitle.trim()) return;
    await addSubtaskAction(taskId, newTitle.trim());
    setNewTitle("");
    setAdding(false);
    onUpdate?.();
  };

  const toggleSubtask = async (subtaskId: string, completed: boolean) => {
    await updateSubtaskAction(taskId, subtaskId, { completed: !completed });
    onUpdate?.();
  };

  const deleteSubtask = async (subtaskId: string) => {
    await deleteSubtaskAction(taskId, subtaskId);
    onUpdate?.();
  };

  const saveEdit = async (subtaskId: string) => {
    if (!editTitle.trim()) return;
    await updateSubtaskAction(taskId, subtaskId, { title: editTitle.trim() });
    setEditingId(null);
    onUpdate?.();
  };

  return (
    <div className="mt-2 space-y-2">
      {/* Progress bar */}
      {total > 0 && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
            {completedCount}/{total}
          </span>
        </div>
      )}

      {/* Subtask items */}
      <ul className="space-y-1">
        {subtasks.map((sub) => (
          <li
            key={sub._id}
            className="flex items-center gap-2 group px-1 py-0.5 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50"
          >
            <button
              onClick={() => toggleSubtask(sub._id, sub.completed)}
              className={`flex-shrink-0 w-4 h-4 rounded border transition-colors ${
                sub.completed
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "border-gray-300 dark:border-gray-500 hover:border-emerald-400"
              } flex items-center justify-center`}
            >
              {sub.completed && <Check size={10} strokeWidth={3} />}
            </button>

            {editingId === sub._id ? (
              <div className="flex-1 flex items-center gap-1">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEdit(sub._id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="flex-1 text-sm px-1 py-0.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-1 focus:ring-blue-500"
                  autoFocus
                />
                <button
                  onClick={() => saveEdit(sub._id)}
                  className="text-emerald-500 hover:text-emerald-600"
                >
                  <Check size={14} />
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <>
                <span
                  className={`flex-1 text-sm ${
                    sub.completed
                      ? "line-through text-gray-400 dark:text-gray-500"
                      : "text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {sub.title}
                </span>
                <div className="hidden group-hover:flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingId(sub._id);
                      setEditTitle(sub.title);
                    }}
                    className="text-gray-400 hover:text-blue-500"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    onClick={() => deleteSubtask(sub._id)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {/* Add subtask */}
      {adding ? (
        <div className="flex items-center gap-1">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addSubtask();
              if (e.key === "Escape") {
                setAdding(false);
                setNewTitle("");
              }
            }}
            placeholder="Subtask title..."
            className="flex-1 text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-1 focus:ring-blue-500"
            autoFocus
          />
          <button
            onClick={addSubtask}
            className="text-emerald-500 hover:text-emerald-600 p-1"
          >
            <Check size={16} />
          </button>
          <button
            onClick={() => {
              setAdding(false);
              setNewTitle("");
            }}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
        >
          <Plus size={14} />
          Add subtask
        </button>
      )}
    </div>
  );
}
