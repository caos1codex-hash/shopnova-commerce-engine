"use client";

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
          icon="??"
          trend={{ value: 12, isPositive: true }}
        />
        <DashboardCard
          title="Pedidos"
          value={stats?.totalOrders ?? 0}
          icon="??"
          trend={{ value: 8, isPositive: true }}
        />
        <DashboardCard
          title="Usuarios"
          value={stats?.totalUsers ?? 0}
          icon="??"
          trend={{ value: 5, isPositive: true }}
        />
        <DashboardCard
          title="Ingresos"
          value={`$${(stats?.totalRevenue ?? 0).toLocaleString()}`}
          icon="??"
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
            { label: "Nuevo Producto", href: "/admin/products", icon: "➕" },
            { label: "Ver Pedidos", href: "/admin/orders", icon: "??" },
            { label: "Gestionar Usuarios", href: "/admin/users", icon: "??" },
            { label: "Configuracion", href: "/admin/settings", icon: "⚙️" },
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
