"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Download,
  ListOrdered,
  Plus,
  X,
  RotateCcw,
  Eye,
  FileText,
  Upload,
  Package,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from "lucide-react";
import {
  DashboardCard,
  GlassButton,
  Input,
  Badge,
  DataTable,
  Modal,
  LoadingState,
} from "@/components/ui";
import api from "@/lib/api";

// ── Types ────────────────────────────────────────────────────────────────────

type ImportStatus =
  | "COMPLETED"
  | "PARTIAL"
  | "FAILED"
  | "PROCESSING"
  | "PENDING"
  | "CANCELLED";

type Provider =
  | "EBAY"
  | "AMAZON"
  | "ALIEXPRESS"
  | "MERCADO_LIBRE"
  | "WOOCOMMERCE"
  | "SHOPIFY"
  | "MANUAL";

interface ImportStats {
  total: number;
  successful: number;
  failed: number;
  today: number;
}

interface ImportJob {
  id: string;
  name: string;
  provider: Provider;
  status: ImportStatus;
  processedItems: number;
  totalItems: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  errorMessage?: string;
}

interface ImportJobItem {
  id: string;
  productName: string;
  externalId: string;
  status: "SUCCESS" | "FAILED" | "PENDING" | "PROCESSING" | "SKIPPED";
  errorMessage?: string;
  createdAt: string;
}

interface Integration {
  id: string;
  name: string;
  provider: Provider;
  status: string;
}

interface CreateJobForm {
  name: string;
  provider: Provider;
  integrationId: string;
  margin: number;
  detectDuplicates: boolean;
  dryRun: boolean;
  syncType: "FULL" | "INCREMENTAL";
}

// ── Constants ────────────────────────────────────────────────────────────────

const PROVIDERS: { value: Provider; label: string }[] = [
  { value: "EBAY", label: "eBay" },
  { value: "AMAZON", label: "Amazon" },
  { value: "ALIEXPRESS", label: "AliExpress" },
  { value: "MERCADO_LIBRE", label: "Mercado Libre" },
  { value: "WOOCOMMERCE", label: "WooCommerce" },
  { value: "SHOPIFY", label: "Shopify" },
  { value: "MANUAL", label: "Manual" },
];

const STATUS_BADGE_VARIANT: Record<ImportStatus, "default" | "success" | "warning" | "error" | "info"> = {
  COMPLETED: "success",
  PARTIAL: "warning",
  FAILED: "error",
  PROCESSING: "info",
  PENDING: "default",
  CANCELLED: "default",
};

const STATUS_LABEL: Record<ImportStatus, string> = {
  COMPLETED: "Completado",
  PARTIAL: "Parcial",
  FAILED: "Fallido",
  PROCESSING: "Procesando",
  PENDING: "Pendiente",
  CANCELLED: "Cancelado",
};

const ITEM_STATUS_LABEL: Record<string, string> = {
  SUCCESS: "Exitoso",
  FAILED: "Fallido",
  PENDING: "Pendiente",
  PROCESSING: "Procesando",
  SKIPPED: "Omitido",
};

const ITEM_STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "error" | "info"> = {
  SUCCESS: "success",
  FAILED: "error",
  PENDING: "default",
  PROCESSING: "info",
  SKIPPED: "warning",
};

const EMPTY_FORM: CreateJobForm = {
  name: "",
  provider: "AMAZON",
  integrationId: "",
  margin: 20,
  detectDuplicates: true,
  dryRun: false,
  syncType: "INCREMENTAL",
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

function extractData<T>(res: any): T {
  return res?.data?.data ?? res?.data ?? res;
}

// ── Animation variants ───────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

// ── Page Component ───────────────────────────────────────────────────────────

export default function AdminImportPage() {
  // Data state
  const [stats, setStats] = useState<ImportStats | null>(null);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [jobsTotal, setJobsTotal] = useState(0);
  const [jobsPage, setJobsPage] = useState(1);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateJobForm>({ ...EMPTY_FORM });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CreateJobForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  // Detail panel state
  const [selectedJob, setSelectedJob] = useState<ImportJob | null>(null);
  const [jobItems, setJobItems] = useState<ImportJobItem[]>([]);
  const [jobItemsLoading, setJobItemsLoading] = useState(false);

  // Integrations for the form
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [integrationsLoading, setIntegrationsLoading] = useState(false);

  // Action loading states
  const [actionLoading, setActionLoading] = useState<string | null>(null); // "cancel" | "retry"

  // ── Fetch stats ──────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get("/product-import/stats");
      const data = extractData<ImportStats>(res);
      setStats(data);
    } catch (err) {
      console.error("Error al cargar estadísticas:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ── Fetch jobs ───────────────────────────────────────────────────────────

  const fetchJobs = useCallback(async (page: number = 1) => {
    setJobsLoading(true);
    try {
      const res = await api.get("/product-import", {
        params: { page, limit: 10 },
      });
      const data = extractData<any>(res);
      const list: ImportJob[] = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
          ? data
          : [];
      const total: number = data?.meta?.total ?? list.length;
      setJobs(list);
      setJobsTotal(total);
    } catch (err) {
      console.error("Error al cargar trabajos:", err);
    } finally {
      setJobsLoading(false);
    }
  }, []);

  // ── Fetch job items ──────────────────────────────────────────────────────

  const fetchJobItems = useCallback(async (jobId: string) => {
    setJobItemsLoading(true);
    setJobItems([]);
    try {
      const res = await api.get(`/product-import/jobs/${jobId}/items`);
      const data = extractData<ImportJobItem[]>(res);
      setJobItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error al cargar items del trabajo:", err);
    } finally {
      setJobItemsLoading(false);
    }
  }, []);

  // ── Fetch integrations ───────────────────────────────────────────────────

  const fetchIntegrations = useCallback(async () => {
    setIntegrationsLoading(true);
    try {
      const res = await api.get("/integrations");
      const data = extractData<Integration[]>(res);
      setIntegrations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error al cargar integraciones:", err);
    } finally {
      setIntegrationsLoading(false);
    }
  }, []);

  // ── Mount ────────────────────────────────────────────────────────────────

  useEffect(() => {
    fetchStats();
    fetchJobs(1);
  }, [fetchStats, fetchJobs]);

  // ── Handle create modal open ─────────────────────────────────────────────

  const openCreateModal = async () => {
    setCreateForm({ ...EMPTY_FORM });
    setFormErrors({});
    setShowCreateModal(true);
    if (integrations.length === 0) {
      await fetchIntegrations();
    }
  };

  // ── Validate form ────────────────────────────────────────────────────────

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof CreateJobForm, string>> = {};
    if (!createForm.name.trim()) {
      errors.name = "El nombre es obligatorio";
    }
    if (createForm.margin < 0 || createForm.margin > 500) {
      errors.margin = "El margen debe estar entre 0 y 500";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ── Submit create job ────────────────────────────────────────────────────

  const handleSubmitCreate = async () => {
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        name: createForm.name.trim(),
        provider: createForm.provider,
        syncType: createForm.syncType,
        dryRun: createForm.dryRun,
        config: {
          margin: createForm.margin,
          detectDuplicates: createForm.detectDuplicates,
        },
      };
      if (createForm.integrationId) {
        body.integrationId = createForm.integrationId;
      }
      await api.post("/product-import", body);
      setShowCreateModal(false);
      // Refresh both jobs and stats
      fetchJobs(jobsPage);
      fetchStats();
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Error al crear el trabajo de importación";
      setFormErrors({ name: message });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Handle job row click ─────────────────────────────────────────────────

  const handleJobClick = (job: ImportJob) => {
    if (selectedJob?.id === job.id) {
      setSelectedJob(null);
      setJobItems([]);
      return;
    }
    setSelectedJob(job);
    fetchJobItems(job.id);
  };

  // ── Cancel job ───────────────────────────────────────────────────────────

  const handleCancelJob = async (jobId: string) => {
    setActionLoading("cancel");
    try {
      await api.post(`/product-import/jobs/${jobId}/cancel`);
      fetchJobs(jobsPage);
      fetchStats();
      if (selectedJob?.id === jobId) {
        fetchJobItems(jobId);
      }
    } catch (err) {
      console.error("Error al cancelar trabajo:", err);
    } finally {
      setActionLoading(null);
    }
  };

  // ── Retry failed items ───────────────────────────────────────────────────

  const handleRetryJob = async (jobId: string) => {
    setActionLoading("retry");
    try {
      await api.post(`/product-import/jobs/${jobId}/retry`);
      fetchJobs(jobsPage);
      fetchStats();
      if (selectedJob?.id === jobId) {
        fetchJobItems(jobId);
      }
    } catch (err) {
      console.error("Error al reintentar trabajo:", err);
    } finally {
      setActionLoading(null);
    }
  };

  // ── Page change ──────────────────────────────────────────────────────────

  const handlePageChange = (page: number) => {
    setJobsPage(page);
    setSelectedJob(null);
    setJobItems([]);
    fetchJobs(page);
  };

  // ── Filter integrations by provider ──────────────────────────────────────

  const filteredIntegrations = integrations.filter(
    (i) => i.provider === createForm.provider
  );

  // ── Render: loading ──────────────────────────────────────────────────────

  if (statsLoading && jobsLoading) {
    return <LoadingState message="Cargando motor de importación..." />;
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Upload className="w-6 h-6 text-[var(--accent-primary)]" />
            Motor de Importación
          </h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            Importa productos desde proveedores externos y sincroniza tu catálogo automáticamente
          </p>
        </div>
      </motion.div>

      {/* ── Stats Row ───────────────────────────────────────────────────── */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <DashboardCard
          title="Total Importaciones"
          value={stats?.total ?? 0}
          status="info"
          icon={<Download className="w-5 h-5 text-[var(--info)]" />}
        />
        <DashboardCard
          title="Exitosas"
          value={stats?.successful ?? 0}
          status="healthy"
          icon={<CheckCircle2 className="w-5 h-5 text-[var(--success)]" />}
        />
        <DashboardCard
          title="Fallidas"
          value={stats?.failed ?? 0}
          status={stats && stats.failed > 0 ? "error" : "healthy"}
          icon={<AlertTriangle className="w-5 h-5 text-[var(--error)]" />}
        />
        <DashboardCard
          title="Hoy"
          value={stats?.today ?? 0}
          status="info"
          icon={<Clock className="w-5 h-5 text-[var(--accent-primary)]" />}
        />
      </motion.div>

      {/* ── Quick Actions ───────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="flex flex-wrap gap-3">
        <GlassButton variant="primary" onClick={openCreateModal}>
          <Plus className="w-4 h-4" />
          Nueva Importación
        </GlassButton>
        <GlassButton variant="secondary">
          <ListOrdered className="w-4 h-4" />
          Ver Cola
        </GlassButton>
      </motion.div>

      {/* ── Jobs Table ──────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <DataTable<ImportJob>
          columns={[
            {
              key: "name",
              label: "Nombre",
              sortable: true,
              render: (_val: string, row: ImportJob) => (
                <button
                  onClick={() => handleJobClick(row)}
                  className="text-left text-[var(--text-primary)] font-medium hover:text-[var(--accent-primary)] transition-colors w-full"
                >
                  {row.name}
                </button>
              ),
            },
            {
              key: "provider",
              label: "Proveedor",
              render: (_val: string, row: ImportJob) => (
                <span className="text-[var(--text-secondary)]">{row.provider}</span>
              ),
            },
            {
              key: "status",
              label: "Estado",
              render: (_val: string, row: ImportJob) => (
                <Badge variant={STATUS_BADGE_VARIANT[row.status]}>
                  {STATUS_LABEL[row.status]}
                </Badge>
              ),
            },
            {
              key: "progress",
              label: "Progreso",
              render: (_val: string, row: ImportJob) => {
                const pct =
                  row.totalItems > 0
                    ? Math.round((row.processedItems / row.totalItems) * 100)
                    : 0;
                return (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-white/[0.06] min-w-[60px]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            row.status === "COMPLETED"
                              ? "var(--success)"
                              : row.status === "FAILED"
                                ? "var(--error)"
                                : "var(--accent-primary)",
                        }}
                      />
                    </div>
                    <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {row.processedItems}/{row.totalItems}
                    </span>
                  </div>
                );
              },
            },
            {
              key: "totalItems",
              label: "Productos",
              render: (_val: string, row: ImportJob) => (
                <span className="flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  {row.totalItems}
                </span>
              ),
            },
            {
              key: "createdAt",
              label: "Fecha",
              sortable: true,
              render: (_val: string, row: ImportJob) => (
                <span className="text-xs text-[var(--text-muted)]">
                  {formatDate(row.createdAt)}
                </span>
              ),
            },
          ]}
          data={jobs}
          total={jobsTotal}
          page={jobsPage}
          limit={10}
          onPageChange={handlePageChange}
          loading={jobsLoading}
          emptyMessage="No hay trabajos de importación. Crea uno nuevo para comenzar."
        />
      </motion.div>

      {/* ── Job Detail Panel ────────────────────────────────────────────── */}
      {selectedJob && (
        <motion.div
          initial={{ opacity: 0, y: 20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: 20, height: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" as const }}
          className="glass rounded-xl p-5 space-y-5"
        >
          {/* Panel header */}
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <FileText className="w-5 h-5 text-[var(--accent-primary)]" />
                {selectedJob.name}
              </h3>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                {selectedJob.provider} &middot;{" "}
                <Badge variant={STATUS_BADGE_VARIANT[selectedJob.status]}>
                  {STATUS_LABEL[selectedJob.status]}
                </Badge>
              </p>
            </div>
            <GlassButton variant="ghost" size="sm" onClick={() => setSelectedJob(null)}>
              <X className="w-4 h-4" />
              Cerrar
            </GlassButton>
          </div>

          {/* Job meta info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-[var(--text-muted)]">Creado</span>
              <p className="text-[var(--text-secondary)]">{formatDate(selectedJob.createdAt)}</p>
            </div>
            {selectedJob.startedAt && (
              <div>
                <span className="text-[var(--text-muted)]">Iniciado</span>
                <p className="text-[var(--text-secondary)]">{formatDate(selectedJob.startedAt)}</p>
              </div>
            )}
            {selectedJob.completedAt && (
              <div>
                <span className="text-[var(--text-muted)]">Completado</span>
                <p className="text-[var(--text-secondary)]">{formatDate(selectedJob.completedAt)}</p>
              </div>
            )}
          </div>

          {selectedJob.errorMessage && (
            <div className="p-3 rounded-lg bg-[var(--error)]/10 border border-[var(--error)]/20 text-sm text-[var(--error)]">
              {selectedJob.errorMessage}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            {(selectedJob.status === "PENDING" || selectedJob.status === "PROCESSING") && (
              <GlassButton
                variant="danger"
                size="sm"
                loading={actionLoading === "cancel"}
                onClick={() => handleCancelJob(selectedJob.id)}
              >
                Cancelar
              </GlassButton>
            )}
            {(selectedJob.status === "COMPLETED" || selectedJob.status === "PARTIAL" || selectedJob.status === "FAILED") && (
              <GlassButton
                variant="outline"
                size="sm"
                loading={actionLoading === "retry"}
                onClick={() => handleRetryJob(selectedJob.id)}
              >
                <RotateCcw className="w-4 h-4" />
                Reintentar Fallidos
              </GlassButton>
            )}
            <GlassButton variant="ghost" size="sm">
              <Eye className="w-4 h-4" />
              Ver Logs
            </GlassButton>
          </div>

          {/* Items table */}
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-secondary)] mb-3">
              Items del Trabajo ({jobItems.length})
            </h4>
            {jobItemsLoading ? (
              <LoadingState message="Cargando items..." size="sm" />
            ) : jobItems.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                No hay items para este trabajo.
              </p>
            ) : (
              <DataTable<ImportJobItem>
                columns={[
                  {
                    key: "productName",
                    label: "Producto",
                    render: (val: string) => (
                      <span className="text-[var(--text-primary)] font-medium">{val}</span>
                    ),
                  },
                  {
                    key: "externalId",
                    label: "ID Externo",
                    render: (val: string) => (
                      <span className="text-xs text-[var(--text-muted)] font-mono">{val}</span>
                    ),
                  },
                  {
                    key: "status",
                    label: "Estado",
                    render: (val: string) => (
                      <Badge variant={ITEM_STATUS_VARIANT[val] ?? "default"}>
                        {ITEM_STATUS_LABEL[val] ?? val}
                      </Badge>
                    ),
                  },
                  {
                    key: "errorMessage",
                    label: "Error",
                    render: (val: string) =>
                      val ? (
                        <span className="text-xs text-[var(--error)]">{val}</span>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                      ),
                  },
                  {
                    key: "createdAt",
                    label: "Fecha",
                    render: (val: string) => (
                      <span className="text-xs text-[var(--text-muted)]">
                        {formatDate(val)}
                      </span>
                    ),
                  },
                ]}
                data={jobItems}
                emptyMessage="No hay items registrados."
              />
            )}
          </div>
        </motion.div>
      )}

      {/* ── Create Import Modal ─────────────────────────────────────────── */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Nueva Importación"
      >
        <div className="space-y-4">
          {/* Name */}
          <Input
            label="Nombre del trabajo"
            placeholder="Ej: Importación Amazon Semanal"
            value={createForm.name}
            onChange={(e) => {
              setCreateForm((f) => ({ ...f, name: e.target.value }));
              if (formErrors.name) setFormErrors((fe) => ({ ...fe, name: undefined }));
            }}
            error={formErrors.name}
          />

          {/* Provider */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-secondary)]">
              Proveedor
            </label>
            <select
              value={createForm.provider}
              onChange={(e) =>
                setCreateForm((f) => ({
                  ...f,
                  provider: e.target.value as Provider,
                  integrationId: "",
                }))
              }
              className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] transition-all duration-[var(--transition-fast)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] appearance-none cursor-pointer"
            >
              {PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Integration (optional) */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-secondary)]">
              Integración <span className="text-[var(--text-muted)]">(opcional)</span>
            </label>
            <select
              value={createForm.integrationId}
              onChange={(e) =>
                setCreateForm((f) => ({ ...f, integrationId: e.target.value }))
              }
              disabled={integrationsLoading || filteredIntegrations.length === 0}
              className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] transition-all duration-[var(--transition-fast)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Sin integración</option>
              {filteredIntegrations.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
            {integrationsLoading && (
              <p className="text-xs text-[var(--text-muted)]">Cargando integraciones...</p>
            )}
            {!integrationsLoading && filteredIntegrations.length === 0 && (
              <p className="text-xs text-[var(--text-muted)]">
                No hay integraciones configuradas para este proveedor.
              </p>
            )}
          </div>

          {/* Margin */}
          <Input
            label="Margen (%)"
            type="number"
            min={0}
            max={500}
            value={createForm.margin}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              setCreateForm((f) => ({
                ...f,
                margin: isNaN(v) ? 0 : v,
              }));
              if (formErrors.margin) setFormErrors((fe) => ({ ...fe, margin: undefined }));
            }}
            error={formErrors.margin}
          />

          {/* Checkboxes */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={createForm.detectDuplicates}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, detectDuplicates: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer"
              />
              <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                Detectar duplicados
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={createForm.dryRun}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, dryRun: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer"
              />
              <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                Modo simulación (sin guardar productos)
              </span>
            </label>
          </div>

          {/* Sync type radio */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[var(--text-secondary)]">
              Tipo de sincronización
            </span>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="syncType"
                  value="FULL"
                  checked={createForm.syncType === "FULL"}
                  onChange={() => setCreateForm((f) => ({ ...f, syncType: "FULL" }))}
                  className="accent-[var(--accent-primary)] cursor-pointer"
                />
                <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                  Completa
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="syncType"
                  value="INCREMENTAL"
                  checked={createForm.syncType === "INCREMENTAL"}
                  onChange={() =>
                    setCreateForm((f) => ({ ...f, syncType: "INCREMENTAL" }))
                  }
                  className="accent-[var(--accent-primary)] cursor-pointer"
                />
                <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                  Incremental
                </span>
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-2">
            <GlassButton variant="ghost" onClick={() => setShowCreateModal(false)}>
              Cancelar
            </GlassButton>
            <GlassButton
              variant="primary"
              loading={submitting}
              onClick={handleSubmitCreate}
            >
              <Upload className="w-4 h-4" />
              Crear Importación
            </GlassButton>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}