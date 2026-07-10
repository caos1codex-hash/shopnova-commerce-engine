"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { GlassSidebar } from "@/components/ui/GlassSidebar";
import { LoadingState } from "@/components/ui/LoadingState";

const devNavItems = [
  { label: "Dashboard", href: "/developer", icon: "📊" },
  { label: "Sistema", href: "/developer/system", icon: "🖥️" },
  { label: "Auditoria", href: "/developer/audit", icon: "🔍" },
  { label: "eBay Playground", href: "/developer/playground", icon: "🔌" },
  { label: "Import Engine", href: "/developer/import", icon: "📦" },
  { label: "Config Avanzada", href: "/developer/config", icon: "⚙️" },
  { label: "Mantenimiento", href: "/developer/maintenance", icon: "🔧" },
];

const devBottomItems = [
  { label: "Admin Panel", href: "/admin", icon: "👥" },
  { label: "Volver a tienda", href: "/", icon: "←" },
];

export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, isLoading, hydrate } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== "DEVELOPER")) {
      router.push("/auth/login");
    }
  }, [isAuthenticated, user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingState message="Verificando acceso..." />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "DEVELOPER") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <GlassSidebar
        items={devNavItems}
        title="Developer Panel"
        subtitle="Control tecnico del sistema"
        accentColor="var(--accent-secondary)"
        bottomItems={devBottomItems}
      />
      <main className="lg:ml-64 p-4 lg:p-6 pt-16 lg:pt-6 min-h-screen">
        <div className="max-w-7xl mx-auto animate-fade-in">{children}</div>
      </main>
    </div>
  );
}
