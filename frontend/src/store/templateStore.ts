import { create } from "zustand";
import api from "@/utils/api";
import { ITaskTemplate } from "@/types/task";
import toast from "react-hot-toast";

interface TemplateState {
  templates: ITaskTemplate[];
  isLoading: boolean;

  fetchTemplates: () => Promise<void>;
  createTemplate: (data: Partial<ITaskTemplate>) => Promise<void>;
  createFromTask: (taskId: string, name?: string) => Promise<void>;
  useTemplate: (
    id: string,
    options?: { title?: string; dueDate?: string },
  ) => Promise<void>;
  updateTemplate: (id: string, data: Partial<ITaskTemplate>) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
}

export const useTemplateStore = create<TemplateState>()((set, get) => ({
  templates: [],
  isLoading: false,

  fetchTemplates: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get("/api/templates");
      set({ templates: res.data });
    } catch {
      // silent
    } finally {
      set({ isLoading: false });
    }
  },

  createTemplate: async (data) => {
    try {
      const res = await api.post("/api/templates", data);
      set({ templates: [res.data, ...get().templates] });
      toast.success("Template created!");
    } catch {
      toast.error("Failed to create template");
      throw new Error("Failed");
    }
  },

  createFromTask: async (taskId, name) => {
    try {
      const res = await api.post(`/api/templates/from-task/${taskId}`, {
        name,
      });
      set({ templates: [res.data, ...get().templates] });
      toast.success("Template created from task!");
    } catch {
      toast.error("Failed to create template");
    }
  },

  useTemplate: async (id, options) => {
    try {
      await api.post(`/api/templates/${id}/use`, options || {});
      toast.success("Task created from template!");
    } catch {
      toast.error("Failed to create task from template");
      throw new Error("Failed");
    }
  },

  updateTemplate: async (id, data) => {
    try {
      const res = await api.put(`/api/templates/${id}`, data);
      set({
        templates: get().templates.map((t) => (t._id === id ? res.data : t)),
      });
      toast.success("Template updated");
    } catch {
      toast.error("Failed to update template");
    }
  },

  deleteTemplate: async (id) => {
    try {
      await api.delete(`/api/templates/${id}`);
      set({ templates: get().templates.filter((t) => t._id !== id) });
      toast.success("Template deleted");
    } catch {
      toast.error("Failed to delete template");
    }
  },
}));
