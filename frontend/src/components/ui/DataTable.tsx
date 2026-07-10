"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  total?: number;
  page?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  onSort?: (key: string, order: "asc" | "desc") => void;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  emptyMessage?: string;
  loading?: boolean;
  selectable?: boolean;
  onSelectionChange?: (ids: string[]) => void;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  total = 0,
  page = 1,
  limit = 20,
  onPageChange,
  onSort,
  sortBy,
  sortOrder,
  emptyMessage = "No hay datos disponibles",
  loading = false,
  selectable = false,
  onSelectionChange,
}: DataTableProps<T>) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const totalPages = Math.ceil(total / limit);

  const toggleAll = () => {
    if (selected.size === data.length) {
      setSelected(new Set());
      onSelectionChange?.([]);
    } else {
      const ids = data.map((row) => row.id);
      setSelected(new Set(ids));
      onSelectionChange?.(ids);
    }
  };

  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
    onSelectionChange?.(Array.from(next));
  };

  return (
    <div className="w-full overflow-x-auto" role="table">
      <div className="glass rounded-xl overflow-hidden">
        {/* Header */}
        <div className="grid gap-0" style={{ gridTemplateColumns: selectable ? "40px " + columns.map(() => "1fr").join(" ") : columns.map(() => "1fr").join(" ") }}>
          {selectable && (
            <div className="p-3 border-b border-[var(--glass-border)]" role="columnheader">
              <input
                type="checkbox"
                checked={data.length > 0 && selected.size === data.length}
                onChange={toggleAll}
                className="rounded accent-[var(--accent-primary)]"
                aria-label="Select all rows"
              />
            </div>
          )}
          {columns.map((col) => (
            <button
              key={col.key}
              onClick={() => onSort?.(col.key, sortOrder === "asc" ? "desc" : "asc")}
              aria-sort={sortBy === col.key ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
              role="columnheader"
              className={cn(
                "p-3 text-left text-xs font-semibold uppercase tracking-wider",
                "text-[var(--text-muted)] border-b border-[var(--glass-border)]",
                "hover:text-[var(--text-primary)] transition-colors text-left",
                col.className
              )}
            >
              <span className="flex items-center gap-1">
                {col.label}
                {sortBy === col.key && (
                  <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                )}
              </span>
            </button>
          ))}
        </div>

        {/* Body */}
        {loading ? (
          <div className="p-12 text-center text-[var(--text-muted)]">
            <div className="inline-block w-6 h-6 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-sm">Cargando...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-muted)]">
            <p className="text-sm">{emptyMessage}</p>
          </div>
        ) : (
          <div>
            {data.map((row, i) => (
              <div
                key={row.id || i}
                className="grid gap-0 hover:bg-white/[0.02] transition-colors"
                role="row"
                style={{ gridTemplateColumns: selectable ? "40px " + columns.map(() => "1fr").join(" ") : columns.map(() => "1fr").join(" ") }}
              >
                {selectable && (
                  <div className="p-3 border-b border-[var(--glass-border)]/50">
                    <input
                      type="checkbox"
                      checked={selected.has(row.id)}
                      onChange={() => toggleRow(row.id)}
                      className="rounded accent-[var(--accent-primary)]"
                      aria-label={`Select row ${i + 1}`}
                    />
                  </div>
                )}
                {columns.map((col) => (
                  <div
                    key={col.key}
                    role="gridcell"
                    className={cn(
                      "p-3 text-sm border-b border-[var(--glass-border)]/50 text-[var(--text-secondary)]",
                      col.className
                    )}
                  >
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? "")}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-[var(--glass-border)]">
            <span className="text-xs text-[var(--text-muted)]">
              {total} registros - Pagina {page} de {totalPages}
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => onPageChange?.(page - 1)}
                disabled={page <= 1}
                className="px-3 py-1.5 text-xs rounded-lg glass glass-hover disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Anterior
              </button>
              <button
                onClick={() => onPageChange?.(page + 1)}
                disabled={page >= totalPages}
                className="px-3 py-1.5 text-xs rounded-lg glass glass-hover disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}