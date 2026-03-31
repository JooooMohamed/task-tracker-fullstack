import { create } from "zustand";
import api from "@/utils/api";
import { ILabel } from "@/types/task";
import toast from "react-hot-toast";

interface LabelState {
  labels: ILabel[];
  isLoading: boolean;

  fetchLabels: () => Promise<void>;
  createLabel: (name: string, color: string) => Promise<void>;
  updateLabel: (
    id: string,
    data: { name?: string; color?: string },
  ) => Promise<void>;
  deleteLabel: (id: string) => Promise<void>;
}

export const useLabelStore = create<LabelState>()((set, get) => ({
  labels: [],
  isLoading: false,

  fetchLabels: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get("/api/labels");
      set({ labels: res.data });
    } catch {
      // silent
    } finally {
      set({ isLoading: false });
    }
  },

  createLabel: async (name, color) => {
    try {
      const res = await api.post("/api/labels", { name, color });
      set({ labels: [...get().labels, res.data] });
      toast.success("Label created");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create label");
      throw error;
    }
  },

  updateLabel: async (id, data) => {
    try {
      const res = await api.put(`/api/labels/${id}`, data);
      set({
        labels: get().labels.map((l) => (l._id === id ? res.data : l)),
      });
      toast.success("Label updated");
    } catch {
      toast.error("Failed to update label");
    }
  },

  deleteLabel: async (id) => {
    try {
      await api.delete(`/api/labels/${id}`);
      set({ labels: get().labels.filter((l) => l._id !== id) });
      toast.success("Label deleted");
    } catch {
      toast.error("Failed to delete label");
    }
  },
}));
