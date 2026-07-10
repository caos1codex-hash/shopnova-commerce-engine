"use client";

import { useState, useCallback } from "react";
import { api } from "@/lib/api";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/LoadingState";
import { StatusDot } from "@/components/ui/StatusDot";

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

interface PresetEndpoint {
  label: string;
  method: HttpMethod;
  path: string;
  body?: string;
}

const PRESETS: Record<string, PresetEndpoint[]> = {
  OAuth: [
    { label: "Get Auth URL", method: "GET", path: "/integrations/ebay/oauth/authorize-url?state=shopnova" },
  ],
  Browse: [
    { label: "Search Items", method: "GET", path: "/integrations/ebay/browse/search?limit=5" },
    { label: "Categories", method: "GET", path: "/integrations/ebay/browse/categories" },
  ],
  Catalog: [
    { label: "Search Catalog", method: "GET", path: "/integrations/ebay/catalog/search?limit=5" },
  ],
  Inventory: [
    { label: "List Items", method: "GET", path: "/integrations/ebay/inventory/items?limit=10" },
  ],
  Account: [
    { label: "Fulfillment Policies", method: "GET", path: "/integrations/ebay/account/fulfillment-policies" },
    { label: "Payment Policies", method: "GET", path: "/integrations/ebay/account/payment-policies" },
    { label: "Return Policies", method: "GET", path: "/integrations/ebay/account/return-policies" },
  ],
  Fulfillment: [
    { label: "List Orders", method: "GET", path: "/integrations/ebay/fulfillment/orders?limit=10" },
  ],
  Analytics: [
    { label: "Seller Metrics", method: "GET", path: "/integrations/ebay/analytics/seller-metrics" },
  ],
  Identity: [
    { label: "Current User", method: "GET", path: "/integrations/ebay/identity/user" },
  ],
  Notification: [
    { label: "Topics", method: "GET", path: "/integrations/ebay/notification/topics" },
  ],
  Monitor: [
    { label: "Status", method: "GET", path: "/integrations/ebay/status" },
    { label: "Health Check", method: "GET", path: "/integrations/ebay/health" },
    { label: "Metrics", method: "GET", path: "/integrations/ebay/metrics" },
    { label: "Rate Limit", method: "GET", path: "/integrations/ebay/rate-limit" },
    { label: "Monitor Snapshot", method: "GET", path: "/integrations/ebay/monitor/snapshot" },
  ],
};

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  POST: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  PUT: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  DELETE: "bg-red-500/20 text-red-400 border-red-500/30",
  PATCH: "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

export default function PlaygroundPage() {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [path, setPath] = useState("/integrations/ebay/status");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{
    statusCode: number;
    data: unknown;
    latencyMs: number;
    requestId: string;
    fromCache: boolean;
    error?: string;
  } | null>(null);
  const [activeGroup, setActiveGroup] = useState<string>("Monitor");

  const executeRequest = useCallback(async () => {
    setLoading(true);
    setResponse(null);
    const startTime = Date.now();

    try {
      let res;
      if (method === "GET" || method === "DELETE") {
        res = await api({
          method: method as "GET" | "DELETE",
          url: path,
        });
      } else {
        let parsedBody: unknown = undefined;
        if (body.trim()) {
          try {
            parsedBody = JSON.parse(body);
          } catch {
            setResponse({
              statusCode: 0,
              data: null,
              latencyMs: 0,
              requestId: "",
              fromCache: false,
              error: "Invalid JSON body",
            });
            setLoading(false);
            return;
          }
        }
        res = await api({
          method: method as "POST" | "PUT" | "PATCH",
          url: path,
          data: parsedBody,
        });
      }

      const elapsed = Date.now() - startTime;
      setResponse({
        statusCode: res.status,
        data: res.data,
        latencyMs: elapsed,
        requestId: res.headers?.["x-request-id"] ?? "n/a",
        fromCache: false,
      });
    } catch (err: unknown) {
      const error = err as { response?: { status: number; data: unknown }; message: string };
      setResponse({
        statusCode: error.response?.status ?? 0,
        data: error.response?.data ?? null,
        latencyMs: Date.now() - startTime,
        requestId: "error",
        fromCache: false,
        error: error.message,
      });
    } finally {
      setLoading(false);
    }
  }, [method, path, body]);

  const applyPreset = (preset: PresetEndpoint) => {
    setMethod(preset.method);
    setPath(preset.path);
    setBody(preset.body ?? "");
  };

  const methods: HttpMethod[] = ["GET", "POST", "PUT", "DELETE", "PATCH"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            eBay SDK Playground
          </h1>
          <p className="text-[var(--text-secondary)] mt-1">
            Prueba los endpoints del SDK de eBay en tiempo real
          </p>
        </div>
        <Badge variant={response ? (response.error ? "error" : "success") : "default"}>
          {response ? (response.error ? "Error" : "OK") : "Listo"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column — Request Builder */}
        <div className="xl:col-span-1 space-y-4">
          {/* Quick Presets */}
          <GlassCard className="overflow-hidden">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Endpoints Rapidos</h3>
            <div className="space-y-1">
              {Object.entries(PRESETS).map(([group, endpoints]) => (
                <div key={group} className="mb-2">
                  <button
                    onClick={() => setActiveGroup(group)}
                    className={`w-full text-left px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                      activeGroup === group
                        ? "bg-[var(--accent-secondary)]/20 text-[var(--accent-secondary)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                    }`}
                  >
                    {group}
                  </button>
                  {activeGroup === group && (
                    <div className="ml-2 mt-1 space-y-1 animate-fade-in">
                      {endpoints.map((ep) => (
                        <button
                          key={ep.label}
                          onClick={() => applyPreset(ep)}
                          className="w-full text-left px-3 py-1.5 text-xs rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-all flex items-center gap-2"
                        >
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${METHOD_COLORS[ep.method]}`}>
                            {ep.method}
                          </span>
                          {ep.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Request Config */}
          <GlassCard>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Configuracion de Request</h3>
            <div className="space-y-4">
              {/* Method Selector */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-2">
                  Metodo
                </label>
                <div className="flex gap-1.5">
                  {methods.map((m) => (
                    <button
                      key={m}
                      onClick={() => setMethod(m)}
                      className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg border transition-all ${
                        method === m
                          ? METHOD_COLORS[m] + " scale-105"
                          : "border-[var(--glass-border)] text-[var(--text-muted)] hover:border-[var(--glass-border-hover)]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Path */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-2">
                  Path
                </label>
                <input
                  type="text"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-lg text-sm text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent-secondary)] transition-colors"
                  placeholder="/integrations/ebay/status"
                />
              </div>

              {/* Body (only for POST/PUT/PATCH) */}
              {method !== "GET" && method !== "DELETE" && (
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-2">
                    Body (JSON)
                  </label>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-lg text-sm text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent-secondary)] transition-colors resize-y"
                    placeholder='{"key": "value"}'
                  />
                </div>
              )}

              {/* Execute */}
              <GlassButton
                onClick={executeRequest}
                disabled={loading || !path.trim()}
                className="w-full"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Ejecutando...
                  </span>
                ) : (
                  `Ejecutar ${method}`
                )}
              </GlassButton>
            </div>
          </GlassCard>
        </div>

        {/* Right Column — Response */}
        <div className="xl:col-span-2">
          <GlassCard className="min-h-[600px]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Respuesta</h3>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <LoadingState message="Ejecutando request..." />
              </div>
            ) : response ? (
              <div className="space-y-4">
                {/* Response Metadata */}
                <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[var(--glass-border)]">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
                    response.statusCode >= 200 && response.statusCode < 300
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                      : response.statusCode >= 400
                      ? "bg-red-500/20 text-red-400 border-red-500/30"
                      : "bg-amber-500/20 text-amber-400 border-amber-500/30"
                  }`}>
                    {response.statusCode || "ERR"}
                  </span>

                  <div className="text-xs text-[var(--text-muted)] space-x-4">
                    <span>Latencia: <strong className="text-[var(--text-primary)]">{response.latencyMs}ms</strong></span>
                    <span>Cache: <strong className={response.fromCache ? "text-emerald-400" : "text-[var(--text-primary)]"}>{response.fromCache ? "HIT" : "MISS"}</strong></span>
                    <span>Request ID: <span className="font-mono">{response.requestId.substring(0, 8)}...</span></span>
                  </div>
                </div>

                {/* Error */}
                {response.error && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                    <p className="text-sm text-red-400 font-medium">Error de conexion</p>
                    <p className="text-xs text-red-400/70 mt-1 font-mono">{response.error}</p>
                  </div>
                )}

                {/* Response Body */}
                <div className="relative">
                  <pre className="p-4 rounded-lg bg-[var(--bg-primary)] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] font-mono overflow-auto max-h-[450px] whitespace-pre-wrap break-words">
                    {JSON.stringify(response.data, null, 2)}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-20 text-[var(--text-muted)]">
                <div className="text-center">
                  <div className="text-4xl mb-3">🔌</div>
                  <p className="text-sm">Selecciona un endpoint o configura tu request</p>
                  <p className="text-xs mt-1">Los resultados apareceran aqui</p>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}