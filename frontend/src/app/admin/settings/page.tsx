"use client";

import { useEffect, useState, useCallback } from "react";
import { GlassCard, LoadingState, GlassButton, Badge } from "@/components/ui";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

interface SettingItem {
  id: string;
  key: string;
  value: string;
  type: string;
  group: string;
  label: string;
  description?: string;
  isPublic: boolean;
}

const GROUP_LABELS: Record<string, string> = {
  general: "General",
  commerce: "Comercio",
  tax: "Impuestos",
  shipping: "Envios",
  payment: "Pagos",
  integrations: "Integraciones",
  appearance: "Apariencia",
  system: "Sistema",
};

const GROUP_COLORS: Record<string, string> = {
  general: "var(--accent-primary)",
  commerce: "var(--accent-secondary)",
  tax: "var(--warning)",
  shipping: "var(--info)",
  payment: "var(--success)",
  integrations: "#e17055",
  appearance: "#a29bfe",
  system: "var(--error)",
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeGroup, setActiveGroup] = useState<string>("general");
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get("/settings");
      setSettings(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const groups = [...new Set(settings.map(s => s.group))];
  const filteredSettings = settings.filter(s => s.group === activeGroup);

  const handleSave = async (key: string) => {
    if (!editedValues[key]) return;
    setSaving(true);
    setMessage(null);
    try {
      await api.put(`/settings/${key}`, { value: editedValues[key] });
      setMessage({ type: "success", text: `"${key}" actualizado correctamente` });
      setEditedValues(prev => { const n = { ...prev }; delete n[key]; return n; });
      fetchSettings();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setMessage({ type: "error", text: axiosErr.response?.data?.message || "Error al guardar" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    if (Object.keys(editedValues).length === 0) return;
    setSaving(true);
    setMessage(null);
    try {
      const items = Object.entries(editedValues).map(([key, value]) => ({ key, value }));
      await api.post("/settings/bulk", { settings: items });
      setMessage({ type: "success", text: `${items.length} configuraciones actualizadas` });
      setEditedValues({});
      fetchSettings();
    } catch (err: unknown) {
      setMessage({ type: "error", text: "Error al guardar configuraciones" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Cargando configuracion..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Configuracion</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            Toda la configuracion comercial vive en la base de datos
          </p>
        </div>
        <GlassButton onClick={handleSaveAll} disabled={saving || Object.keys(editedValues).length === 0}>
          {saving ? "Guardando..." : `Guardar Cambios (${Object.keys(editedValues).length})`}
        </GlassButton>
      </div>

      {message && (
        <div className={cn(
          "p-3 rounded-xl text-sm",
          message.type === "success" ? "bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/20" :
          "bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20"
        )}>
          {message.text}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Group Nav */}
        <div className="lg:w-48 flex-shrink-0">
          <div className="glass rounded-xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {groups.map(group => (
              <button
                key={group}
                onClick={() => setActiveGroup(group)}
                className={cn(
                  "px-3 py-2 rounded-lg text-sm text-left whitespace-nowrap transition-all",
                  activeGroup === group
                    ? "bg-white/10 text-white font-medium"
                    : "text-[var(--text-secondary)] hover:bg-white/5 hover:text-white"
                )}
              >
                <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: GROUP_COLORS[group] }} />
                {GROUP_LABELS[group] || group}
              </button>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="flex-1 space-y-4">
          {filteredSettings.map((setting) => (
            <div key={setting.id} className="glass rounded-xl p-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium">{setting.label}</h3>
                    {setting.isPublic && <Badge variant="info">publico</Badge>}
                    {editedValues[setting.key] && <Badge variant="warning">modificado</Badge>}
                  </div>
                  {setting.description && (
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{setting.description}</p>
                  )}
                  <p className="text-xs text-[var(--text-muted)] mt-1 font-mono">{setting.key}</p>
                </div>
                <div className="flex items-end gap-2">
                  <div className="w-48">
                    {setting.type === "BOOLEAN" ? (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editedValues[setting.key] !== undefined ? editedValues[setting.key] === "true" : setting.value === "true"}
                          onChange={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: String(e.target.checked) }))}
                          className="rounded accent-[var(--accent-primary)]"
                        />
                        <span className="text-sm">{editedValues[setting.key] !== undefined ? editedValues[setting.key] === "true" ? "Si" : "No" : setting.value === "true" ? "Si" : "No"}</span>
                      </label>
                    ) : setting.type === "NUMBER" ? (
                      <input
                        type="number"
                        defaultValue={setting.value}
                        onBlur={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                        step="any"
                      />
                    ) : setting.type === "JSON" ? (
                      <textarea
                        defaultValue={setting.value}
                        onBlur={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--glass-border)] text-sm text-white font-mono focus:outline-none focus:border-[var(--accent-primary)] resize-none"
                      />
                    ) : (
                      <input
                        type="text"
                        defaultValue={setting.value}
                        onBlur={(e) => setEditedValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    )}
                  </div>
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave(setting.key)}
                    disabled={!editedValues[setting.key]}
                  >
                    OK
                  </GlassButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
