"use client";

import { useState } from "react";
import { AuthCard, GlassInput } from "@/components/auth";
import { GlassButton } from "@/components/ui";
import Link from "next/link";
import api from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || "Error al procesar solicitud");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Recuperar Contrasena" subtitle="Te enviaremos un enlace de restablecimiento">
      {sent ? (
        <div className="text-center space-y-4">
          <div className="text-4xl mb-2">✉️</div>
          <p className="text-sm text-[var(--text-secondary)]">
            Si el email existe, enviamos un enlace de recuperacion a <strong>{email}</strong>.
          </p>
          <Link href="/auth/login" className="inline-block text-[var(--accent-secondary)] text-sm hover:underline">
            Volver al login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20 text-sm">
              {error}
            </div>
          )}
          <p className="text-sm text-[var(--text-muted)]">
            Ingresa tu email y te enviaremos instrucciones para restablecer tu contrasena.
          </p>
          <GlassInput
            label="Email"
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <GlassButton type="submit" disabled={loading} className="w-full">
            {loading ? "Enviando..." : "Enviar enlace"}
          </GlassButton>
          <p className="text-center text-sm text-[var(--text-muted)]">
            <Link href="/auth/login" className="text-[var(--accent-secondary)] hover:underline">
              Volver al login
            </Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}
