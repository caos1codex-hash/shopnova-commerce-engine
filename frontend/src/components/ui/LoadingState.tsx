"use client";

import { cn } from "@/lib/utils";

interface LoadingStateProps {
  message?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function LoadingState({
  message = "Cargando...",
  size = "md",
  className,
}: LoadingStateProps) {
  const sizeMap = { sm: "w-4 h-4 border-2", md: "w-8 h-8 border-[3px]", lg: "w-12 h-12 border-4" };

  return (
    <div className={cn("flex flex-col items-center justify-center py-12 gap-3", className)}>
      <div
        className={cn(
          "border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin",
          sizeMap[size]
        )}
      />
      <p className="text-sm text-[var(--text-muted)] animate-pulse">{message}</p>
    </div>
  );
}
