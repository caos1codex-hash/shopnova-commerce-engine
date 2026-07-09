"use client";

import { GlassButton } from "@/components/ui";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Usuarios</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Gestion de usuarios y roles
        </p>
      </div>

      <div className="glass rounded-xl p-12 text-center">
        <p className="text-4xl mb-3">👥</p>
        <h2 className="text-lg font-semibold mb-1">Gestion de Usuarios</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
          El modulo completo de usuarios se implementara en el siguiente sprint.
          Aqui podras ver, editar roles y administrar todos los usuarios.
        </p>
      </div>
    </div>
  );
}
