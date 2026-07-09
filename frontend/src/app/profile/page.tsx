"use client";

import { useEffect, useState } from "react";
import { ProfileCard, SecurityCard } from "@/components/auth";
import { GlassCard, GlassButton, LoadingState } from "@/components/ui";
import { useAuthStore } from "@/stores/auth.store";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchProfile = async () => {
      try {
        const res = await api.get("/auth/me");
        setProfile(res.data?.data || res.data);
        setEditForm({
          firstName: res.data?.data?.firstName || "",
          lastName: res.data?.data?.lastName || "",
          phone: res.data?.data?.phone || "",
        });
        const sessRes = await api.get("/auth/sessions");
        setSessions(sessRes.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [isAuthenticated]);

  const handleSaveProfile = async () => {
    try {
      const res = await api.patch("/auth/profile", editForm);
      setProfile(res.data?.data || res.data);
      setEditing(false);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleRevokeAll = async () => {
    if (!confirm("Cerrar todas las sesiones excepto esta?")) return;
    try {
      await api.post("/auth/sessions/revoke-all");
      setSessions([]);
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading || loading) return <div className="p-8"><LoadingState /></div>;
  if (!isAuthenticated) return null;

  return (
    <div className="max-w-3xl mx-auto p-4 lg:p-6 space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">Mi Perfil</h1>
      <ProfileCard user={profile} onEdit={() => setEditing(!editing)} />
      {editing && (
        <GlassCard>
          <h3 className="text-lg font-semibold mb-4">Editar Perfil</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-1">Nombre</label>
                <input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
              </div>
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-1">Apellido</label>
                <input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
              </div>
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Telefono</label>
              <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
            </div>
            <div className="flex gap-2">
              <GlassButton variant="secondary" onClick={handleSaveProfile}>Guardar</GlassButton>
              <GlassButton variant="ghost" onClick={() => setEditing(false)}>Cancelar</GlassButton>
            </div>
          </div>
        </GlassCard>
      )}
      <SecurityCard />
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Sesiones Activas ({sessions.length})</h3>
          <GlassButton variant="ghost" size="sm" onClick={handleRevokeAll}>Cerrar todas</GlassButton>
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-4">No hay sesiones activas</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-[var(--glass-border)]">
                <div>
                  <p className="text-sm font-medium">{s.device || "Dispositivo desconocido"}</p>
                  <p className="text-xs text-[var(--text-muted)]">{s.ipAddress}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--text-muted)]">
                    {s.lastActivity ? new Date(s.lastActivity).toLocaleString("es") : new Date(s.createdAt).toLocaleString("es")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
