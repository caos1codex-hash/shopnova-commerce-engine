"use client";

import { useAuthStore } from "@/stores/auth.store";

export function usePermissions() {
  const { user, hasPermission, hasAnyPermission, hasRole } = useAuthStore();

  return {
    permissions: user?.permissions || [],
    role: user?.role || "",
    hasPermission,
    hasAnyPermission,
    hasRole,
    isAdmin: user?.role === "ADMIN",
    isDeveloper: user?.role === "DEVELOPER",
    isClient: user?.role === "CLIENT",
    canAccessAdmin: user?.role === "ADMIN" || user?.role === "DEVELOPER",
  };
}
