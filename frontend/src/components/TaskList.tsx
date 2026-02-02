import { useState } from "react";
import { Plus, Edit, Trash2, Search } from "lucide-react";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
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
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="bg-white rounded-lg shadow px-3 py-2 outline-none"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option>All</option>
          <option>Pending</option>
          <option>In Progress</option>
          <option>Completed</option>
        </select>
      </div>

      {/* Task Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 font-medium text-gray-600">Task</th>
              <th className="px-6 py-3 font-medium text-gray-600">Status</th>
              <th className="px-6 py-3 font-medium text-gray-600 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.map((task) => (
              <tr key={task._id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">
                  {editTaskId === task._id ? (
                    <input
                      type="text"
                      value={editTaskValue || ""}
                      onChange={(e) => setEditTaskValue(e.target.value)}
                      className="border px-2 py-1 rounded w-full"
                    />
                  ) : (
                    task.title
                  )}
                </td>
                <td className="px-6 py-3">
                  <select
                    value={task.status}
                    onChange={(e) =>
                      onStatusChange(
                        task._id,
                        e.target.value as ITask["status"],
                      )
                    }
                    className="border rounded px-2 py-1"
                  >
                    <option>Pending</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </td>
                <td className="px-6 py-3 flex justify-end gap-2">
                  {editTaskId === task._id ? (
                    <button
                      onClick={handleEditSave}
                      className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      onClick={() => handleEditStart(task)}
                      className="text-blue-500 hover:text-blue-700"
                    >
                      <Edit size={18} />
                    </button>
                  )}
                  <button
                    onClick={() => onRemove(task._id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {filteredTasks.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center py-4 text-gray-500">
                  No tasks found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
