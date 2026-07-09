"use client";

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
