"use client";

import { GlassCard, GlassButton } from "@/components/ui";
import { useState } from "react";
import api from "@/lib/api";

export function SecurityCard() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const current = (form.elements.namedItem("currentPassword") as HTMLInputElement).value;
    const newPass = (form.elements.namedItem("newPassword") as HTMLInputElement).value;
    const confirm = (form.elements.namedItem("confirmPassword") as HTMLInputElement).value;

    if (newPass !== confirm) {
      setMessage({ type: "error", text: "Las contrasenas no coinciden" });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      await api.post("/auth/change-password", { currentPassword: current, newPassword: newPass });
      setMessage({ type: "success", text: "Contrasena cambiada. Inicia sesion de nuevo." });
      form.reset();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setMessage({ type: "error", text: axiosErr.response?.data?.message || "Error al cambiar contrasena" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassCard>
      <h3 className="text-lg font-semibold mb-4">Seguridad</h3>
      {message && (
        <div className={`mb-4 p-3 rounded-xl text-sm ${
          message.type === "success"
            ? "bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/20"
            : "bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20"
        }`}>
          {message.text}
        </div>
      )}
      <form onSubmit={handleChangePassword} className="space-y-4">
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Contrasena actual</label>
          <input name="currentPassword" type="password" required
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
        </div>
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Nueva contrasena</label>
          <input name="newPassword" type="password" required minLength={8}
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
        </div>
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Confirmar nueva contrasena</label>
          <input name="confirmPassword" type="password" required minLength={8}
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
        </div>
        <GlassButton type="submit" variant="secondary" disabled={loading}>
          {loading ? "Cambiando..." : "Cambiar Contrasena"}
        </GlassButton>
      </form>
    </GlassCard>
  );
}
