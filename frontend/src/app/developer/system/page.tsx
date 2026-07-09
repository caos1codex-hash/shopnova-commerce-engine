"use client";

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
        <DashboardCard title="Version" value={health?.version || "N/A"} icon="??" />
        <DashboardCard title="Estado" value={health?.status || "unknown"} icon="??" />
        <DashboardCard title="Ultimo Check" value={new Date().toLocaleTimeString()} icon="⏰" />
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
                    {name === "database" ? "??" : name === "cache" ? "⚡" : "??"}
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
