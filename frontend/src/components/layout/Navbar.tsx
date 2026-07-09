"use client";

import Link from "next/link";
import { GlassButton } from "@/components/ui/GlassButton";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 glass border-b border-[var(--glass-border)]">
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold gradient-text">
          ShopNova
        </Link>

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

        <div className="flex items-center gap-3">
          <GlassButton variant="ghost" size="sm">
            Iniciar Sesion
          </GlassButton>
          <GlassButton variant="primary" size="sm">
            Registrarse
          </GlassButton>
        </div>
      </nav>
    </header>
  );
}
