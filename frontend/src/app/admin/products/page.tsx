"use client";

import { LoadingState, GlassButton } from "@/components/ui";

export default function AdminProductsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Productos</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            Gestion del catalogo de productos
          </p>
        </div>
        <GlassButton> Nuevo Producto</GlassButton>
      </div>

      <div className="glass rounded-xl p-12 text-center">
        <p className="text-4xl mb-3">📦</p>
        <h2 className="text-lg font-semibold mb-1">Gestion de Productos</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
          El modulo completo de productos se implementara en el siguiente sprint.
          Aqui podras crear, editar y gestionar todo tu catalogo.
        </p>
      </div>
    </div>
  );
}
