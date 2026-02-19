import { useState } from "react";
import {
  Edit,
  Trash2,
  Search,
  CalendarDays,
  Tag,
  LayoutGrid,
  Rows,
} from "lucide-react";
import { ITask } from "@/types/task";

interface TaskListProps {
  tasks: ITask[];
  onRemove: (id: string) => void;
  onEdit: (task: ITask) => void;
  onStatusChange: (id: string, status: ITask["status"]) => void;
}

export default function TaskList({
  tasks,
  onRemove,
  onEdit,
  onStatusChange,
}: TaskListProps) {
  const statusLabels: Record<ITask["status"], string> = {
    pending: "Pending",
    "in-progress": "In Progress",
    completed: "Completed",
  };

  const statusStyles: Record<ITask["status"], string> = {
    pending: "bg-gray-100 text-gray-700",
    "in-progress": "bg-amber-100 text-amber-800",
    completed: "bg-emerald-100 text-emerald-800",
  };

  const statusBorderStyles: Record<ITask["status"], string> = {
    pending: "border-gray-300",
    "in-progress": "border-amber-400",
    completed: "border-emerald-400",
  };

  const priorityStyles: Record<"low" | "medium" | "high", string> = {
    low: "bg-blue-100 text-blue-800",
    medium: "bg-orange-100 text-orange-800",
    high: "bg-red-100 text-red-800",
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [layout, setLayout] = useState<"cards" | "compact">("cards");
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [editTaskValue, setEditTaskValue] = useState<string | null>(null);

  const handleEditStart = (task: ITask) => {
    setEditTaskId(task._id);
    setEditTaskValue(task.title);
  };

  const handleEditSave = () => {
    if (editTaskId && editTaskValue !== null) {
      const taskToEdit = tasks.find((t) => t._id === editTaskId);
      if (taskToEdit) {
        onEdit({ ...taskToEdit, title: editTaskValue });
      }
    }
    setEditTaskId(null);
    setEditTaskValue("");
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === "All" || task.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* Dashboard Header */}
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500">Manage your tasks efficiently</p>
      </header>

      {/* Controls */}
      <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
        <div className="flex items-center bg-white rounded-lg shadow px-3 py-2 w-full md:w-1/3">
          <Search className="text-gray-400 mr-2" size={20} />
          <input
            type="text"
            placeholder="Search tasks..."
            className="w-full outline-none"
            aria-label="Search tasks"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="bg-white rounded-lg shadow px-3 py-2 outline-none"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <div className="flex items-center gap-2 bg-white rounded-lg shadow px-2 py-1">
          <button
            type="button"
            onClick={() => setLayout("cards")}
            className={`p-2 rounded-md transition-colors ${
              layout === "cards"
                ? "bg-gray-100 text-gray-900"
                : "text-gray-500 hover:text-gray-700"
            }`}
            aria-label="Card view"
            aria-pressed={layout === "cards"}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            onClick={() => setLayout("compact")}
            className={`p-2 rounded-md transition-colors ${
              layout === "compact"
                ? "bg-gray-100 text-gray-900"
                : "text-gray-500 hover:text-gray-700"
            }`}
            aria-label="Compact list view"
            aria-pressed={layout === "compact"}
          >
            <Rows size={16} />
          </button>
        </div>
      </div>

      {/* Task Cards */}
      {layout === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTasks.map((task) => (
            <div
              key={task._id}
              className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-5 border-l-4 ${
                statusBorderStyles[task.status]
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  {editTaskId === task._id ? (
                    <input
                      type="text"
                      value={editTaskValue || ""}
                      onChange={(e) => setEditTaskValue(e.target.value)}
                      className="border px-3 py-2 rounded-lg w-full"
                    />
                  ) : (
                    <h3 className="text-lg font-semibold text-gray-900">
                      {task.title}
                    </h3>
                  )}
                  {task.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                </div>
                {task.priority && (
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      priorityStyles[task.priority]
                    }`}
                  >
                    {task.priority}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span
                  className={`text-xs font-semibold px-2 py-1 rounded-full ${
                    statusStyles[task.status]
                  }`}
                >
                  {statusLabels[task.status]}
                </span>
                {task.dueDate && (
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <CalendarDays size={14} />
                    {new Date(task.dueDate).toLocaleDateString()}
                  </span>
                )}
              </div>

              {task.tags && task.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-full flex items-center gap-1"
                    >
                      <Tag size={12} />
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between mt-5">
                <select
                  value={task.status}
                  onChange={(e) =>
                    onStatusChange(task._id, e.target.value as ITask["status"])
                  }
                  className="border rounded-lg px-2 py-1 text-xs"
                  aria-label="Update task status"
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>

                <div className="flex items-center gap-2">
                  {editTaskId === task._id ? (
                    <button
                      onClick={handleEditSave}
                      className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      onClick={() => handleEditStart(task)}
                      className="text-blue-600 hover:text-blue-800"
                      aria-label="Edit task"
                    >
                      <Edit size={18} />
                    </button>
                  )}
                  <button
                    onClick={() => onRemove(task._id)}
                    className="text-red-500 hover:text-red-700"
                    aria-label="Delete task"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filteredTasks.length === 0 && (
            <div
              className="col-span-full text-center py-8 text-gray-500"
              role="status"
              aria-live="polite"
            >
              No tasks found
            </div>
          )}
        </div>
      )}

      {layout === "compact" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <ul className="divide-y">
            {filteredTasks.map((task) => (
              <li key={task._id} className="p-4">
                <div
                  className={`border-l-4 pl-4 ${
                    statusBorderStyles[task.status]
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      {editTaskId === task._id ? (
                        <input
                          type="text"
                          value={editTaskValue || ""}
                          onChange={(e) => setEditTaskValue(e.target.value)}
                          className="border px-3 py-2 rounded-lg w-full"
                        />
                      ) : (
                        <h3 className="text-base font-semibold text-gray-900">
                          {task.title}
                        </h3>
                      )}
                      {task.description && (
                        <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span
                          className={`text-xs font-semibold px-2 py-1 rounded-full ${
                            statusStyles[task.status]
                          }`}
                        >
                          {statusLabels[task.status]}
                        </span>
                        {task.priority && (
                          <span
                            className={`text-xs font-semibold px-2 py-1 rounded-full ${
                              priorityStyles[task.priority]
                            }`}
                          >
                            {task.priority}
                          </span>
                        )}
                        {task.dueDate && (
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <CalendarDays size={14} />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onStatusChange(
                            task._id,
                            e.target.value as ITask["status"],
                          )
                        }
                        className="border rounded-lg px-2 py-1 text-xs"
                        aria-label="Update task status"
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      {editTaskId === task._id ? (
                        <button
                          onClick={handleEditSave}
                          className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg"
                        >
                          Save
                        </button>
                      ) : (
                        <button
                          onClick={() => handleEditStart(task)}
                          className="text-blue-600 hover:text-blue-800"
                          aria-label="Edit task"
                        >
                          <Edit size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => onRemove(task._id)}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Delete task"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
            {filteredTasks.length === 0 && (
              <li className="text-center py-8 text-gray-500" role="status">
                No tasks found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
