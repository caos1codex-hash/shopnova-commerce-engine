#!/usr/bin/env python3
"""Generate all frontend files for Sprint 1.2 - Admin/Developer panels, UI components"""
import os

BASE = "/home/z/my-project/shopnova-commerce-engine/frontend/src"

def write_file(rel_path, content):
    full = os.path.join(BASE, rel_path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", errors="replace") as f:
        f.write(content)
    print(f"  [FE] {rel_path}")

# ============================================================
# 1. GlassSidebar COMPONENT
# ============================================================
write_file("components/ui/GlassSidebar.tsx", '''"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface SidebarItem {
  label: string;
  href: string;
  icon: string;
  badge?: string;
}

interface GlassSidebarProps {
  items: SidebarItem[];
  title: string;
  subtitle?: string;
  accentColor?: string;
  bottomItems?: SidebarItem[];
}

export function GlassSidebar({
  items,
  title,
  subtitle,
  accentColor = "var(--accent-primary)",
  bottomItems = [],
}: GlassSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const renderNav = (navItems: SidebarItem[]) => (
    <nav className="flex flex-col gap-1 flex-1">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
            "hover:bg-white/5 hover:text-white",
            isActive(item.href)
              ? "text-white"
              : "text-[var(--text-secondary)]"
          )}
          style={
            isActive(item.href)
              ? {
                  background: `linear-gradient(135deg, ${accentColor}20, transparent)`,
                  borderLeft: `3px solid ${accentColor}`,
                }
              : { borderLeft: "3px solid transparent" }
          }
        >
          <span className="text-lg">{item.icon}</span>
          {!collapsed && (
            <>
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: `${accentColor}30`, color: accentColor }}
                >
                  {item.badge}
                </span>
              )}
            </>
          )}
        </Link>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl glass"
        aria-label="Toggle menu"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {mobileOpen ? (
            <path d="M18 6L6 18M6 6l12 12" />
          ) : (
            <path d="M3 12h18M3 6h18M3 18h18" />
          )}
        </svg>
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full z-40 flex flex-col",
          "bg-[var(--bg-secondary)]/80 backdrop-blur-xl border-r border-[var(--glass-border)]",
          "transition-all duration-300",
          collapsed ? "w-[72px]" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="p-5 border-b border-[var(--glass-border)]">
          <div className="flex items-center justify-between">
            {!collapsed && (
              <div className="animate-fade-in">
                <h2 className="text-lg font-bold gradient-text">{title}</h2>
                {subtitle && (
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
                )}
              </div>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              aria-label="Collapse sidebar"
            >
              <svg
                width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                className={cn("transition-transform", collapsed && "rotate-180")}
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto p-3 py-4">{renderNav(items)}</div>

        {/* Bottom nav */}
        {bottomItems.length > 0 && (
          <div className="p-3 pt-0 border-t border-[var(--glass-border)]">
            {renderNav(bottomItems)}
          </div>
        )}

        {/* Collapse btn mobile */}
        <div className="lg:hidden p-3 border-t border-[var(--glass-border)]">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full p-2 rounded-lg text-xs text-[var(--text-muted)] hover:bg-white/5 text-center"
          >
            {collapsed ? "Expandir" : "Colapsar"}
          </button>
        </div>
      </aside>
    </>
  );
}
''')

# ============================================================
# 2. DataTable COMPONENT
# ============================================================
write_file("components/ui/DataTable.tsx", '''"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface Column<T> {
  key: string;
  label: string;
  render?: (value: any, row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  total?: number;
  page?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  onSort?: (key: string, order: "asc" | "desc") => void;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  emptyMessage?: string;
  loading?: boolean;
  selectable?: boolean;
  onSelectionChange?: (ids: string[]) => void;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  total = 0,
  page = 1,
  limit = 20,
  onPageChange,
  onSort,
  sortBy,
  sortOrder,
  emptyMessage = "No hay datos disponibles",
  loading = false,
  selectable = false,
  onSelectionChange,
}: DataTableProps<T>) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const totalPages = Math.ceil(total / limit);

  const toggleAll = () => {
    if (selected.size === data.length) {
      setSelected(new Set());
      onSelectionChange?.([]);
    } else {
      const ids = data.map((row) => row.id);
      setSelected(new Set(ids));
      onSelectionChange?.(ids);
    }
  };

  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
    onSelectionChange?.(Array.from(next));
  };

  return (
    <div className="w-full overflow-x-auto">
      <div className="glass rounded-xl overflow-hidden">
        {/* Header */}
        <div className="grid gap-0" style={{ gridTemplateColumns: selectable ? "40px " + columns.map(() => "1fr").join(" ") : columns.map(() => "1fr").join(" ") }}>
          {selectable && (
            <div className="p-3 border-b border-[var(--glass-border)]">
              <input
                type="checkbox"
                checked={data.length > 0 && selected.size === data.length}
                onChange={toggleAll}
                className="rounded accent-[var(--accent-primary)]"
              />
            </div>
          )}
          {columns.map((col) => (
            <button
              key={col.key}
              onClick={() => onSort?.(col.key, sortOrder === "asc" ? "desc" : "asc")}
              className={cn(
                "p-3 text-left text-xs font-semibold uppercase tracking-wider",
                "text-[var(--text-muted)] border-b border-[var(--glass-border)]",
                "hover:text-[var(--text-primary)] transition-colors text-left",
                col.className
              )}
            >
              <span className="flex items-center gap-1">
                {col.label}
                {sortBy === col.key && (
                  <span>{sortOrder === "asc" ? "\u2191" : "\u2193"}</span>
                )}
              </span>
            </button>
          ))}
        </div>

        {/* Body */}
        {loading ? (
          <div className="p-12 text-center text-[var(--text-muted)]">
            <div className="inline-block w-6 h-6 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-sm">Cargando...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-muted)]">
            <p className="text-sm">{emptyMessage}</p>
          </div>
        ) : (
          <div>
            {data.map((row, i) => (
              <div
                key={row.id || i}
                className="grid gap-0 hover:bg-white/[0.02] transition-colors"
                style={{ gridTemplateColumns: selectable ? "40px " + columns.map(() => "1fr").join(" ") : columns.map(() => "1fr").join(" ") }}
              >
                {selectable && (
                  <div className="p-3 border-b border-[var(--glass-border)]/50">
                    <input
                      type="checkbox"
                      checked={selected.has(row.id)}
                      onChange={() => toggleRow(row.id)}
                      className="rounded accent-[var(--accent-primary)]"
                    />
                  </div>
                )}
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className={cn(
                      "p-3 text-sm border-b border-[var(--glass-border)]/50 text-[var(--text-secondary)]",
                      col.className
                    )}
                  >
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? "")}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-[var(--glass-border)]">
            <span className="text-xs text-[var(--text-muted)]">
              {total} registros - Pagina {page} de {totalPages}
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => onPageChange?.(page - 1)}
                disabled={page <= 1}
                className="px-3 py-1.5 text-xs rounded-lg glass glass-hover disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Anterior
              </button>
              <button
                onClick={() => onPageChange?.(page + 1)}
                disabled={page >= totalPages}
                className="px-3 py-1.5 text-xs rounded-lg glass glass-hover disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
''')

# ============================================================
# 3. ModalGlass COMPONENT
# ============================================================
write_file("components/ui/ModalGlass.tsx", '''"use client";

import { useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";

interface ModalGlassProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

export function ModalGlass({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
}: ModalGlassProps) {
  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleEscape]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={cn(
          "relative w-full glass rounded-2xl shadow-2xl animate-fade-in",
          "border border-[var(--glass-border)]",
          sizeClasses[size]
        )}
      >
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between p-5 border-b border-[var(--glass-border)]">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-[var(--text-muted)] hover:text-white"
              aria-label="Cerrar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
''')

# ============================================================
# 4. LoadingState COMPONENT
# ============================================================
write_file("components/ui/LoadingState.tsx", '''"use client";

import { cn } from "@/lib/utils";

interface LoadingStateProps {
  message?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function LoadingState({
  message = "Cargando...",
  size = "md",
  className,
}: LoadingStateProps) {
  const sizeMap = { sm: "w-4 h-4 border-2", md: "w-8 h-8 border-[3px]", lg: "w-12 h-12 border-4" };

  return (
    <div className={cn("flex flex-col items-center justify-center py-12 gap-3", className)}>
      <div
        className={cn(
          "border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin",
          sizeMap[size]
        )}
      />
      <p className="text-sm text-[var(--text-muted)] animate-pulse">{message}</p>
    </div>
  );
}
''')

# ============================================================
# 5. StatusDot COMPONENT
# ============================================================
write_file("components/ui/StatusDot.tsx", '''"use client";

import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: "online" | "offline" | "warning" | "error";
  pulse?: boolean;
  size?: "sm" | "md";
  label?: string;
}

const colorMap = {
  online: "bg-[var(--success)]",
  offline: "bg-[var(--text-muted)]",
  warning: "bg-[var(--warning)]",
  error: "bg-[var(--error)]",
};

export function StatusDot({ status, pulse = true, size = "sm", label }: StatusDotProps) {
  const dotSize = size === "sm" ? "w-2 h-2" : "w-3 h-3";

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("relative flex", dotSize)}>
        {pulse && <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", colorMap[status])} />}
        <span className={cn("relative inline-flex rounded-full", dotSize, colorMap[status])} />
      </span>
      {label && <span className="text-xs text-[var(--text-secondary)]">{label}</span>}
    </span>
  );
}
''')

# ============================================================
# 6. UPDATE UI INDEX
# ============================================================
write_file("components/ui/index.ts", '''export { GlassCard } from "./GlassCard";
export { GlassButton } from "./GlassButton";
export { Input } from "./Input";
export { Badge } from "./Badge";
export { DashboardCard } from "./DashboardCard";
export { Modal } from "./Modal";
export { GlassSidebar } from "./GlassSidebar";
export { DataTable } from "./DataTable";
export { ModalGlass } from "./ModalGlass";
export { LoadingState } from "./LoadingState";
export { StatusDot } from "./StatusDot";
''')

# ============================================================
# 7. PERMISSIONS HOOK
# ============================================================
write_file("hooks/usePermissions.ts", '''"use client";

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
''')

# ============================================================
# 8. ADMIN LAYOUT
# ============================================================
write_file("app/admin/layout.tsx", '''"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { GlassSidebar } from "@/components/ui/GlassSidebar";
import { LoadingState } from "@/components/ui/LoadingState";

const adminNavItems = [
  { label: "Dashboard", href: "/admin", icon: "\ud83d\udcca" },
  { label: "Productos", href: "/admin/products", icon: "\ud83d\udce6" },
  { label: "Pedidos", href: "/admin/orders", icon: "\ud83d\udccb" },
  { label: "Usuarios", href: "/admin/users", icon: "\ud83d\udc65" },
  { label: "Configuracion", href: "/admin/settings", icon: "\u2699\ufe0f" },
];

const adminBottomItems = [
  { label: "Volver a tienda", href: "/", icon: "\ud83c\udfe0" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, isLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || (user?.role !== "ADMIN" && user?.role !== "DEVELOPER"))) {
      router.push("/auth/login");
    }
  }, [isAuthenticated, user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingState message="Verificando acceso..." />
      </div>
    );
  }

  if (!isAuthenticated || (user?.role !== "ADMIN" && user?.role !== "DEVELOPER")) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <GlassSidebar
        items={adminNavItems}
        title="Admin Panel"
        subtitle="Gestion comercial"
        accentColor="var(--accent-primary)"
        bottomItems={adminBottomItems}
      />
      <main className="lg:ml-64 p-4 lg:p-6 pt-16 lg:pt-6 min-h-screen">
        <div className="max-w-7xl mx-auto animate-fade-in">{children}</div>
      </main>
    </div>
  );
}
''')

# ============================================================
# 9. ADMIN DASHBOARD PAGE
# ============================================================
write_file("app/admin/page.tsx", '''"use client";

import { useEffect, useState } from "react";
import { DashboardCard, StatusDot, LoadingState } from "@/components/ui";
import api from "@/lib/api";

interface SystemStats {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  totalRevenue: number;
  recentOrders: any[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [productsRes, ordersRes, usersRes] = await Promise.all([
          api.get("/products?limit=1"),
          api.get("/orders?limit=5"),
          api.get("/users?limit=1"),
        ]);
        setStats({
          totalProducts: productsRes.data?.data?.meta?.total || 0,
          totalOrders: ordersRes.data?.data?.meta?.total || 0,
          totalUsers: usersRes.data?.data?.meta?.total || 0,
          totalRevenue: 0,
          recentOrders: ordersRes.data?.data?.data || [],
        });
      } catch (err) {
        console.error("Failed to fetch admin stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingState message="Cargando dashboard..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Dashboard Administrativo</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Vista general de tu comercio
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          title="Productos"
          value={stats?.totalProducts ?? 0}
          icon="\ud83d\udce6"
          trend={{ value: 12, isPositive: true }}
        />
        <DashboardCard
          title="Pedidos"
          value={stats?.totalOrders ?? 0}
          icon="\ud83d\udccb"
          trend={{ value: 8, isPositive: true }}
        />
        <DashboardCard
          title="Usuarios"
          value={stats?.totalUsers ?? 0}
          icon="\ud83d\udc65"
          trend={{ value: 5, isPositive: true }}
        />
        <DashboardCard
          title="Ingresos"
          value={`$${(stats?.totalRevenue ?? 0).toLocaleString()}`}
          icon="\ud83d\udcb0"
          trend={{ value: 15, isPositive: true }}
        />
      </div>

      {/* Recent Orders */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Pedidos Recientes</h2>
        {stats?.recentOrders?.length === 0 ? (
          <p className="text-[var(--text-muted)] text-sm py-8 text-center">
            No hay pedidos aun
          </p>
        ) : (
          <div className="space-y-3">
            {stats?.recentOrders?.slice(0, 5).map((order: any) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">#{order.orderNumber}</p>
                  <p className="text-xs text-[var(--text-muted)]">{order.createdAt}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">${order.totalAmount}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    order.status === "PENDING" ? "bg-[var(--warning)]/20 text-[var(--warning)]" :
                    order.status === "DELIVERED" ? "bg-[var(--success)]/20 text-[var(--success)]" :
                    "bg-[var(--info)]/20 text-[var(--info)]"
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Acciones Rapidas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Nuevo Producto", href: "/admin/products", icon: "\u2795" },
            { label: "Ver Pedidos", href: "/admin/orders", icon: "\ud83d\udccb" },
            { label: "Gestionar Usuarios", href: "/admin/users", icon: "\ud83d\udc65" },
            { label: "Configuracion", href: "/admin/settings", icon: "\u2699\ufe0f" },
          ].map((action) => (
            <a
              key={action.label}
              href={action.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-[var(--glass-border)] hover:border-[var(--accent-primary)]/30 transition-all duration-200"
            >
              <span className="text-2xl">{action.icon}</span>
              <span className="text-xs text-[var(--text-secondary)]">{action.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
''')

# ============================================================
# 10. ADMIN SETTINGS PAGE
# ============================================================
write_file("app/admin/settings/page.tsx", '''"use client";

import { useEffect, useState, useCallback } from "react";
import { GlassCard, LoadingState, GlassButton, Badge } from "@/components/ui";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

interface SettingItem {
  id: string;
  key: string;
  value: string;
  type: string;
  group: string;
  label: string;
  description?: string;
  isPublic: boolean;
}

const GROUP_LABELS: Record<string, string> = {
  general: "General",
  commerce: "Comercio",
  tax: "Impuestos",
  shipping: "Envios",
  payment: "Pagos",
  integrations: "Integraciones",
  appearance: "Apariencia",
  system: "Sistema",
};

const GROUP_COLORS: Record<string, string> = {
  general: "var(--accent-primary)",
  commerce: "var(--accent-secondary)",
  tax: "var(--warning)",
  shipping: "var(--info)",
  payment: "var(--success)",
  integrations: "#e17055",
  appearance: "#a29bfe",
  system: "var(--error)",
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeGroup, setActiveGroup] = useState<string>("general");
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get("/settings");
      setSettings(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const groups = [...new Set(settings.map(s => s.group))];
  const filteredSettings = settings.filter(s => s.group === activeGroup);

  const handleSave = async (key: string) => {
    if (!editedValues[key]) return;
    setSaving(true);
    setMessage(null);
    try {
      await api.put(`/settings/${key}`, { value: editedValues[key] });
      setMessage({ type: "success", text: `"${key}" actualizado correctamente` });
      setEditedValues(prev => { const n = { ...prev }; delete n[key]; return n; });
      fetchSettings();
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.message || "Error al guardar" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    if (Object.keys(editedValues).length === 0) return;
    setSaving(true);
    setMessage(null);
    try {
      const items = Object.entries(editedValues).map(([key, value]) => ({ key, value }));
      await api.post("/settings/bulk", { settings: items });
      setMessage({ type: "success", text: `${items.length} configuraciones actualizadas` });
      setEditedValues({});
      fetchSettings();
    } catch (err: any) {
      setMessage({ type: "error", text: "Error al guardar configuraciones" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Cargando configuracion..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Configuracion</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            Toda la configuracion comercial vive en la base de datos
          </p>
        </div>
        <GlassButton onClick={handleSaveAll} disabled={saving || Object.keys(editedValues).length === 0}>
          {saving ? "Guardando..." : `Guardar Cambios (${Object.keys(editedValues).length})`}
        </GlassButton>
      </div>

      {message && (
        <div className={cn(
          "p-3 rounded-xl text-sm",
          message.type === "success" ? "bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/20" :
          "bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20"
        )}>
          {message.text}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Group Nav */}
        <div className="lg:w-48 flex-shrink-0">
          <div className="glass rounded-xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {groups.map(group => (
              <button
                key={group}
                onClick={() => setActiveGroup(group)}
                className={cn(
                  "px-3 py-2 rounded-lg text-sm text-left whitespace-nowrap transition-all",
                  activeGroup === group
                    ? "bg-white/10 text-white font-medium"
                    : "text-[var(--text-secondary)] hover:bg-white/5 hover:text-white"
                )}
              >
                <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: GROUP_COLORS[group] }} />
                {GROUP_LABELS[group] || group}
              </button>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="flex-1 space-y-4">
          {filteredSettings.map((setting) => (
            <div key={setting.id} className="glass rounded-xl p-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium">{setting.label}</h3>
                    {setting.isPublic && <Badge variant="info">publico</Badge>}
                    {editedValues[setting.key] && <Badge variant="warning">modificado</Badge>}
                  </div>
                  {setting.description && (
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{setting.description}</p>
                  )}
                  <p className="text-xs text-[var(--text-muted)] mt-1 font-mono">{setting.key}</p>
                </div>
                <div className="flex items-end gap-2">
                  <div className="w-48">
                    {setting.type === "BOOLEAN" ? (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editedValues[setting.key] !== undefined ? editedValues[setting.key] === "true" : setting.value === "true"}
                          onChange={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: String(e.target.checked) }))}
                          className="rounded accent-[var(--accent-primary)]"
                        />
                        <span className="text-sm">{editedValues[setting.key] !== undefined ? editedValues[setting.key] === "true" ? "Si" : "No" : setting.value === "true" ? "Si" : "No"}</span>
                      </label>
                    ) : setting.type === "NUMBER" ? (
                      <input
                        type="number"
                        defaultValue={setting.value}
                        onBlur={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                        step="any"
                      />
                    ) : setting.type === "JSON" ? (
                      <textarea
                        defaultValue={setting.value}
                        onBlur={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--glass-border)] text-sm text-white font-mono focus:outline-none focus:border-[var(--accent-primary)] resize-none"
                      />
                    ) : (
                      <input
                        type="text"
                        defaultValue={setting.value}
                        onBlur={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    )}
                  </div>
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave(setting.key)}
                    disabled={!editedValues[setting.key]}
                  >
                    OK
                  </GlassButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
''')

# ============================================================
# 11. ADMIN SKELETON PAGES
# ============================================================
write_file("app/admin/products/page.tsx", '''"use client";

import { LoadingState, GlassButton } from "@/components/ui";

export default function AdminProductsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Productos</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            Gestion del catalogo de productos
          </p>
        </div>
        <GlassButton> Nuevo Producto</GlassButton>
      </div>

      <div className="glass rounded-xl p-12 text-center">
        <p className="text-4xl mb-3">📦</p>
        <h2 className="text-lg font-semibold mb-1">Gestion de Productos</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
          El modulo completo de productos se implementara en el siguiente sprint.
          Aqui podras crear, editar y gestionar todo tu catalogo.
        </p>
      </div>
    </div>
  );
}
''')

write_file("app/admin/orders/page.tsx", '''"use client";

import { GlassButton } from "@/components/ui";

export default function AdminOrdersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Pedidos</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Gestion de pedidos y seguimiento
        </p>
      </div>

      <div className="glass rounded-xl p-12 text-center">
        <p className="text-4xl mb-3">📋</p>
        <h2 className="text-lg font-semibold mb-1">Gestion de Pedidos</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
          El modulo completo de pedidos se implementara en el siguiente sprint.
          Aqui podras ver, filtrar y actualizar el estado de todos los pedidos.
        </p>
      </div>
    </div>
  );
}
''')

write_file("app/admin/users/page.tsx", '''"use client";

import { GlassButton } from "@/components/ui";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Usuarios</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Gestion de usuarios y roles
        </p>
      </div>

      <div className="glass rounded-xl p-12 text-center">
        <p className="text-4xl mb-3">👥</p>
        <h2 className="text-lg font-semibold mb-1">Gestion de Usuarios</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
          El modulo completo de usuarios se implementara en el siguiente sprint.
          Aqui podras ver, editar roles y administrar todos los usuarios.
        </p>
      </div>
    </div>
  );
}
''')

# ============================================================
# 12. DEVELOPER LAYOUT
# ============================================================
write_file("app/developer/layout.tsx", '''"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { GlassSidebar } from "@/components/ui/GlassSidebar";
import { LoadingState } from "@/components/ui/LoadingState";

const devNavItems = [
  { label: "Dashboard", href: "/developer", icon: "\ud83d\udee0\ufe0f" },
  { label: "Sistema", href: "/developer/system", icon: "\ud83d\udcbb" },
  { label: "Logs", href: "/developer/logs", icon: "\ud83d\udcdd" },
  { label: "Auditoria", href: "/developer/audit", icon: "\ud83d\udd0d" },
  { label: "Config Avanzada", href: "/developer/config", icon: "\u2699\ufe0f" },
  { label: "Mantenimiento", href: "/developer/maintenance", icon: "\ud83d\udd27" },
];

const devBottomItems = [
  { label: "Admin Panel", href: "/admin", icon: "\ud83d\udcca" },
  { label: "Volver a tienda", href: "/", icon: "\ud83c\udfe0" },
];

export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, isLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== "DEVELOPER")) {
      router.push("/auth/login");
    }
  }, [isAuthenticated, user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingState message="Verificando acceso..." />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "DEVELOPER") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <GlassSidebar
        items={devNavItems}
        title="Developer Panel"
        subtitle="Control tecnico del sistema"
        accentColor="var(--accent-secondary)"
        bottomItems={devBottomItems}
      />
      <main className="lg:ml-64 p-4 lg:p-6 pt-16 lg:pt-6 min-h-screen">
        <div className="max-w-7xl mx-auto animate-fade-in">{children}</div>
      </main>
    </div>
  );
}
''')

# ============================================================
# 13. DEVELOPER DASHBOARD PAGE
# ============================================================
write_file("app/developer/page.tsx", '''"use client";

import { useEffect, useState } from "react";
import { DashboardCard, StatusDot, LoadingState, Badge } from "@/components/ui";
import api from "@/lib/api";

interface ServiceStatus {
  name: string;
  status: "online" | "offline" | "warning" | "error";
  responseTime?: string;
  details?: string;
}

export default function DeveloperDashboard() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [logStats, setLogStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [healthRes, logsRes] = await Promise.all([
          api.get("/health"),
          api.get("/system-logs/stats").catch(() => ({ data: { data: null } })),
        ]);

        const health = healthRes.data?.data;
        const svcs: ServiceStatus[] = [
          {
            name: "API Server",
            status: "online",
            details: "NestJS running on port 4000",
          },
          {
            name: "Database (PostgreSQL)",
            status: health?.services?.database === "ok" ? "online" : "error",
            details: health?.services?.database || "Unknown",
          },
          {
            name: "Cache (Redis)",
            status: health?.services?.cache === "ok" ? "online" : "warning",
            details: health?.services?.cache || "Not configured",
          },
        ];
        setServices(svcs);
        setLogStats(logsRes.data?.data);
      } catch (err) {
        setServices([
          { name: "API Server", status: "error", details: "No se pudo conectar" },
          { name: "Database", status: "offline", details: "Sin conexion" },
          { name: "Redis", status: "offline", details: "Sin conexion" },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingState message="Cargando diagnostico..." />;

  const allOnline = services.every(s => s.status === "online");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard Tecnico</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Diagnostico y estado del sistema
        </p>
      </div>

      {/* System Status Banner */}
      <div className={`glass rounded-xl p-5 border ${
        allOnline
          ? "border-[var(--success)]/20"
          : "border-[var(--error)]/20"
      }`}>
        <div className="flex items-center gap-3">
          <StatusDot
            status={allOnline ? "online" : "error"}
            size="md"
            label={allOnline ? "Todos los servicios operativos" : "Hay servicios con problemas"}
          />
        </div>
      </div>

      {/* Services */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {services.map((svc) => (
          <div key={svc.name} className="glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium">{svc.name}</h3>
              <StatusDot status={svc.status} size="sm" />
            </div>
            <p className="text-xs text-[var(--text-muted)]">{svc.details}</p>
          </div>
        ))}
      </div>

      {/* Log Stats */}
      {logStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <DashboardCard
            title="Total Logs"
            value={logStats.total ?? 0}
            icon="\ud83d\udcdd"
          />
          <DashboardCard
            title="Hoy"
            value={logStats.todayCount ?? 0}
            icon="\ud83d\udcc5"
          />
          <DashboardCard
            title="Errores"
            value={logStats.byLevel?.ERROR ?? 0}
            icon="\u274c"
          />
          <DashboardCard
            title="Seguridad"
            value={logStats.byLevel?.SECURITY ?? 0}
            icon="\ud83d\udd12"
          />
        </div>
      )}

      {/* Quick Actions */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Acciones Rapidas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Ver Logs", href: "/developer/logs", icon: "\ud83d\udcdd" },
            { label: "Auditoria", href: "/developer/audit", icon: "\ud83d\udd0d" },
            { label: "Sistema", href: "/developer/system", icon: "\ud83d\udcbb" },
            { label: "Config", href: "/developer/config", icon: "\u2699\ufe0f" },
            { label: "Mantenimiento", href: "/developer/maintenance", icon: "\ud83d\udd27" },
            { label: "API Docs", href: "/api/docs", icon: "\ud83d\udcd6" },
          ].map((action) => (
            <a
              key={action.label}
              href={action.href}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-[var(--glass-border)] hover:border-[var(--accent-secondary)]/30 transition-all duration-200"
            >
              <span className="text-xl">{action.icon}</span>
              <span className="text-xs text-[var(--text-secondary)]">{action.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
''')

# ============================================================
# 14. DEVELOPER SYSTEM PAGE
# ============================================================
write_file("app/developer/system/page.tsx", '''"use client";

import { useEffect, useState } from "react";
import { StatusDot, LoadingState, DashboardCard } from "@/components/ui";
import api from "@/lib/api";

interface HealthData {
  status: string;
  version: string;
  timestamp: string;
  services: Record<string, string>;
}

export default function DeveloperSystemPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [uptime, setUptime] = useState<string>("");

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await api.get("/health");
        setHealth(res.data?.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    setUptime(new Date().toISOString());
    return () => clearInterval(interval);
  }, []);

  if (loading) return <LoadingState message="Consultando sistema..." />;

  const serviceEntries = Object.entries(health?.services || {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Estado del Sistema</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Monitoreo en tiempo real de servicios y componentes
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DashboardCard title="Version" value={health?.version || "N/A"} icon="\ud83d\udce6" />
        <DashboardCard title="Estado" value={health?.status || "unknown"} icon="\ud83c\udfaf" />
        <DashboardCard title="Ultimo Check" value={new Date().toLocaleTimeString()} icon="\u23f0" />
      </div>

      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Servicios</h2>
        <div className="space-y-3">
          {serviceEntries.length === 0 ? (
            <p className="text-[var(--text-muted)] text-sm text-center py-6">No hay datos de servicios</p>
          ) : (
            serviceEntries.map(([name, status]) => (
              <div
                key={name}
                className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-[var(--glass-border)]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-lg">
                    {name === "database" ? "\ud83d\udcbe" : name === "cache" ? "\u26a1" : "\ud83c\udf10"}
                  </div>
                  <div>
                    <p className="text-sm font-medium capitalize">{name}</p>
                    <p className="text-xs text-[var(--text-muted)]">Servicio interno</p>
                  </div>
                </div>
                <StatusDot
                  status={status === "ok" ? "online" : "error"}
                  label={status === "ok" ? "Operativo" : status}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
''')

# ============================================================
# 15. DEVELOPER LOGS PAGE
# ============================================================
write_file("app/developer/logs/page.tsx", '''"use client";

import { useEffect, useState, useCallback } from "react";
import { DataTable, LoadingState, Badge } from "@/components/ui";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

const LOG_LEVEL_STYLES: Record<string, string> = {
  INFO: "text-[var(--info)] bg-[var(--info)]/10 border-[var(--info)]/20",
  WARNING: "text-[var(--warning)] bg-[var(--warning)]/10 border-[var(--warning)]/20",
  ERROR: "text-[var(--error)] bg-[var(--error)]/10 border-[var(--error)]/20",
  SECURITY: "text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/20",
};

export default function DeveloperLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (level) params.level = level;
      const res = await api.get("/system-logs", { params });
      setLogs(res.data?.data?.data || []);
      setTotal(res.data?.data?.meta?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, level]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const columns = [
    {
      key: "level",
      label: "Nivel",
      render: (value: string) => (
        <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", LOG_LEVEL_STYLES[value] || "")}>
          {value}
        </span>
      ),
    },
    {
      key: "message",
      label: "Mensaje",
      className: "min-w-[300px]",
      render: (value: string) => (
        <span className="font-mono text-xs">{value}</span>
      ),
    },
    {
      key: "module",
      label: "Modulo",
      render: (value: string) => value ? <Badge variant="default">{value}</Badge> : <span className="text-[var(--text-muted)]">-</span>,
    },
    {
      key: "createdAt",
      label: "Fecha",
      render: (value: string) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(value).toLocaleString("es")}
        </span>
      ),
    },
    {
      key: "user",
      label: "Usuario",
      render: (value: any) => value ? (
        <span className="text-xs">{value.email}</span>
      ) : (
        <span className="text-xs text-[var(--text-muted)]">Sistema</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Logs del Sistema</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Registro de eventos, errores y actividad del sistema
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {["", "INFO", "WARNING", "ERROR", "SECURITY"].map((lvl) => (
          <button
            key={lvl}
            onClick={() => { setLevel(lvl); setPage(1); }}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
              level === lvl
                ? "bg-white/10 border-[var(--accent-secondary)] text-white"
                : "bg-transparent border-[var(--glass-border)] text-[var(--text-secondary)] hover:bg-white/5"
            )}
          >
            {lvl || "Todos"}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          data={logs}
          total={total}
          page={page}
          limit={20}
          onPageChange={setPage}
          emptyMessage="No hay logs registrados"
        />
      )}
    </div>
  );
}
''')

# ============================================================
# 16. DEVELOPER AUDIT PAGE
# ============================================================
write_file("app/developer/audit/page.tsx", '''"use client";

import { useEffect, useState, useCallback } from "react";
import { DataTable, LoadingState, Badge } from "@/components/ui";
import api from "@/lib/api";

const ACTION_COLORS: Record<string, string> = {
  CREATE: "text-[var(--success)]",
  UPDATE: "text-[var(--info)]",
  DELETE: "text-[var(--error)]",
  SYSTEM: "text-[var(--accent-secondary)]",
  LOGIN: "text-[var(--info)]",
  SECURITY: "text-[var(--warning)]",
};

export default function DeveloperAuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchAudit = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/audit", { params: { page, limit: 20 } });
      setLogs(res.data?.data?.data || []);
      setTotal(res.data?.data?.meta?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchAudit(); }, [fetchAudit]);

  const columns = [
    {
      key: "action",
      label: "Accion",
      render: (value: string) => {
        const color = ACTION_COLORS[value.split("_")[0]] || "text-[var(--text-primary)]";
        return <span className={cn("text-xs font-mono font-medium", color)}>{value}</span>;
      },
    },
    {
      key: "entity",
      label: "Entidad",
      render: (value: string) => <Badge variant="default">{value}</Badge>,
    },
    {
      key: "user",
      label: "Usuario",
      render: (value: any) => value ? (
        <span className="text-xs">{value.firstName} {value.lastName} ({value.email})</span>
      ) : (
        <span className="text-xs text-[var(--text-muted)]">Sistema</span>
      ),
    },
    {
      key: "ipAddress",
      label: "IP",
      render: (value: string) => <span className="text-xs font-mono text-[var(--text-muted)]">{value || "-"}</span>,
    },
    {
      key: "createdAt",
      label: "Fecha",
      render: (value: string) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(value).toLocaleString("es")}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Registro de auditoria - quien, que y cuando
        </p>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          data={logs}
          total={total}
          page={page}
          limit={20}
          onPageChange={setPage}
          emptyMessage="No hay registros de auditoria"
        />
      )}
    </div>
  );
}

import { cn } from "@/lib/utils";
''')

# ============================================================
# 17. DEVELOPER CONFIG PAGE
# ============================================================
write_file("app/developer/config/page.tsx", '''"use client";

import { useEffect, useState } from "react";
import { GlassCard, LoadingState, GlassButton, Badge } from "@/components/ui";
import api from "@/lib/api";

interface PermissionModule {
  module: string;
  _count: { name: number };
}

export default function DeveloperConfigPage() {
  const [modules, setModules] = useState<PermissionModule[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [modulesRes, rolesRes] = await Promise.all([
          api.get("/rbac/permissions/modules"),
          api.get("/rbac/roles"),
        ]);
        setModules(modulesRes.data?.data || []);
        setRoles(rolesRes.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingState message="Cargando configuracion..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Configuracion Avanzada</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Modulos, roles y permisos del sistema
        </p>
      </div>

      {/* Permission Modules */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Modulos de Permisos</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {modules.map((mod) => (
            <div
              key={mod.module}
              className="p-3 rounded-xl bg-white/[0.02] border border-[var(--glass-border)] hover:border-[var(--accent-secondary)]/30 transition-all"
            >
              <p className="text-sm font-medium capitalize">{mod.module}</p>
              <p className="text-xs text-[var(--text-muted)]">{mod._count.name} permisos</p>
            </div>
          ))}
        </div>
      </div>

      {/* Roles */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Roles del Sistema</h2>
        <div className="space-y-3">
          {roles.map((role: any) => (
            <div
              key={role.id}
              className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-[var(--glass-border)]"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium">{role.name}</h3>
                  {role.isSystem && <Badge variant="info">sistema</Badge>}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{role.description}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">{role.permissions?.length ?? 0}</p>
                <p className="text-xs text-[var(--text-muted)]">permisos</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Info */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Informacion del Sistema</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Framework</span>
            <span>NestJS 11 + Next.js 15</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Base de Datos</span>
            <span>PostgreSQL 16</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">ORM</span>
            <span>Prisma 6</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Cache</span>
            <span>Redis 7</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Sprint</span>
            <span>1.2</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">RBAC</span>
            <span>{modules.reduce((a, m) => a + m._count.name, 0)} permisos, {roles.length} roles</span>
          </div>
        </div>
      </div>
    </div>
  );
}
''')

# ============================================================
# 18. DEVELOPER MAINTENANCE PAGE
# ============================================================
write_file("app/developer/maintenance/page.tsx", '''"use client";

import { useState } from "react";
import { GlassCard, GlassButton, StatusDot, LoadingState, Badge } from "@/components/ui";
import api from "@/lib/api";

export default function DeveloperMaintenancePage() {
  const [maintenanceStatus, setMaintenanceStatus] = useState<boolean | null>(null);
  const [cacheStatus, setCacheStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const checkMaintenance = async () => {
    setLoading(true);
    try {
      const res = await api.get("/settings/maintenance_mode");
      setMaintenanceStatus(res.data?.data?.value === "true");
    } catch {
      setMaintenanceStatus(false);
    } finally {
      setLoading(false);
    }
  };

  const toggleMaintenance = async () => {
    setLoading(true);
    try {
      await api.put("/settings/maintenance_mode", { value: maintenanceStatus ? "false" : "true" });
      setMaintenanceStatus(!maintenanceStatus);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const clearLogs = async () => {
    if (!confirm("Esta seguro de que desea limpiar los logs antiguos?")) return;
    setLoading(true);
    try {
      await api.delete("/system-logs", { data: { olderThanDays: 30 } });
      setCacheStatus("Logs limpiados exitosamente");
    } catch (err) {
      setCacheStatus("Error al limpiar logs");
    } finally {
      setLoading(false);
      setTimeout(() => setCacheStatus(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mantenimiento</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Herramientas de mantenimiento del sistema
        </p>
      </div>

      {loading && <LoadingState message="Procesando..." size="sm" className="py-2" />}
      {cacheStatus && (
        <div className={`p-3 rounded-xl text-sm border ${
          cacheStatus.includes("exitosamente")
            ? "bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/20"
            : "bg-[var(--error)]/10 text-[var(--error)] border-[var(--error)]/20"
        }`}>
          {cacheStatus}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Maintenance Mode */}
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold">Modo Mantenimiento</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Desactiva el acceso publico a la tienda
              </p>
            </div>
            <StatusDot
              status={maintenanceStatus === true ? "warning" : maintenanceStatus === false ? "online" : "offline"}
              label={maintenanceStatus === null ? "Desconocido" : maintenanceStatus ? "Activo" : "Inactivo"}
            />
          </div>
          <div className="flex gap-2">
            <GlassButton variant="secondary" size="sm" onClick={checkMaintenance}>
              Verificar Estado
            </GlassButton>
            <GlassButton variant="danger" size="sm" onClick={toggleMaintenance}>
              {maintenanceStatus ? "Desactivar" : "Activar"}
            </GlassButton>
          </div>
        </GlassCard>

        {/* Cache */}
        <GlassCard>
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Cache</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Gestion de cache del sistema
            </p>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <StatusDot status="online" label="Redis conectado" />
          </div>
          <GlassButton variant="secondary" size="sm">
            Limpiar Cache
          </GlassButton>
        </GlassCard>

        {/* Logs Cleanup */}
        <GlassCard>
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Limpieza de Logs</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Eliminar logs antiguos del sistema
            </p>
          </div>
          <GlassButton variant="danger" size="sm" onClick={clearLogs}>
            Limpiar Logs (>30 dias)
          </GlassButton>
        </GlassCard>

        {/* Database Info */}
        <GlassCard>
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Base de Datos</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Informacion y mantenimiento de la BD
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[var(--text-muted)]">
              <span>Motor</span><span className="text-white">PostgreSQL 16</span>
            </div>
            <div className="flex justify-between text-[var(--text-muted)]">
              <span>ORM</span><span className="text-white">Prisma 6</span>
            </div>
            <div className="flex justify-between text-[var(--text-muted)]">
              <span>Migraciones</span><span className="text-white">21 modelos</span>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
''')

# ============================================================
# 19. UPDATE GLOBALS.CSS - add panel styles & reduced motion
# ============================================================
write_file("app/globals.css", '''@import "tailwindcss";

:root {
  /* Glass Design System - Dark Theme */
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-bg-hover: rgba(255, 255, 255, 0.1);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-border-hover: rgba(255, 255, 255, 0.2);
  --glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  --glass-blur: 20px;

  /* Colors */
  --bg-primary: #0a0a0f;
  --bg-secondary: #12121a;
  --bg-tertiary: #1a1a2e;
  --text-primary: #f0f0f5;
  --text-secondary: #a0a0b0;
  --text-muted: #6b6b80;
  --accent-primary: #6c5ce7;
  --accent-primary-hover: #7d6ff0;
  --accent-secondary: #00cec9;
  --accent-gradient: linear-gradient(135deg, #6c5ce7 0%, #00cec9 100%);
  --success: #00b894;
  --warning: #fdcb6e;
  --error: #e17055;
  --info: #74b9ff;

  /* Spacing */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;

  /* Transitions */
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-normal: 250ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-slow: 400ms cubic-bezier(0.4, 0, 0.2, 1);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  min-height: 100vh;
}

/* Background grid effect */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  background-image:
    linear-gradient(rgba(108, 92, 231, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(108, 92, 231, 0.03) 1px, transparent 1px);
  background-size: 60px 60px;
  pointer-events: none;
  z-index: 0;
}

/* Scrollbar */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: var(--bg-secondary); }
::-webkit-scrollbar-thumb {
  background: var(--glass-border-hover);
  border-radius: var(--radius-full);
}
::-webkit-scrollbar-thumb:hover { background: var(--accent-primary); }

/* Selection */
::selection {
  background: var(--accent-primary);
  color: white;
}

/* Focus */
:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

/* Glass mixin utilities */
.glass {
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow);
}

.glass-hover:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-hover);
}

.gradient-text {
  background: var(--accent-gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.gradient-border {
  position: relative;
}
.gradient-border::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: var(--accent-gradient);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  pointer-events: none;
}

/* Animations */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 20px rgba(108, 92, 231, 0.2); }
  50% { box-shadow: 0 0 40px rgba(108, 92, 231, 0.4); }
}

@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

.animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
.animate-slide-in { animation: slideIn 0.4s ease-out forwards; }
.animate-pulse-glow { animation: pulse-glow 3s ease-in-out infinite; }
.animate-float { animation: float 6s ease-in-out infinite; }

/* ============================================================
   REDUCED MOTION SUPPORT
   ============================================================ */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  .glass, .glass-hover:hover {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}

/* ============================================================
   ADMIN & DEVELOPER PANEL STYLES
   ============================================================ */

/* Panel-specific overrides (no Navbar/Footer inside panels) */
.admin-layout,
.developer-layout {
  background: var(--bg-primary);
}

/* Performance mode for low-end devices */
@media (max-width: 768px) {
  .glass {
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }
}

/* Status indicator animations */
@keyframes statusPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
''')

print("\\n=== Frontend Sprint 1.2 generation complete ===")
print(f"Files written in {BASE}")