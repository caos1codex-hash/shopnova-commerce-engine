"use client";

import { useState } from "react";
import { AuthCard, GlassInput, GoogleLoginButton } from "@/components/auth";
import { GlassButton } from "@/components/ui";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";

export default function RegisterPage() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/register", form);
      const data = res.data?.data || res.data;
      setAuth(data.user, data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      router.push("/");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error al registrarse";
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Crear Cuenta" subtitle="Unete a ShopNova">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20 text-sm">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <GlassInput label="Nombre" value={form.firstName} onChange={update("firstName")} placeholder="Juan" required />
          <GlassInput label="Apellido" value={form.lastName} onChange={update("lastName")} placeholder="Perez" required />
        </div>
        <GlassInput label="Email" type="email" value={form.email} onChange={update("email")} placeholder="tu@email.com" required />
        <GlassInput label="Contrasena" type="password" value={form.password} onChange={update("password")} placeholder="Min. 8 caracteres" required minLength={8} />
        <GlassInput label="Telefono (opcional)" type="tel" value={form.phone} onChange={update("phone")} placeholder="+595991234567" />
        <GlassButton type="submit" disabled={loading} className="w-full">
          {loading ? "Creando cuenta..." : "Registrarse"}
        </GlassButton>
      </form>
      <div className="mt-4">
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
          <span className="text-xs text-[var(--text-muted)]">o</span>
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
        </div>
        <GoogleLoginButton onClick={() => { window.location.href = '/api/auth/google'; }} />
      </div>
      <p className="text-center text-sm text-[var(--text-muted)] mt-6">
        Ya tienes cuenta?{" "}
        <Link href="/auth/login" className="text-[var(--accent-secondary)] hover:underline font-medium">
          Inicia sesion
        </Link>
      </p>
    </AuthCard>
  );
}
