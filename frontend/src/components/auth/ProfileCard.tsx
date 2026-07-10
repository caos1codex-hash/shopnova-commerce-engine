"use client";

import { GlassCard, Badge, LoadingState } from "@/components/ui";

interface ProfileCardUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  status?: string;
  emailVerified?: boolean;
  phone?: string;
  role?: { name?: string } | string;
  createdAt: string;
}

interface ProfileCardProps {
  user: ProfileCardUser | null;
  onEdit?: () => void;
}

const statusLabels: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: "Activo", color: "text-[var(--success)]" },
  INACTIVE: { label: "Inactivo", color: "text-[var(--text-muted)]" },
  BLOCKED: { label: "Bloqueado", color: "text-[var(--error)]" },
  PENDING_VERIFICATION: { label: "Pendiente", color: "text-[var(--warning)]" },
};

export function ProfileCard({ user, onEdit }: ProfileCardProps) {
  if (!user) return <LoadingState size="sm" />;

  const statusInfo = user.status ? (statusLabels[user.status] || statusLabels.ACTIVE) : statusLabels.ACTIVE;

  return (
    <GlassCard>
      <div className="flex items-start gap-5">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-2xl font-bold flex-shrink-0">
          {user.firstName?.[0] || "?"}
          {user.lastName?.[0] || ""}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold">
              {user.firstName} {user.lastName}
            </h2>
            <span className={`text-xs font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
            {user.emailVerified && (
              <Badge variant="success">verificado</Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">{user.email}</p>
          {user.username && (
            <p className="text-xs text-[var(--text-muted)]">@{user.username}</p>
          )}
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-[var(--text-muted)]">
            {user.phone && <span>Tel: {user.phone}</span>}
            <span>Rol: {typeof user.role === "object" ? user.role?.name || "N/A" : user.role || "N/A"}</span>
            <span>Miembro desde: {new Date(user.createdAt).toLocaleDateString("es")}</span>
          </div>
        </div>
        {onEdit && (
          <button
            onClick={onEdit}
            className="px-4 py-2 rounded-xl glass glass-hover text-sm font-medium transition-all"
          >
            Editar
          </button>
        )}
      </div>
    </GlassCard>
  );
}
