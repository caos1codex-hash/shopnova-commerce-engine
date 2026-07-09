"use client";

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
            icon="??"
          />
          <DashboardCard
            title="Hoy"
            value={logStats.todayCount ?? 0}
            icon="??"
          />
          <DashboardCard
            title="Errores"
            value={logStats.byLevel?.ERROR ?? 0}
            icon="❌"
          />
          <DashboardCard
            title="Seguridad"
            value={logStats.byLevel?.SECURITY ?? 0}
            icon="??"
          />
        </div>
      )}

      {/* Quick Actions */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Acciones Rapidas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Ver Logs", href: "/developer/logs", icon: "??" },
            { label: "Auditoria", href: "/developer/audit", icon: "??" },
            { label: "Sistema", href: "/developer/system", icon: "??" },
            { label: "Config", href: "/developer/config", icon: "⚙️" },
            { label: "Mantenimiento", href: "/developer/maintenance", icon: "??" },
            { label: "API Docs", href: "/api/docs", icon: "??" },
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
