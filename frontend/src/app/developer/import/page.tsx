"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { DataTable } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { LoadingState } from "@/components/ui/LoadingState";
import { StatusDot } from "@/components/ui/StatusDot";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Integration {
  id: string;
  name: string;
  provider: string;
  status: string;
}

interface PipelineStep {
  id: number;
  name: string;
  nameEs: string;
  description: string;
  icon: string;
  color: string;
  borderColor: string;
  bgColor: string;
}

interface DryRunResult {
  total: number;
  create: number;
  update: number;
  skip: number;
  fail: number;
  products: Array<{
    externalId: string;
    title: string;
    action: "create" | "update" | "skip" | "fail";
    reason: string;
  }>;
}

interface QueueStatus {
  pendingCount: number;
  processingCount: number;
  activeCount: number;
  itemsByStatus: Record<string, number>;
}

interface CategoryMapping {
  id: string;
  provider: string;
  externalId: string;
  externalName: string;
  shopnovaCategory?: string;
  categoryId?: string;
  mappingType: string;
  priority: number;
  active: boolean;
  createdAt?: string;
}

interface ImportStats {
  jobsByStatus: Record<string, number>;
  recentJobs: Array<{
    id: string;
    status: string;
    integrationId: string;
    totalProducts: number;
    processedProducts: number;
    startedAt: string;
    completedAt?: string;
    durationMs?: number;
  }>;
  totalJobs?: number;
  avgDurationMs?: number;
}

interface MappingForm {
  provider: string;
  externalId: string;
  externalName: string;
  categoryId: string;
  mappingType: string;
  priority: number;
}

// ─── Pipeline Steps ──────────────────────────────────────────────────────────

const PIPELINE_STEPS: PipelineStep[] = [
  { id: 1, name: "Mapper", nameEs: "Mapeador", description: "Extrae y transforma datos crudos del proveedor al formato interno", icon: "🗺️", color: "text-violet-400", borderColor: "border-violet-500/30", bgColor: "bg-violet-500/10" },
  { id: 2, name: "Validator", nameEs: "Validador", description: "Verifica integridad, campos obligatorios y formatos de datos", icon: "✅", color: "text-emerald-400", borderColor: "border-emerald-500/30", bgColor: "bg-emerald-500/10" },
  { id: 3, name: "Normalizer", nameEs: "Normalizador", description: "Estandariza unidades, medidas y formatos de texto", icon: "📐", color: "text-blue-400", borderColor: "border-blue-500/30", bgColor: "bg-blue-500/10" },
  { id: 4, name: "Category Mapper", nameEs: "Mapeador de Categorías", description: "Asigna categorías del proveedor a la estructura de ShopNova", icon: "📁", color: "text-amber-400", borderColor: "border-amber-500/30", bgColor: "bg-amber-500/10" },
  { id: 5, name: "Currency Mapper", nameEs: "Convertidor de Divisas", description: "Convierte precios a la moneda base de la tienda", icon: "💱", color: "text-cyan-400", borderColor: "border-cyan-500/30", bgColor: "bg-cyan-500/10" },
  { id: 6, name: "Pricing Engine", nameEs: "Motor de Precios", description: "Aplica márgenes, descuentos y reglas de pricing", icon: "💰", color: "text-yellow-400", borderColor: "border-yellow-500/30", bgColor: "bg-yellow-500/10" },
  { id: 7, name: "Image Processor", nameEs: "Procesador de Imágenes", description: "Descarga, optimiza y almacena imágenes de productos", icon: "🖼️", color: "text-pink-400", borderColor: "border-pink-500/30", bgColor: "bg-pink-500/10" },
  { id: 8, name: "Duplicate Detector", nameEs: "Detector de Duplicados", description: "Identifica productos duplicados por SKU, EAN o similitud", icon: "🔍", color: "text-orange-400", borderColor: "border-orange-500/30", bgColor: "bg-orange-500/10" },
  { id: 9, name: "Stock Processor", nameEs: "Procesador de Stock", description: "Actualiza niveles de inventario y sincroniza disponibilidad", icon: "📦", color: "text-teal-400", borderColor: "border-teal-500/30", bgColor: "bg-teal-500/10" },
  { id: 10, name: "SEO Generator", nameEs: "Generador SEO", description: "Genera slugs, meta descripciones y datos SEO", icon: "🚀", color: "text-rose-400", borderColor: "border-rose-500/30", bgColor: "bg-rose-500/10" },
  { id: 11, name: "Database Writer", nameEs: "Escritor de Base de Datos", description: "Persiste los productos finales en la base de datos", icon: "💾", color: "text-indigo-400", borderColor: "border-indigo-500/30", bgColor: "bg-indigo-500/10" },
];

// ─── Tab Config ──────────────────────────────────────────────────────────────

type TabId = "pipeline" | "simulator" | "queue" | "mappings" | "performance";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "pipeline", label: "Pipeline", icon: "🔄" },
  { id: "simulator", label: "Simulador", icon: "🧪" },
  { id: "queue", label: "Cola", icon: "📋" },
  { id: "mappings", label: "Mapeos", icon: "🔗" },
  { id: "performance", label: "Rendimiento", icon: "📊" },
];

// ─── Action Badge Helper ─────────────────────────────────────────────────────

function ActionBadge({ action }: { action: string }) {
  const variant = action === "create" ? "success" : action === "update" ? "info" : action === "skip" ? "warning" : "error";
  const labels: Record<string, string> = { create: "Crear", update: "Actualizar", skip: "Omitir", fail: "Fallar" };
  return <Badge variant={variant}>{labels[action] ?? action}</Badge>;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DeveloperImportPage() {
  const [activeTab, setActiveTab] = useState<TabId>("pipeline");

  // Queue
  const [queueData, setQueueData] = useState<QueueStatus | null>(null);
  const [queueLoading, setQueueLoading] = useState(true);

  // Mappings
  const [mappings, setMappings] = useState<CategoryMapping[]>([]);
  const [mappingsLoading, setMappingsLoading] = useState(true);
  const [mappingsPage, setMappingsPage] = useState(1);
  const [mappingsTotal, setMappingsTotal] = useState(0);

  // Stats / Performance
  const [stats, setStats] = useState<ImportStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Simulator
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [selectedIntegration, setSelectedIntegration] = useState("");
  const [simConfig, setSimConfig] = useState({ margin: 30, duplicateDetection: true, currency: "USD" });
  const [simLimit, setSimLimit] = useState(50);
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<DryRunResult | null>(null);
  const [simError, setSimError] = useState("");

  // Mapping modal
  const [mappingModalOpen, setMappingModalOpen] = useState(false);
  const [editingMapping, setEditingMapping] = useState<CategoryMapping | null>(null);
  const [mappingForm, setMappingForm] = useState<MappingForm>({
    provider: "",
    externalId: "",
    externalName: "",
    categoryId: "",
    mappingType: "exact",
    priority: 0,
  });
  const [mappingSaving, setMappingSaving] = useState(false);

  // ─── Fetch: Integrations ─────────────────────────────────────────────────

  const fetchIntegrations = useCallback(async () => {
    try {
      const res = await api.get("/integrations");
      const list = Array.isArray(res.data) ? res.data : res.data?.data ?? [];
      setIntegrations(list);
    } catch {
      /* silent */
    }
  }, []);

  // ─── Fetch: Queue ────────────────────────────────────────────────────────

  const fetchQueue = useCallback(async () => {
    try {
      const res = await api.get("/product-import/queue");
      setQueueData(res.data?.data ?? res.data ?? null);
    } catch {
      /* silent */
    } finally {
      setQueueLoading(false);
    }
  }, []);

  // ─── Fetch: Mappings ─────────────────────────────────────────────────────

  const fetchMappings = useCallback(async () => {
    setMappingsLoading(true);
    try {
      const res = await api.get("/product-import/mappings");
      const payload = res.data?.data ?? res.data;
      const list = Array.isArray(payload) ? payload : payload?.items ?? [];
      setMappings(list);
      setMappingsTotal(Array.isArray(payload) ? payload.length : payload?.total ?? list.length);
    } catch {
      /* silent */
    } finally {
      setMappingsLoading(false);
    }
  }, []);

  // ─── Fetch: Stats ────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await api.get("/product-import/stats");
      setStats(res.data?.data ?? res.data ?? null);
    } catch {
      /* silent */
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ─── Initial loads ────────────────────────────────────────────────────────

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  useEffect(() => {
    if (activeTab === "queue") fetchQueue();
  }, [activeTab, fetchQueue]);

  useEffect(() => {
    if (activeTab === "mappings") fetchMappings();
  }, [activeTab, fetchMappings]);

  useEffect(() => {
    if (activeTab === "performance") fetchStats();
  }, [activeTab, fetchStats]);

  // ─── Auto-refresh queue every 10s ────────────────────────────────────────

  useEffect(() => {
    if (activeTab !== "queue") return;
    const interval = setInterval(fetchQueue, 10_000);
    return () => clearInterval(interval);
  }, [activeTab, fetchQueue]);

  // ─── Dry Run ──────────────────────────────────────────────────────────────

  const runDryRun = async () => {
    if (!selectedIntegration) return;
    setSimLoading(true);
    setSimResult(null);
    setSimError("");
    try {
      const res = await api.post("/product-import/dry-run", {
        integrationId: selectedIntegration,
        config: {
          margin: simConfig.margin,
          duplicateDetection: simConfig.duplicateDetection,
          currency: simConfig.currency,
        },
        limit: simLimit,
      });
      setSimResult(res.data?.data ?? res.data);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message: string };
      setSimError(e.response?.data?.message ?? e.message ?? "Error en la simulación");
    } finally {
      setSimLoading(false);
    }
  };

  // ─── Mapping CRUD ─────────────────────────────────────────────────────────

  const openCreateMapping = () => {
    setEditingMapping(null);
    setMappingForm({ provider: "", externalId: "", externalName: "", categoryId: "", mappingType: "exact", priority: 0 });
    setMappingModalOpen(true);
  };

  const openEditMapping = (m: CategoryMapping) => {
    setEditingMapping(m);
    setMappingForm({
      provider: m.provider,
      externalId: m.externalId,
      externalName: m.externalName,
      categoryId: m.categoryId ?? "",
      mappingType: m.mappingType,
      priority: m.priority,
    });
    setMappingModalOpen(true);
  };

  const saveMapping = async () => {
    setMappingSaving(true);
    try {
      if (editingMapping) {
        await api.patch(`/product-import/mappings/${editingMapping.id}`, mappingForm);
      } else {
        await api.post("/product-import/mappings", mappingForm);
      }
      setMappingModalOpen(false);
      fetchMappings();
    } catch {
      /* silent */
    } finally {
      setMappingSaving(false);
    }
  };

  const deleteMapping = async (id: string) => {
    if (!confirm("¿Eliminar este mapeo?")) return;
    try {
      await api.delete(`/product-import/mappings/${id}`);
      fetchMappings();
    } catch {
      /* silent */
    }
  };

  // ─── Animation ────────────────────────────────────────────────────────────

  const fadeUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4 },
  };

  // ─── Render: Pipeline Viewer ──────────────────────────────────────────────

  const renderPipeline = () => (
    <div className="space-y-6">
      <GlassCard>
        <div className="flex items-center gap-3 mb-6">
          <div className="text-2xl">🔄</div>
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Pipeline de Importación</h3>
            <p className="text-sm text-[var(--text-secondary)]">Flujo de 11 etapas que transforman datos crudos en productos publicables</p>
          </div>
        </div>

        {/* Pipeline Flow */}
        <div className="space-y-3">
          {PIPELINE_STEPS.map((step, idx) => (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.06 }}
              className="flex items-stretch gap-4"
            >
              {/* Step Card */}
              <div className={`flex-1 glass rounded-xl border ${step.borderColor} ${step.bgColor} p-4 transition-all hover:scale-[1.01]`}>
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg glass flex items-center justify-center text-lg">
                    {step.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-[var(--text-muted)]">#{step.id}</span>
                      <h4 className={`text-sm font-semibold ${step.color}`}>{step.nameEs}</h4>
                      <span className="text-xs text-[var(--text-muted)] font-mono">{step.name}</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{step.description}</p>
                  </div>
                </div>
              </div>

              {/* Arrow */}
              {idx < PIPELINE_STEPS.length - 1 && (
                <div className="flex items-center pr-2">
                  <div className="flex flex-col items-center">
                    <svg width="20" height="32" viewBox="0 0 20 32" className="text-[var(--text-muted)]/40">
                      <line x1="10" y1="0" x2="10" y2="24" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
                      <polygon points="4,22 10,30 16,22" fill="currentColor" />
                    </svg>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </GlassCard>
    </div>
  );

  // ─── Render: Import Simulator ─────────────────────────────────────────────

  const renderSimulator = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config Panel */}
        <GlassCard>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Configuración de Simulación</h3>

          <div className="space-y-4">
            {/* Integration Select */}
            <div className="space-y-1.5">
              <label className="block text-xs text-[var(--text-muted)]">Integración</label>
              <select
                value={selectedIntegration}
                onChange={(e) => setSelectedIntegration(e.target.value)}
                className="w-full px-3 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              >
                <option value="">Seleccionar integración...</option>
                {integrations.map((int) => (
                  <option key={int.id} value={int.id}>
                    {int.name} ({int.provider})
                  </option>
                ))}
              </select>
            </div>

            {/* Margin */}
            <Input
              label="Margen (%)"
              type="number"
              min={0}
              max={500}
              value={simConfig.margin}
              onChange={(e) => setSimConfig((c) => ({ ...c, margin: Number(e.target.value) }))}
            />

            {/* Currency */}
            <div className="space-y-1.5">
              <label className="block text-xs text-[var(--text-muted)]">Moneda destino</label>
              <select
                value={simConfig.currency}
                onChange={(e) => setSimConfig((c) => ({ ...c, currency: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              >
                <option value="USD">USD - Dólar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="MXN">MXN - Peso Mexicano</option>
                <option value="COP">COP - Peso Colombiano</option>
                <option value="ARS">ARS - Peso Argentino</option>
                <option value="CLP">CLP - Peso Chileno</option>
              </select>
            </div>

            {/* Duplicate Detection Toggle */}
            <div className="flex items-center justify-between">
              <label className="text-sm text-[var(--text-secondary)]">Detección de duplicados</label>
              <button
                onClick={() => setSimConfig((c) => ({ ...c, duplicateDetection: !c.duplicateDetection }))}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  simConfig.duplicateDetection ? "bg-[var(--accent-primary)]" : "bg-[var(--glass-border)]"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    simConfig.duplicateDetection ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Limit */}
            <Input
              label="Límite de productos"
              type="number"
              min={1}
              max={500}
              value={simLimit}
              onChange={(e) => setSimLimit(Number(e.target.value))}
            />

            {/* Execute */}
            <GlassButton
              onClick={runDryRun}
              loading={simLoading}
              disabled={!selectedIntegration}
              className="w-full"
            >
              🧪 Ejecutar Simulación
            </GlassButton>

            {simError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <p className="text-xs text-red-400">{simError}</p>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Results Panel */}
        <div className="lg:col-span-2 space-y-4">
          {simLoading ? (
            <GlassCard className="flex items-center justify-center py-20">
              <LoadingState message="Ejecutando simulación..." />
            </GlassCard>
          ) : simResult ? (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <DashboardCard title="Total" value={simResult.total ?? 0} icon={<span className="text-lg">📦</span>} />
                <DashboardCard title="Crear" value={simResult.create ?? 0} status="healthy" icon={<span className="text-lg">✨</span>} />
                <DashboardCard title="Actualizar" value={simResult.update ?? 0} status="info" icon={<span className="text-lg">🔄</span>} />
                <DashboardCard title="Omitir" value={simResult.skip ?? 0} status="warning" icon={<span className="text-lg">⏭️</span>} />
                <DashboardCard title="Fallar" value={simResult.fail ?? 0} status="error" icon={<span className="text-lg">❌</span>} />
              </div>

              {/* Product List */}
              <GlassCard>
                <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Detalle de Productos</h4>
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                  {(simResult.products ?? []).map((p, i) => (
                    <motion.div
                      key={p.externalId ?? i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border)]/50 hover:border-[var(--glass-border-hover)] transition-colors"
                    >
                      <div className="min-w-0 flex-1 mr-3">
                        <p className="text-sm text-[var(--text-primary)] truncate">{p.title ?? p.externalId}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">{p.reason}</p>
                      </div>
                      <ActionBadge action={p.action} />
                    </motion.div>
                  ))}
                  {(!simResult.products || simResult.products.length === 0) && (
                    <p className="text-sm text-[var(--text-muted)] text-center py-6">Sin productos para mostrar</p>
                  )}
                </div>
              </GlassCard>
            </>
          ) : (
            <GlassCard className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="text-4xl mb-3">🧪</div>
                <p className="text-sm text-[var(--text-secondary)]">Selecciona una integración y ejecuta la simulación</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">Los resultados aparecerán aquí</p>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );

  // ─── Render: Queue Monitor ────────────────────────────────────────────────

  const renderQueue = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Monitor de Cola</h3>
          <p className="text-sm text-[var(--text-secondary)]">Estado en tiempo real — se actualiza cada 10 segundos</p>
        </div>
        <StatusDot status={queueData && queueData.activeCount > 0 ? "online" : "offline"} pulse label={queueData && queueData.activeCount > 0 ? "Activa" : "Inactiva"} />
      </div>

      {queueLoading ? (
        <GlassCard className="flex items-center justify-center py-20">
          <LoadingState message="Cargando estado de la cola..." />
        </GlassCard>
      ) : queueData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Counters */}
          <div className="space-y-4">
            <DashboardCard title="Pendientes" value={queueData.pendingCount ?? 0} icon={<span className="text-lg">⏳</span>} status={queueData.pendingCount > 0 ? "warning" : "healthy"} />
            <DashboardCard title="Procesando" value={queueData.processingCount ?? 0} icon={<span className="text-lg">⚙️</span>} status={queueData.processingCount > 0 ? "info" : "healthy"} />
            <DashboardCard title="Activos" value={queueData.activeCount ?? 0} icon={<span className="text-lg">🟢</span>} status={queueData.activeCount > 0 ? "healthy" : "offline"} />
          </div>

          {/* Items by status breakdown */}
          <GlassCard className="lg:col-span-2">
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Productos por Estado</h4>
            <div className="space-y-3">
              {queueData.itemsByStatus && Object.keys(queueData.itemsByStatus).length > 0 ? (
                Object.entries(queueData.itemsByStatus).map(([status, count]) => {
                  const maxCount = Math.max(...Object.values(queueData.itemsByStatus));
                  const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  const colorMap: Record<string, string> = {
                    completed: "bg-emerald-500",
                    failed: "bg-red-500",
                    processing: "bg-blue-500",
                    pending: "bg-amber-500",
                    skipped: "bg-gray-500",
                  };
                  const color = colorMap[status] ?? "bg-violet-500";
                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)] capitalize">{status}</span>
                        <span className="font-mono text-[var(--text-primary)]">{count}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[var(--glass-bg)] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, ease: "easeOut" }}
                          className={`h-full rounded-full ${color}`}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-[var(--text-muted)] text-center py-8">Sin datos de cola disponibles</p>
              )}
            </div>
          </GlassCard>
        </div>
      ) : (
        <GlassCard className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-sm text-[var(--text-secondary)]">No se pudo cargar el estado de la cola</p>
          </div>
        </GlassCard>
      )}
    </div>
  );

  // ─── Render: Category Mappings ────────────────────────────────────────────

  const mappingColumns = [
    {
      key: "provider",
      label: "Proveedor",
      render: (val: string) => <Badge variant="default">{val}</Badge>,
    },
    {
      key: "externalId",
      label: "ID Externo",
      render: (val: string) => <span className="font-mono text-xs">{val}</span>,
    },
    { key: "externalName", label: "Nombre Externo" },
    {
      key: "shopnovaCategory",
      label: "Categoría ShopNova",
      render: (val: string) => val ? <Badge variant="info">{val}</Badge> : <span className="text-[var(--text-muted)]">—</span>,
    },
    {
      key: "mappingType",
      label: "Tipo",
      render: (val: string) => {
        const map: Record<string, "success" | "info" | "warning"> = { exact: "success", regex: "info", fuzzy: "warning" };
        return <Badge variant={map[val] ?? "default"}>{val}</Badge>;
      },
    },
    {
      key: "priority",
      label: "Prioridad",
      render: (val: number) => <span className="font-mono">{val}</span>,
    },
    {
      key: "active",
      label: "Estado",
      render: (val: boolean) => (
        <StatusDot status={val ? "online" : "offline"} size="sm" label={val ? "Activo" : "Inactivo"} />
      ),
    },
    {
      key: "actions",
      label: "Acciones",
      render: (_: unknown, row: CategoryMapping) => (
        <div className="flex items-center gap-2">
          <GlassButton variant="ghost" size="sm" onClick={() => openEditMapping(row)}>✏️</GlassButton>
          <GlassButton variant="ghost" size="sm" onClick={() => deleteMapping(row.id)}>🗑️</GlassButton>
        </div>
      ),
    },
  ];

  const renderMappings = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Mapeos de Categorías</h3>
          <p className="text-sm text-[var(--text-secondary)]">Gestiona las correspondencias entre categorías externas y locales</p>
        </div>
        <GlassButton onClick={openCreateMapping}>+ Nuevo Mapeo</GlassButton>
      </div>

      <DataTable
        columns={mappingColumns}
        data={mappings}
        total={mappingsTotal}
        page={mappingsPage}
        limit={20}
        onPageChange={setMappingsPage}
        loading={mappingsLoading}
        emptyMessage="No hay mapeos de categoría configurados"
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={mappingModalOpen}
        onClose={() => setMappingModalOpen(false)}
        title={editingMapping ? "Editar Mapeo" : "Nuevo Mapeo de Categoría"}
      >
        <div className="space-y-4">
          <Input
            label="Proveedor"
            placeholder="ej: ebay, amazon"
            value={mappingForm.provider}
            onChange={(e) => setMappingForm((f) => ({ ...f, provider: e.target.value }))}
          />
          <Input
            label="ID Externo"
            placeholder="ID de categoría en el proveedor"
            value={mappingForm.externalId}
            onChange={(e) => setMappingForm((f) => ({ ...f, externalId: e.target.value }))}
          />
          <Input
            label="Nombre Externo"
            placeholder="Nombre de la categoría externa"
            value={mappingForm.externalName}
            onChange={(e) => setMappingForm((f) => ({ ...f, externalName: e.target.value }))}
          />
          <Input
            label="ID Categoría ShopNova (opcional)"
            placeholder="ID de categoría local"
            value={mappingForm.categoryId}
            onChange={(e) => setMappingForm((f) => ({ ...f, categoryId: e.target.value }))}
          />
          <div className="space-y-1.5">
            <label className="block text-xs text-[var(--text-muted)]">Tipo de Mapeo</label>
            <select
              value={mappingForm.mappingType}
              onChange={(e) => setMappingForm((f) => ({ ...f, mappingType: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            >
              <option value="exact">Exacto</option>
              <option value="regex">Regex</option>
              <option value="fuzzy">Difuso (Fuzzy)</option>
            </select>
          </div>
          <Input
            label="Prioridad"
            type="number"
            min={0}
            max={100}
            value={mappingForm.priority}
            onChange={(e) => setMappingForm((f) => ({ ...f, priority: Number(e.target.value) }))}
          />

          <div className="flex gap-3 pt-2">
            <GlassButton
              variant="outline"
              className="flex-1"
              onClick={() => setMappingModalOpen(false)}
            >
              Cancelar
            </GlassButton>
            <GlassButton
              className="flex-1"
              loading={mappingSaving}
              onClick={saveMapping}
              disabled={!mappingForm.provider || !mappingForm.externalId}
            >
              {editingMapping ? "Guardar Cambios" : "Crear Mapeo"}
            </GlassButton>
          </div>
        </div>
      </Modal>
    </div>
  );

  // ─── Render: Performance ──────────────────────────────────────────────────

  const renderPerformance = () => {
    const maxJobsCount = stats?.jobsByStatus
      ? Math.max(...Object.values(stats.jobsByStatus), 1)
      : 1;

    const statusColorMap: Record<string, string> = {
      completed: "bg-emerald-500",
      failed: "bg-red-500",
      processing: "bg-blue-500",
      pending: "bg-amber-500",
      cancelled: "bg-gray-500",
      partial: "bg-orange-500",
    };

    const statusBadgeMap: Record<string, "success" | "error" | "info" | "warning" | "default"> = {
      completed: "success",
      failed: "error",
      processing: "info",
      pending: "warning",
      cancelled: "default",
      partial: "warning",
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Rendimiento de Importación</h3>
            <p className="text-sm text-[var(--text-secondary)]">Estadísticas y trabajos recientes del motor de importación</p>
          </div>
          <GlassButton variant="outline" onClick={fetchStats}>🔄 Actualizar</GlassButton>
        </div>

        {statsLoading ? (
          <GlassCard className="flex items-center justify-center py-20">
            <LoadingState message="Cargando estadísticas..." />
          </GlassCard>
        ) : stats ? (
          <div className="space-y-6">
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <DashboardCard
                title="Total de Trabajos"
                value={stats.totalJobs ?? 0}
                icon={<span className="text-lg">📊</span>}
              />
              <DashboardCard
                title="Duración Promedio"
                value={stats.avgDurationMs ? `${(stats.avgDurationMs / 1000).toFixed(1)}s` : "—"}
                icon={<span className="text-lg">⏱️</span>}
              />
              <DashboardCard
                title="Tasa de Éxito"
                value={
                  stats.jobsByStatus
                    ? `${Math.round(
                        ((stats.jobsByStatus.completed ?? 0) /
                          Math.max(Object.values(stats.jobsByStatus).reduce((a, b) => a + b, 0), 1)) *
                          100
                      )}%`
                    : "—"
                }
                icon={<span className="text-lg">✅</span>}
                status={
                  stats.jobsByStatus &&
                  (stats.jobsByStatus.completed ?? 0) /
                    Math.max(Object.values(stats.jobsByStatus).reduce((a, b) => a + b, 0), 1) >
                    0.9
                    ? "healthy"
                    : "warning"
                }
              />
            </div>

            {/* Jobs by Status Bar Chart */}
            <GlassCard>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Trabajos por Estado</h4>
              {stats.jobsByStatus && Object.keys(stats.jobsByStatus).length > 0 ? (
                <div className="flex items-end gap-4 h-48 px-2">
                  {Object.entries(stats.jobsByStatus).map(([status, count], idx) => {
                    const pct = (count / maxJobsCount) * 100;
                    return (
                      <div key={status} className="flex-1 flex flex-col items-center gap-2">
                        <span className="text-xs font-mono text-[var(--text-primary)]">{count}</span>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{ duration: 0.5, delay: idx * 0.08 }}
                          className={`w-full max-w-16 rounded-t-lg ${statusColorMap[status] ?? "bg-violet-500"}`}
                        />
                        <span className="text-[10px] text-[var(--text-muted)] capitalize">{status}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)] text-center py-8">Sin datos de trabajos</p>
              )}
            </GlassCard>

            {/* Recent Jobs */}
            <GlassCard>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Trabajos Recientes</h4>
              {stats.recentJobs && stats.recentJobs.length > 0 ? (
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                  {stats.recentJobs.map((job, i) => (
                    <motion.div
                      key={job.id ?? i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border)]/50 hover:border-[var(--glass-border-hover)] transition-colors"
                    >
                      <div className="min-w-0 flex-1 mr-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-[var(--text-muted)]">{job.id?.substring(0, 8)}...</span>
                          <Badge variant={statusBadgeMap[job.status] ?? "default"}>{job.status}</Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                          <span>Productos: {job.processedProducts ?? 0}/{job.totalProducts ?? 0}</span>
                          {job.durationMs && <span>Duración: {(job.durationMs / 1000).toFixed(1)}s</span>}
                        </div>
                      </div>
                      <div className="text-right text-xs text-[var(--text-muted)]">
                        <p>{job.startedAt ? new Date(job.startedAt).toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)] text-center py-8">No hay trabajos recientes</p>
              )}
            </GlassCard>
          </div>
        ) : (
          <GlassCard className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="text-4xl mb-3">📊</div>
              <p className="text-sm text-[var(--text-secondary)]">No se pudieron cargar las estadísticas</p>
            </div>
          </GlassCard>
        )}
      </div>
    );
  };

  // ─── Tab Content Map ──────────────────────────────────────────────────────

  const tabContent: Record<TabId, () => JSX.Element> = {
    pipeline: renderPipeline,
    simulator: renderSimulator,
    queue: renderQueue,
    mappings: renderMappings,
    performance: renderPerformance,
  };

  // ─── Main Render ──────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div {...fadeUp}>
        <div className="flex items-center gap-3 mb-1">
          <span className="text-2xl">📦</span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Import Engine</h1>
        </div>
        <p className="text-[var(--text-secondary)]">
          Panel técnico del motor de importación de productos — pipeline, simulación, cola y mapeos
        </p>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="flex gap-1 p-1 glass rounded-xl overflow-x-auto"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? "bg-[var(--accent-primary)] text-white shadow-lg shadow-[#6c5ce7]/20"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        {tabContent[activeTab]()}
      </motion.div>
    </div>
  );
}