import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  status?: "healthy" | "warning" | "error" | "info";
  icon?: React.ReactNode;
  className?: string;
  trend?: { value: number; isPositive: boolean };
}

export function DashboardCard({
  title, value, subtitle, status, icon, className, trend,
}: DashboardCardProps) {
  const statusColors = {
    healthy: "bg-[var(--success)]",
    warning: "bg-[var(--warning)]",
    error: "bg-[var(--error)]",
    info: "bg-[var(--info)]",
  };

  return (
    <div className={cn("glass rounded-[var(--radius-lg)] p-5", className)}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm text-[var(--text-secondary)]">{title}</span>
        <div className="flex items-center gap-2">
          {status && (
            <span className={cn("w-2.5 h-2.5 rounded-full", statusColors[status])} />
          )}
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="flex items-center gap-2">
        {subtitle && <span className="text-sm text-[var(--text-muted)]">{subtitle}</span>}
        {trend && (
          <span className={cn("text-sm font-medium", trend.isPositive ? "text-[var(--success)]" : "text-[var(--error)]")}>
            {trend.isPositive ? "+" : ""}{trend.value}%
          </span>
        )}
      </div>
    </div>
  );
}
