import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/utils/api";

interface User {
  _id: string;
  name: string;
  email: string;
  token: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updateProfile: (payload: {
    name?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
  logout: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isLoading: true,

      initialize: () => {
        set({ isLoading: false });
      },

      login: async (email: string, password: string) => {
        try {
          const response = await api.post("/api/auth/login", {
            email,
            password,
          });
          set({ user: response.data });
        } catch (error: any) {
          throw new Error(error.response?.data?.message || "Login failed");
        }
      },

      register: async (name: string, email: string, password: string) => {
        try {
          const response = await api.post("/api/auth/register", {
            name,
            email,
            password,
          });
          set({ user: response.data });
        } catch (error: any) {
          throw new Error(
            error.response?.data?.message || "Registration failed",
          );
        }
      },

      updateProfile: async (payload) => {
        try {
          const response = await api.put("/api/auth/profile", payload);
          set({ user: response.data });
        } catch (error: any) {
          throw new Error(
            error.response?.data?.message || "Profile update failed",
          );
        }
      },

      logout: () => {
        set({ user: null });
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
