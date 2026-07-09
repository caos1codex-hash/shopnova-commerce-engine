"use client";

import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: "online" | "offline" | "warning" | "error";
  pulse?: boolean;
  size?: "sm" | "md";
  label?: string;
}

const colorMap = {
  online: "bg-[var(--success)]",
  offline: "bg-[var(--text-muted)]",
  warning: "bg-[var(--warning)]",
  error: "bg-[var(--error)]",
};

export function StatusDot({ status, pulse = true, size = "sm", label }: StatusDotProps) {
  const dotSize = size === "sm" ? "w-2 h-2" : "w-3 h-3";

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("relative flex", dotSize)}>
        {pulse && <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", colorMap[status])} />}
        <span className={cn("relative inline-flex rounded-full", dotSize, colorMap[status])} />
      </span>
      {label && <span className="text-xs text-[var(--text-secondary)]">{label}</span>}
    </span>
  );
}
