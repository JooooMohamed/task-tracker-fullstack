import { ITask } from "@/types/task";
import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/router";
import api from "@/utils/api";
import { LogOut, User } from "lucide-react";

export default function Home() {
  const [tasks, setTasks] = useState<ITask[]>([]);
  const [newTask, setNewTask] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingId, setEditingId] = useState("");
  const [editText, setEditText] = useState("");
  const { user, logout, isLoading } = useAuth();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // Fetch tasks
  const fetchTasks = async () => {
    if (!user) return;
    try {
      const response = await api.get("/api/tasks");
      setTasks(response.data);
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);

  // Add Task
  const addTask = async () => {
    if (!newTask.trim()) return;
    try {
      await api.post("/api/tasks", { title: newTask });
      setNewTask("");
      fetchTasks();
    } catch (error) {
      console.error("Failed to add task:", error);
    }
  };

  // Delete Task
  const deleteTask = async (id: string) => {
    try {
      await api.delete(`/api/tasks/${id}`);
      fetchTasks();
    } catch (error) {
      console.error("Failed to delete task:", error);
    }
  };

  // Start Editing
  const startEdit = (task: ITask) => {
    setEditingId(task._id);
    setEditText(task.title);
  };

  // Save Edit
  const saveEdit = async (id: string) => {
    try {
      await api.put(`/api/tasks/${id}`, { title: editText });
      setEditingId("");
      fetchTasks();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-800">
              📋 Task Tracker
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-gray-700">
              <User size={20} />
              <span className="font-medium">{user.name}</span>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">My Tasks</h2>

          {/* Add Task */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="New Task"
              className="flex-1 border rounded p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addTask()}
            />
            <button
              onClick={addTask}
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors"
            >
              Add
            </button>
          </div>

          {/* Filters */}
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              placeholder="Search..."
              className="flex-1 border rounded p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border rounded p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option>All</option>
              <option>pending</option>
              <option>in-progress</option>
              <option>completed</option>
            </select>
          </div>

          {/* Task List */}
          <ul className="space-y-2">
            {tasks
              .filter((task) => {
                const matchesSearch = task.title
                  .toLowerCase()
                  .includes(search.toLowerCase());
                const matchesStatus =
                  statusFilter === "All" || task.status === statusFilter;
                return matchesSearch && matchesStatus;
              })
              .map((task: ITask) => (
                <li
                  key={task._id}
                  className="flex items-center justify-between bg-gray-50 p-3 rounded hover:bg-gray-100 transition-colors"
                >
                  {editingId === task._id ? (
                    <input
                      type="text"
                      className="flex-1 border rounded p-1 mr-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyPress={(e) =>
                        e.key === "Enter" && saveEdit(task._id)
                      }
                    />
                  ) : (
                    <div className="flex-1">
                      <span className="text-gray-800">{task.title}</span>
                      <span
                        className={`ml-3 text-xs px-2 py-1 rounded ${
                          task.status === "completed"
                            ? "bg-green-100 text-green-800"
                            : task.status === "in-progress"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    {editingId === task._id ? (
                      <button
                        onClick={() => saveEdit(task._id)}
                        className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 transition-colors"
                      >
                        Save
                      </button>
                    ) : (
                      <button
                        onClick={() => startEdit(task)}
                        className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600 transition-colors"
                      >
                        Edit
                      </button>
                    )}
                    <button
                      onClick={() => deleteTask(task._id)}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
          </ul>

          {tasks.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No tasks yet. Create your first task!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
