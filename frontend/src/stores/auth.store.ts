import { create } from "zustand";

type UserRole = "ADMIN" | "DEVELOPER" | "CLIENT";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  roleId: string;
  permissions: string[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hydrated: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  hydrate: () => void;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasRole: (role: UserRole) => boolean;
}

export type { User, UserRole };

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  hydrated: false,
  setAuth: (user, token) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("accessToken", token);
    }
    set({ user, token, isAuthenticated: true, isLoading: false, hydrated: true });
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
    }
    set({ user: null, token: null, isAuthenticated: false, isLoading: false, hydrated: true });
  },
  setLoading: (loading) => set({ isLoading: loading }),
  hydrate: () => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("accessToken");
    // Always set isLoading to false so layouts can evaluate auth guard
    // Token is stored for reference but isAuthenticated requires a user object
    set({ token: token, hydrated: true, isLoading: false });
  },
  hasPermission: (permission: string) => {
    const { user } = get();
    return user?.permissions?.includes(permission) ?? false;
  },
  hasAnyPermission: (permissions: string[]) => {
    const { user } = get();
    if (!user) return false;
    return permissions.some((p) => user.permissions?.includes(p));
  },
  hasRole: (role: UserRole) => {
    const { user } = get();
    return user?.role === role;
  },
}));