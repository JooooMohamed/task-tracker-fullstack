import { create } from "zustand";
import api from "@/utils/api";
import { ITask } from "@/types/task";
import toast from "react-hot-toast";

interface TaskState {
  tasks: ITask[];
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  totalTasks: number;
  tasksPerPage: number;

  // Actions
  fetchTasks: (page?: number) => Promise<void>;
  addTask: (data: Partial<ITask>) => Promise<void>;
  updateTask: (id: string, data: Partial<ITask>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  updateTaskStatus: (
    id: string,
    status: "pending" | "in-progress" | "completed",
  ) => Promise<void>;
  reorderTasks: (orderedIds: string[]) => Promise<void>;

  // Subtasks
  addSubtask: (taskId: string, title: string) => Promise<void>;
  updateSubtask: (
    taskId: string,
    subtaskId: string,
    data: { title?: string; completed?: boolean },
  ) => Promise<void>;
  deleteSubtask: (taskId: string, subtaskId: string) => Promise<void>;

  // Dependencies
  getDependencies: (
    taskId: string,
  ) => Promise<{ dependencies: any[]; dependents: any[] }>;
  addDependency: (taskId: string, dependencyId: string) => Promise<void>;
  removeDependency: (taskId: string, depId: string) => Promise<void>;

  // Attachments
  uploadAttachment: (taskId: string, file: File) => Promise<void>;
  deleteAttachment: (taskId: string, attachmentId: string) => Promise<void>;

  // Local state helpers
  setTasks: (tasks: ITask[]) => void;
}

export const useTaskStore = create<TaskState>()((set, get) => ({
  tasks: [],
  isLoading: false,
  currentPage: 1,
  totalPages: 1,
  totalTasks: 0,
  tasksPerPage: 20,

  fetchTasks: async (page?: number) => {
    const p = page ?? get().currentPage;
    set({ isLoading: true });
    try {
      const res = await api.get("/api/tasks", {
        params: { page: p, limit: get().tasksPerPage },
      });
      const { tasks, page: rp, totalPages, total } = res.data;
      set({
        tasks,
        currentPage: rp,
        totalPages,
        totalTasks: total,
      });
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      set({ isLoading: false });
    }
  },

  addTask: async (data) => {
    try {
      await api.post("/api/tasks", data);
      toast.success("Task created successfully!");
      get().fetchTasks();
    } catch {
      toast.error("Failed to create task");
    }
  },

  updateTask: async (id, data) => {
    try {
      await api.put(`/api/tasks/${id}`, data);
      toast.success("Task updated!");
      get().fetchTasks();
    } catch (error: any) {
      if (error.response?.data?.blockers) {
        const names = error.response.data.blockers
          .map((b: any) => b.title)
          .join(", ");
        toast.error(`Blocked by: ${names}`, { duration: 5000 });
      } else {
        toast.error(error.response?.data?.message || "Failed to update task");
      }
      throw error;
    }
  },

  deleteTask: async (id) => {
    try {
      await api.delete(`/api/tasks/${id}`);
      toast.success("Task deleted!");
      get().fetchTasks();
    } catch {
      toast.error("Failed to delete task");
    }
  },

  updateTaskStatus: async (id, status) => {
    try {
      await api.put(`/api/tasks/${id}`, { status });
      toast.success("Status updated!");
      get().fetchTasks();
    } catch (error: any) {
      if (error.response?.data?.blockers) {
        const names = error.response.data.blockers
          .map((b: any) => b.title)
          .join(", ");
        toast.error(`Blocked by: ${names}`, { duration: 5000 });
      } else {
        toast.error("Failed to update status");
      }
    }
  },

  reorderTasks: async (orderedIds) => {
    // Optimistic: reorder locally
    const reordered = orderedIds
      .map((id) => get().tasks.find((t) => t._id === id))
      .filter(Boolean) as ITask[];
    set({ tasks: reordered });
    try {
      await api.put("/api/tasks/reorder", { orderedIds });
    } catch {
      toast.error("Failed to save task order");
      get().fetchTasks();
    }
  },

  // Subtasks
  addSubtask: async (taskId, title) => {
    try {
      await api.post(`/api/tasks/${taskId}/subtasks`, { title });
      get().fetchTasks();
    } catch {
      toast.error("Failed to add subtask");
    }
  },

  updateSubtask: async (taskId, subtaskId, data) => {
    try {
      await api.put(`/api/tasks/${taskId}/subtasks/${subtaskId}`, data);
      get().fetchTasks();
    } catch {
      toast.error("Failed to update subtask");
    }
  },

  deleteSubtask: async (taskId, subtaskId) => {
    try {
      await api.delete(`/api/tasks/${taskId}/subtasks/${subtaskId}`);
      get().fetchTasks();
    } catch {
      toast.error("Failed to delete subtask");
    }
  },

  // Dependencies
  getDependencies: async (taskId) => {
    try {
      const res = await api.get(`/api/tasks/${taskId}/dependencies`);
      return {
        dependencies: res.data.dependencies || [],
        dependents: res.data.dependents || [],
      };
    } catch {
      return { dependencies: [], dependents: [] };
    }
  },

  addDependency: async (taskId, dependencyId) => {
    try {
      await api.post(`/api/tasks/${taskId}/dependencies`, { dependencyId });
      toast.success("Dependency added");
      get().fetchTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add dependency");
      throw error;
    }
  },

  removeDependency: async (taskId, depId) => {
    try {
      await api.delete(`/api/tasks/${taskId}/dependencies/${depId}`);
      toast.success("Dependency removed");
      get().fetchTasks();
    } catch {
      toast.error("Failed to remove dependency");
    }
  },

  // Attachments
  uploadAttachment: async (taskId, file) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be under 10MB");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      await api.post(`/api/tasks/${taskId}/attachments`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("File uploaded!");
      get().fetchTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Upload failed");
    }
  },

  deleteAttachment: async (taskId, attachmentId) => {
    try {
      await api.delete(`/api/tasks/${taskId}/attachments/${attachmentId}`);
      toast.success("Attachment removed");
      get().fetchTasks();
    } catch {
      toast.error("Failed to remove attachment");
    }
  },

  setTasks: (tasks) => set({ tasks }),
}));
