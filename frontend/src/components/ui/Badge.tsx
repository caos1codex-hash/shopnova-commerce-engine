import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "info";
  className?: string;
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  const variants = {
    default: "bg-[var(--glass-bg-hover)] text-[var(--text-secondary)] border-[var(--glass-border)]",
    success: "bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/20",
    warning: "bg-[var(--warning)]/10 text-[var(--warning)] border-[var(--warning)]/20",
    error: "bg-[var(--error)]/10 text-[var(--error)] border-[var(--error)]/20",
    info: "bg-[var(--info)]/10 text-[var(--info)] border-[var(--info)]/20",
  };

  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-[var(--radius-full)] text-xs font-medium border", variants[variant], className)}>
      {children}
    </span>
  );
}
