#!/usr/bin/env python3
"""Generate the complete Next.js Frontend for ShopNova Commerce Engine."""
import os

BASE = "/home/z/my-project/shopnova-commerce-engine/frontend"

def w(path, content):
    full = os.path.join(BASE, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as f:
        f.write(content)
    print(f"  [+] {path}")

# ============================================================
# CONFIG FILES
# ============================================================

w("package.json", '''{
  "name": "@shopnova/frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev --turbopack --port 3000",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "^15.3.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zustand": "^5.0.0",
    "axios": "^1.9.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^3.0.0",
    "framer-motion": "^12.0.0",
    "lucide-react": "^0.474.0",
    "react-hook-form": "^7.55.0",
    "@hookform/resolvers": "^5.0.0",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.7.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/postcss": "^4.0.0",
    "postcss": "^8.5.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "^15.3.0"
  }
}''')

w("tsconfig.json", '''{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}''')

w("next.config.ts", '''import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/:path*`,
      },
    ];
  },
};

export default nextConfig;
''')

w("postcss.config.mjs", '''/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
''')

w(".eslintrc.json", '''{
  "extends": "next/core-web-vitals"
}''')

# ============================================================
# GLOBAL STYLES - Liquid Glass Design System
# ============================================================

w("src/app/globals.css", '''@import "tailwindcss";

:root {
  /* Glass Design System - Dark Theme */
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-bg-hover: rgba(255, 255, 255, 0.1);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-border-hover: rgba(255, 255, 255, 0.2);
  --glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  --glass-blur: 20px;

  /* Colors */
  --bg-primary: #0a0a0f;
  --bg-secondary: #12121a;
  --bg-tertiary: #1a1a2e;
  --text-primary: #f0f0f5;
  --text-secondary: #a0a0b0;
  --text-muted: #6b6b80;
  --accent-primary: #6c5ce7;
  --accent-primary-hover: #7d6ff0;
  --accent-secondary: #00cec9;
  --accent-gradient: linear-gradient(135deg, #6c5ce7 0%, #00cec9 100%);
  --success: #00b894;
  --warning: #fdcb6e;
  --error: #e17055;
  --info: #74b9ff;

  /* Spacing */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;

  /* Transitions */
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-normal: 250ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-slow: 400ms cubic-bezier(0.4, 0, 0.2, 1);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  min-height: 100vh;
}

/* Background grid effect */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  background-image:
    linear-gradient(rgba(108, 92, 231, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(108, 92, 231, 0.03) 1px, transparent 1px);
  background-size: 60px 60px;
  pointer-events: none;
  z-index: 0;
}

/* Scrollbar */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: var(--bg-secondary); }
::-webkit-scrollbar-thumb {
  background: var(--glass-border-hover);
  border-radius: var(--radius-full);
}
::-webkit-scrollbar-thumb:hover { background: var(--accent-primary); }

/* Selection */
::selection {
  background: var(--accent-primary);
  color: white;
}

/* Focus */
:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

/* Glass mixin utilities */
.glass {
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow);
}

.glass-hover:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-hover);
}

.gradient-text {
  background: var(--accent-gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.gradient-border {
  position: relative;
}
.gradient-border::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: var(--accent-gradient);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  pointer-events: none;
}

/* Animations */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 20px rgba(108, 92, 231, 0.2); }
  50% { box-shadow: 0 0 40px rgba(108, 92, 231, 0.4); }
}

@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

.animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
.animate-slide-in { animation: slideIn 0.4s ease-out forwards; }
.animate-pulse-glow { animation: pulse-glow 3s ease-in-out infinite; }
.animate-float { animation: float 6s ease-in-out infinite; }
''')

# ============================================================
# LAYOUT
# ============================================================

w("src/app/layout.tsx", '''import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "ShopNova - Premium Commerce Engine",
  description: "Professional e-commerce platform with futuristic design",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 relative z-10">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
''')

w("src/app/page.tsx", '''import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { Navbar } from "@/components/layout/Navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-32 px-6">
        <div className="absolute inset-0 bg-gradient-to-br from-[#6c5ce7]/10 via-transparent to-[#00cec9]/10" />
        <div className="relative max-w-6xl mx-auto text-center">
          <div className="animate-fade-in">
            <h1 className="text-6xl md:text-8xl font-bold tracking-tight mb-6">
              <span className="gradient-text">ShopNova</span>
            </h1>
            <p className="text-xl md:text-2xl text-[var(--text-secondary)] max-w-2xl mx-auto mb-10">
              Premium Commerce Engine. Built for scale. Designed for the future.
            </p>
            <div className="flex gap-4 justify-center">
              <GlassButton variant="primary" size="lg">
                Comenzar
              </GlassButton>
              <GlassButton variant="outline" size="lg">
                Documentacion
              </GlassButton>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16 gradient-text">
            Plataforma Completa
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <GlassCard className="p-6">
              <div className="w-12 h-12 rounded-xl bg-[#6c5ce7]/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#6c5ce7]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">Rendimiento Extremo</h3>
              <p className="text-[var(--text-secondary)] text-sm">
                Next.js SSR + NestJS + PostgreSQL para maxima velocidad y escalabilidad.
              </p>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="w-12 h-12 rounded-xl bg-[#00cec9]/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#00cec9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">Seguridad Avanzada</h3>
              <p className="text-[var(--text-secondary)] text-sm">
                JWT, bcrypt, rate limiting, RBAC y proteccion en cada capa del sistema.
              </p>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="w-12 h-12 rounded-xl bg-[#fdcb6e]/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#fdcb6e]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">Panel Administrativo</h3>
              <p className="text-[var(--text-secondary)] text-sm">
                95% de la configuracion desde paneles. Sin tocar codigo para operar.
              </p>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="w-12 h-12 rounded-xl bg-[#e17055]/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#e17055]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">Integraciones</h3>
              <p className="text-[var(--text-secondary)] text-sm">
                eBay API, Amazon, AliExpress y proveedores locales preparados.
              </p>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="w-12 h-12 rounded-xl bg-[#00b894]/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#00b894]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">Pagos Online</h3>
              <p className="text-[var(--text-secondary)] text-sm">
                Stripe y multiples metodos de pago integrados de forma segura.
              </p>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="w-12 h-12 rounded-xl bg-[#74b9ff]/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#74b9ff]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">Configuracion en DB</h3>
              <p className="text-[var(--text-secondary)] text-sm">
                Precios, impuestos, monedas y reglas comerciales desde base de datos.
              </p>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* API Status */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <GlassCard className="p-8 text-center">
            <h2 className="text-2xl font-bold mb-4">API Status</h2>
            <p className="text-[var(--text-secondary)] mb-6">
              Conectado al backend NestJS en puerto 4000
            </p>
            <DashboardCard
              title="Servidor API"
              value="Operativo"
              status="healthy"
            />
          </GlassCard>
        </div>
      </section>
    </div>
  );
}
''')

# ============================================================
# UI COMPONENTS - Liquid Glass Design System
# ============================================================

w("src/components/ui/GlassCard.tsx", '''import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
}

export function GlassCard({ children, className, hover = true, glow = false }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass rounded-[var(--radius-lg)] p-6 transition-all duration-[var(--transition-normal)]",
        hover && "glass-hover cursor-pointer",
        glow && "animate-pulse-glow",
        className
      )}
    >
      {children}
    </div>
  );
}
''')

w("src/components/ui/GlassButton.tsx", '''import { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function GlassButton({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className,
  disabled,
  ...props
}: GlassButtonProps) {
  const baseStyles = "inline-flex items-center justify-center font-medium rounded-[var(--radius-md)] transition-all duration-[var(--transition-normal)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] disabled:opacity-50 disabled:pointer-events-none";

  const variants = {
    primary: "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] shadow-lg shadow-[#6c5ce7]/20",
    secondary: "bg-[var(--glass-bg-hover)] text-[var(--text-primary)] hover:bg-[var(--glass-border-hover)] border border-[var(--glass-border)]",
    outline: "border border-[var(--glass-border)] text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] hover:border-[var(--glass-border-hover)]",
    ghost: "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg)]",
    danger: "bg-[var(--error)] text-white hover:opacity-90",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm gap-1.5",
    md: "px-5 py-2.5 text-sm gap-2",
    lg: "px-7 py-3 text-base gap-2.5",
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {children}
    </button>
  );
}
''')

w("src/components/ui/Modal.tsx", '''"use client";

import { ReactNode, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, children, className }: ModalProps) {
  const handleEsc = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleEsc]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cn(
          "glass rounded-[var(--radius-xl)] p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto relative animate-fade-in z-10",
          className
        )}
      >
        {title && (
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-[var(--glass-bg-hover)] transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
''')

w("src/components/ui/DashboardCard.tsx", '''import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  status?: "healthy" | "warning" | "error" | "info";
  icon?: React.ReactNode;
  className?: string;
  trend?: { value: number; isPositive: boolean };
}

export function DashboardCard({
  title, value, subtitle, status, icon, className, trend,
}: DashboardCardProps) {
  const statusColors = {
    healthy: "bg-[var(--success)]",
    warning: "bg-[var(--warning)]",
    error: "bg-[var(--error)]",
    info: "bg-[var(--info)]",
  };

  return (
    <div className={cn("glass rounded-[var(--radius-lg)] p-5", className)}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm text-[var(--text-secondary)]">{title}</span>
        <div className="flex items-center gap-2">
          {status && (
            <span className={cn("w-2.5 h-2.5 rounded-full", statusColors[status])} />
          )}
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="flex items-center gap-2">
        {subtitle && <span className="text-sm text-[var(--text-muted)]">{subtitle}</span>}
        {trend && (
          <span className={cn("text-sm font-medium", trend.isPositive ? "text-[var(--success)]" : "text-[var(--error)]")}>
            {trend.isPositive ? "+" : ""}{trend.value}%
          </span>
        )}
      </div>
    </div>
  );
}
''')

w("src/components/ui/Input.tsx", '''"use client";

import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn(
            "w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-[var(--transition-fast)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)]",
            error && "border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error)]",
            className
          )}
          {...props}
        />
        {error && <p className="text-sm text-[var(--error)]">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
''')

w("src/components/ui/Badge.tsx", '''import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "info";
  className?: string;
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  const variants = {
    default: "bg-[var(--glass-bg-hover)] text-[var(--text-secondary)] border-[var(--glass-border)]",
    success: "bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/20",
    warning: "bg-[var(--warning)]/10 text-[var(--warning)] border-[var(--warning)]/20",
    error: "bg-[var(--error)]/10 text-[var(--error)] border-[var(--error)]/20",
    info: "bg-[var(--info)]/10 text-[var(--info)] border-[var(--info)]/20",
  };

  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-[var(--radius-full)] text-xs font-medium border", variants[variant], className)}>
      {children}
    </span>
  );
}
''')

w("src/components/ui/index.ts", '''export { GlassCard } from "./GlassCard";
export { GlassButton } from "./GlassButton";
export { Modal } from "./Modal";
export { DashboardCard } from "./DashboardCard";
export { Input } from "./Input";
export { Badge } from "./Badge";
''')

# ============================================================
# LAYOUT COMPONENTS
# ============================================================

w("src/components/layout/Navbar.tsx", '''"use client";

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
''')

w("src/components/layout/Footer.tsx", '''export function Footer() {
  return (
    <footer className="border-t border-[var(--glass-border)] py-8 px-6 mt-auto relative z-10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm text-[var(--text-muted)]">
          ShopNova Commerce Engine v1.0.0
        </p>
        <p className="text-sm text-[var(--text-muted)]">
          Built with NestJS, Next.js, PostgreSQL & Docker
        </p>
      </div>
    </footer>
  );
}
''')

# ============================================================
# LIB - Utilities
# ============================================================

w("src/lib/utils.ts", '''import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
''')

w("src/lib/api.ts", '''import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.href = "/";
    }
    return Promise.reject(error.response?.data || error);
  },
);

export default api;
''')

# ============================================================
# STORES - Zustand
# ============================================================

w("src/stores/auth.store.ts", '''import { create } from "zustand";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("accessToken") : null,
  isAuthenticated: false,
  isLoading: true,
  setAuth: (user, token) => {
    localStorage.setItem("accessToken", token);
    set({ user, token, isAuthenticated: true, isLoading: false });
  },
  logout: () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },
  setLoading: (loading) => set({ isLoading: loading }),
}));
''')

w("src/stores/cart.store.ts", '''import { create } from "zustand";

interface CartItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  productImage?: string;
}

interface CartState {
  items: CartItem[];
  total: number;
  count: number;
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  total: 0,
  count: 0,
  addItem: (item) =>
    set((state) => {
      const existing = state.items.find(
        (i) => i.productId === item.productId
      );
      if (existing) {
        const items = state.items.map((i) =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        );
        return { items, count: items.length, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
      }
      const items = [...state.items, { ...item, id: crypto.randomUUID() }];
      return { items, count: items.length, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
    }),
  removeItem: (id) =>
    set((state) => {
      const items = state.items.filter((i) => i.id !== id);
      return { items, count: items.length, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
    }),
  updateQuantity: (id, quantity) =>
    set((state) => {
      const items = state.items.map((i) => (i.id === id ? { ...i, quantity } : i));
      return { items, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
    }),
  clearCart: () => set({ items: [], total: 0, count: 0 }),
}));
''')

# ============================================================
# HOOKS
# ============================================================

w("src/hooks/useApi.ts", '''"use client";

import { useState, useCallback } from "react";
import api from "@/lib/api";

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: any;
}

export function useApi<T = any>() {
  const [state, setState] = useState<UseApiState<T>>({
    data: null, loading: false, error: null,
  });

  const get = useCallback(async (url: string, params?: any) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api.get(url, { params });
      setState({ data, loading: false, error: null });
      return data;
    } catch (error: any) {
      setState({ data: null, loading: false, error });
      throw error;
    }
  }, []);

  const post = useCallback(async (url: string, body?: any) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api.post(url, body);
      setState({ data, loading: false, error: null });
      return data;
    } catch (error: any) {
      setState({ data: null, loading: false, error });
      throw error;
    }
  }, []);

  const put = useCallback(async (url: string, body?: any) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api.put(url, body);
      setState({ data, loading: false, error: null });
      return data;
    } catch (error: any) {
      setState({ data: null, loading: false, error });
      throw error;
    }
  }, []);

  return { ...state, get, post, put };
}
''')

w("src/hooks/useDebounce.ts", '''"use client";
import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}
''')

# ============================================================
# PLACEHOLDER PAGES
# ============================================================

w("src/app/products/page.tsx", '''export default function ProductsPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-8 gradient-text">Productos</h1>
      <div className="glass rounded-[var(--radius-lg)] p-10 text-center text-[var(--text-secondary)]">
        <p>La API de productos esta disponible en /api/products</p>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Los productos se cargan dinamicamente desde el backend NestJS
        </p>
      </div>
    </div>
  );
}
''')

w("src/app/auth/login/page.tsx", '''export default function LoginPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="glass rounded-[var(--radius-xl)] p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 gradient-text">Iniciar Sesion</h1>
        <form className="space-y-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Email</label>
            <input type="email" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" placeholder="tu@email.com" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Contrasena</label>
            <input type="password" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" placeholder="********" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-white font-medium hover:bg-[var(--accent-primary-hover)] transition-colors">
            Ingresar
          </button>
        </form>
      </div>
    </div>
  );
}
''')

w("src/app/auth/register/page.tsx", '''export default function RegisterPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="glass rounded-[var(--radius-xl)] p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 gradient-text">Crear Cuenta</h1>
        <form className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Nombre</label>
              <input type="text" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Apellido</label>
              <input type="text" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Email</label>
            <input type="email" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Contrasena</label>
            <input type="password" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-white font-medium hover:bg-[var(--accent-primary-hover)] transition-colors">
            Registrarse
          </button>
        </form>
      </div>
    </div>
  );
}
''')

print("\\n=== Frontend Next.js generation complete ===")
print(f"Files written to {BASE}/")