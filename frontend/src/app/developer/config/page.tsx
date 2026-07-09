"use client";

import { useEffect, useState } from "react";
import { GlassCard, LoadingState, GlassButton, Badge } from "@/components/ui";
import api from "@/lib/api";

interface PermissionModule {
  module: string;
  _count: { name: number };
}

export default function DeveloperConfigPage() {
  const [modules, setModules] = useState<PermissionModule[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [modulesRes, rolesRes] = await Promise.all([
          api.get("/rbac/permissions/modules"),
          api.get("/rbac/roles"),
        ]);
        setModules(modulesRes.data?.data || []);
        setRoles(rolesRes.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingState message="Cargando configuracion..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Configuracion Avanzada</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Modulos, roles y permisos del sistema
        </p>
      </div>

      {/* Permission Modules */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Modulos de Permisos</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {modules.map((mod) => (
            <div
              key={mod.module}
              className="p-3 rounded-xl bg-white/[0.02] border border-[var(--glass-border)] hover:border-[var(--accent-secondary)]/30 transition-all"
            >
              <p className="text-sm font-medium capitalize">{mod.module}</p>
              <p className="text-xs text-[var(--text-muted)]">{mod._count.name} permisos</p>
            </div>
          ))}
        </div>
      </div>

      {/* Roles */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Roles del Sistema</h2>
        <div className="space-y-3">
          {roles.map((role: any) => (
            <div
              key={role.id}
              className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-[var(--glass-border)]"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium">{role.name}</h3>
                  {role.isSystem && <Badge variant="info">sistema</Badge>}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{role.description}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">{role.permissions?.length ?? 0}</p>
                <p className="text-xs text-[var(--text-muted)]">permisos</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Info */}
      <div className="glass rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Informacion del Sistema</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Framework</span>
            <span>NestJS 11 + Next.js 15</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Base de Datos</span>
            <span>PostgreSQL 16</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">ORM</span>
            <span>Prisma 6</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Cache</span>
            <span>Redis 7</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">Sprint</span>
            <span>1.2</span>
          </div>
          <div className="flex justify-between p-3 rounded-lg bg-white/[0.02]">
            <span className="text-[var(--text-muted)]">RBAC</span>
            <span>{modules.reduce((a, m) => a + m._count.name, 0)} permisos, {roles.length} roles</span>
          </div>
        </div>
      </div>
    </div>
  );
}
