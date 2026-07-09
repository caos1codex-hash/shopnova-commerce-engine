"use client";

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
            {"Limpiar Logs (>30 dias)"}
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
