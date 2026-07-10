import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
}

export function GlassCard({ children, className, hover = false, glow = false }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass rounded-[var(--radius-lg)] p-6 transition-all duration-[var(--transition-normal)]",
        hover && "glass-hover cursor-pointer",
        glow && "animate-pulse-glow",
        className
      )}
    >
      {children}
    </div>
  );
}
