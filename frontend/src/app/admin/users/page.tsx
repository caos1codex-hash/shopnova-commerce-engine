"use client";

import { useEffect, useState, useCallback } from "react";
import { DataTable, GlassButton, LoadingState, Badge, ModalGlass } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "text-[var(--success)] bg-[var(--success)]/10 border-[var(--success)]/20",
  INACTIVE: "text-[var(--text-muted)] bg-white/5 border-[var(--glass-border)]",
  BLOCKED: "text-[var(--error)] bg-[var(--error)]/10 border-[var(--error)]/20",
  PENDING_VERIFICATION: "text-[var(--warning)] bg-[var(--warning)]/10 border-[var(--warning)]/20",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await api.get("/users", { params });
      setUsers(res.data?.data?.data || []);
      setTotal(res.data?.data?.meta?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleBlock = async (userId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/users/${userId}/block`, { reason: "Blocked by admin" });
      fetchUsers();
      setShowModal(false);
    } catch (err) { console.error(err); }
    finally { setActionLoading(false); }
  };

  const handleActivate = async (userId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/users/${userId}/activate`);
      fetchUsers();
      setShowModal(false);
    } catch (err) { console.error(err); }
    finally { setActionLoading(false); }
  };

  const columns = [
    {
      key: "email",
      label: "Email",
      render: (value: string, row: any) => (
        <div>
          <p className="text-sm font-medium">{value}</p>
          {row.username && <p className="text-xs text-[var(--text-muted)]">@{row.username}</p>}
        </div>
      ),
    },
    {
      key: "firstName",
      label: "Nombre",
      render: (value: string, row: any) => (
        <span className="text-sm">{value} {row.lastName}</span>
      ),
    },
    {
      key: "role",
      label: "Rol",
      render: (value: any) => (
        <Badge variant={value?.name === "ADMIN" ? "default" : value?.name === "DEVELOPER" ? "info" : "success"}>
          {value?.name || "N/A"}
        </Badge>
      ),
    },
    {
      key: "status",
      label: "Estado",
      render: (value: string) => (
        <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", STATUS_STYLES[value] || "")}>
          {value?.replace("_", " ") || "N/A"}
        </span>
      ),
    },
    {
      key: "lastLoginAt",
      label: "Ultimo Acceso",
      render: (value: string) => (
        <span className="text-xs text-[var(--text-muted)]">
          {value ? new Date(value).toLocaleString("es") : "Nunca"}
        </span>
      ),
    },
    {
      key: "id",
      label: "Acciones",
      render: (value: string, row: any) => (
        <div className="flex gap-1">
          {row.status === "ACTIVE" ? (
            <button onClick={() => { setSelectedUser(row); setShowModal(true); }}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--error)]/10 text-[var(--error)] hover:bg-[var(--error)]/20 transition-colors">
              Bloquear
            </button>
          ) : (
            <button onClick={() => handleActivate(value)}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--success)]/10 text-[var(--success)] hover:bg-[var(--success)]/20 transition-colors">
              Activar
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestion de Usuarios</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            {total} usuarios registrados
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Buscar por email, nombre..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-4 py-2 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)] w-64"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          data={users}
          total={total}
          page={page}
          limit={20}
          onPageChange={setPage}
          emptyMessage="No hay usuarios"
        />
      )}

      <ModalGlass isOpen={showModal} onClose={() => setShowModal(false)} title="Bloquear Usuario" size="sm">
        {selectedUser && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Vas a bloquear al usuario <strong>{selectedUser.email}</strong>. Sus sesiones seran cerradas.
            </p>
            <div className="flex gap-2 justify-end">
              <GlassButton variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancelar</GlassButton>
              <GlassButton variant="danger" size="sm" onClick={() => handleBlock(selectedUser.id)} disabled={actionLoading}>
                {actionLoading ? "Bloqueando..." : "Confirmar Bloqueo"}
              </GlassButton>
            </div>
          </div>
        )}
      </ModalGlass>
    </div>
  );
}
