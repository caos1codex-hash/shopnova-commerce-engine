import { GlassCard } from "@/components/ui/GlassCard";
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
