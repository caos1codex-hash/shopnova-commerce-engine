"use client";

import { useEffect, useState } from "react";
import { DashboardCard, LoadingState, DataTable, Badge } from "@/components/ui";
import api from "@/lib/api";

export default function DeveloperUsersPage() {
  const [stats, setStats] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"stats" | "audit">("stats");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, auditRes] = await Promise.all([
          api.get("/users/stats"),
          api.get("/audit", { params: { entity: "User", limit: 50 } }),
        ]);
        setStats(statsRes.data?.data);
        setAuditLogs(auditRes.data?.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingState message="Cargando datos del sistema de usuarios..." />;

  const statusColors: Record<string, string> = {
    ACTIVE: "var(--success)", INACTIVE: "var(--text-muted)",
    BLOCKED: "var(--error)", PENDING_VERIFICATION: "var(--warning)",
  };

  const columns = [
    { key: "action", label: "Accion", render: (v: string) => <span className="text-xs font-mono">{v}</span> },
    { key: "entity", label: "Entidad", render: (v: string) => <Badge variant="default">{v}</Badge> },
    {
      key: "createdAt", label: "Fecha",
      render: (v: string) => <span className="text-xs text-[var(--text-muted)]">{new Date(v).toLocaleString("es")}</span>,
    },
    { key: "ipAddress", label: "IP", render: (v: string) => <span className="text-xs font-mono text-[var(--text-muted)]">{v || "-"}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sistema de Usuarios</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Estado del sistema de autenticacion y usuarios
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1">
        {(["stats", "audit"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
              tab === t
                ? "bg-white/10 border-[var(--accent-secondary)] text-white"
                : "bg-transparent border-[var(--glass-border)] text-[var(--text-secondary)] hover:bg-white/5"
            }`}>
            {t === "stats" ? "Estadisticas" : "Logs de Autenticacion"}
          </button>
        ))}
      </div>

      {tab === "stats" && stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardCard title="Total Usuarios" value={stats.total ?? 0} icon="👥" />
            <DashboardCard title="Nuevos (7 dias)" value={stats.recentRegistrations ?? 0} icon="🆕" />
            <DashboardCard
              title="Activos"
              value={stats.byStatus?.ACTIVE ?? 0}
              icon="✅"
            />
            <DashboardCard
              title="Bloqueados"
              value={stats.byStatus?.BLOCKED ?? 0}
              icon="🚫"
            />
          </div>
          <div className="glass rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">Distribucion por Estado</h2>
            <div className="space-y-3">
              {Object.entries(stats.byStatus || {}).map(([status, count]: [string, any]) => (
                <div key={status} className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ background: statusColors[status] || "var(--text-muted)" }}
                  />
                  <span className="text-sm flex-1 capitalize">{status.replace("_", " ")}</span>
                  <span className="text-sm font-medium">{count}</span>
                  <div className="w-32 h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, (count / (stats.total || 1)) * 100)}%`,
                        background: statusColors[status] || "var(--text-muted)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === "audit" && (
        <DataTable
          columns={columns}
          data={auditLogs}
          total={auditLogs.length}
          page={1}
          limit={50}
          emptyMessage="No hay logs de autenticacion"
        />
      )}
    </div>
  );
}
