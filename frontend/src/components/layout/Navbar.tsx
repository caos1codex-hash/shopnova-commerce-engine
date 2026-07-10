"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { GlassButton } from "@/components/ui/GlassButton";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 glass border-b border-[var(--glass-border)]">
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold gradient-text">
          ShopNova
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-8">
          <Link href="/" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            Inicio
          </Link>
          <Link href="/products" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            Productos
          </Link>
          <Link href="/api/docs" target="_blank" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            API Docs
          </Link>
        </div>

        {/* Desktop auth buttons */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-sm font-bold">
                  {user.firstName?.[0] || "?"}
                </div>
                <span className="text-sm font-medium">{user.firstName}</span>
              </div>
              <GlassButton variant="ghost" size="sm" onClick={handleLogout}>
                Cerrar Sesion
              </GlassButton>
            </div>
          ) : (
            <>
              <Link href="/auth/login">
                <GlassButton variant="ghost" size="sm">
                  Iniciar Sesion
                </GlassButton>
              </Link>
              <Link href="/auth/register">
                <GlassButton variant="primary" size="sm">
                  Registrarse
                </GlassButton>
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-white/5 transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <>
                <path d="M3 12h18M3 6h18M3 18h18" />
              </>
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--glass-border)] px-6 py-4 space-y-3 animate-fade-in">
          <Link href="/" className="block text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]" onClick={() => setMobileOpen(false)}>
            Inicio
          </Link>
          <Link href="/products" className="block text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]" onClick={() => setMobileOpen(false)}>
            Productos
          </Link>
          <Link href="/api/docs" target="_blank" className="block text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            API Docs
          </Link>
          <div className="pt-3 border-t border-[var(--glass-border)] flex flex-col gap-2">
            {isAuthenticated && user ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-sm font-bold">
                    {user.firstName?.[0] || "?"}
                  </div>
                  <span className="text-sm font-medium">{user.firstName}</span>
                </div>
                <GlassButton variant="ghost" size="sm" onClick={() => { handleLogout(); setMobileOpen(false); }}>
                  Cerrar Sesion
                </GlassButton>
              </div>
            ) : (
              <>
                <Link href="/auth/login" onClick={() => setMobileOpen(false)}>
                  <GlassButton variant="ghost" size="sm" className="w-full">
                    Iniciar Sesion
                  </GlassButton>
                </Link>
                <Link href="/auth/register" onClick={() => setMobileOpen(false)}>
                  <GlassButton variant="primary" size="sm" className="w-full">
                    Registrarse
                  </GlassButton>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}