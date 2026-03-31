import { create } from "zustand";
import api from "@/utils/api";
import { INotification } from "@/types/task";

interface NotificationState {
  notifications: INotification[];
  unreadCount: number;
  isLoading: boolean;

  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  checkDeadlines: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    try {
      const res = await api.get("/api/notifications?limit=20");
      set({ notifications: res.data });
    } catch {
      // silent
    }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await api.get("/api/notifications/unread-count");
      set({ unreadCount: res.data.count });
    } catch {
      // silent
    }
  },

  checkDeadlines: async () => {
    try {
      await api.post("/api/notifications/check-deadlines");
    } catch {
      // silent
    }
  },

  markAsRead: async (id) => {
    // Optimistic update
    set({
      notifications: get().notifications.map((n) =>
        n._id === id ? { ...n, read: true } : n,
      ),
      unreadCount: Math.max(0, get().unreadCount - 1),
    });
    try {
      await api.put(`/api/notifications/${id}/read`);
    } catch {
      get().refresh();
    }
  },

  markAllAsRead: async () => {
    // Optimistic
    set({
      notifications: get().notifications.map((n) => ({
        ...n,
        read: true,
      })),
      unreadCount: 0,
    });
    try {
      await api.put("/api/notifications/read-all");
    } catch {
      get().refresh();
    }
  },

  deleteNotification: async (id) => {
    const n = get().notifications.find((x) => x._id === id);
    // Optimistic
    set({
      notifications: get().notifications.filter((x) => x._id !== id),
      unreadCount:
        n && !n.read ? Math.max(0, get().unreadCount - 1) : get().unreadCount,
    });
    try {
      await api.delete(`/api/notifications/${id}`);
    } catch {
      get().refresh();
    }
  },

  refresh: async () => {
    await Promise.all([get().fetchNotifications(), get().fetchUnreadCount()]);
  },
}));
