"use client";

import { useState } from "react";
import { AuthCard, GlassInput, GoogleLoginButton } from "@/components/auth";
import { GlassButton } from "@/components/ui";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      const data = res.data?.data || res.data;
      setAuth(data.user, data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      // Redirect based on role
      if (data.user.role === "DEVELOPER") router.push("/developer");
      else if (data.user.role === "ADMIN") router.push("/admin");
      else router.push("/");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || "Error al iniciar sesion");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    window.location.href = "/api/auth/google";
  };

  return (
    <AuthCard title="Iniciar Sesion" subtitle="Accede a tu cuenta de ShopNova">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20 text-sm">
            {error}
          </div>
        )}
        <GlassInput
          label="Email"
          type="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <GlassInput
          label="Contrasena"
          type="password"
          placeholder="********"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="text-right">
          <Link href="/auth/forgot-password" className="text-xs text-[var(--accent-secondary)] hover:underline">
            Olvidaste tu contrasena?
          </Link>
        </div>
        <GlassButton type="submit" disabled={loading} className="w-full">
          {loading ? "Ingresando..." : "Ingresar"}
        </GlassButton>
      </form>
      <div className="mt-4">
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
          <span className="text-xs text-[var(--text-muted)]">o</span>
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
        </div>
        <GoogleLoginButton onClick={handleGoogle} />
      </div>
      <p className="text-center text-sm text-[var(--text-muted)] mt-6">
        No tienes cuenta?{" "}
        <Link href="/auth/register" className="text-[var(--accent-secondary)] hover:underline font-medium">
          Registrate
        </Link>
      </p>
    </AuthCard>
  );
}
