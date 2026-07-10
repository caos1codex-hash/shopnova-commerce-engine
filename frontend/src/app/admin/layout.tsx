"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { GlassSidebar } from "@/components/ui/GlassSidebar";
import { LoadingState } from "@/components/ui/LoadingState";

const adminNavItems = [
  { label: "Dashboard", href: "/admin", icon: "📊" },
  { label: "Productos", href: "/admin/products", icon: "📦" },
  { label: "Importar", href: "/admin/import", icon: "📥" },
  { label: "Pedidos", href: "/admin/orders", icon: "🛒" },
  { label: "Usuarios", href: "/admin/users", icon: "👥" },
  { label: "Configuracion", href: "/admin/settings", icon: "⚙️" },
];

const adminBottomItems = [
  { label: "Volver a tienda", href: "/", icon: "←" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, isLoading, hydrate } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || (user?.role !== "ADMIN" && user?.role !== "DEVELOPER"))) {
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

  if (!isAuthenticated || (user?.role !== "ADMIN" && user?.role !== "DEVELOPER")) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <GlassSidebar
        items={adminNavItems}
        title="Admin Panel"
        subtitle="Gestion comercial"
        accentColor="var(--accent-primary)"
        bottomItems={adminBottomItems}
      />
      <main className="lg:ml-64 p-4 lg:p-6 pt-16 lg:pt-6 min-h-screen">
        <div className="max-w-7xl mx-auto animate-fade-in">{children}</div>
      </main>
    </div>
  );
}
