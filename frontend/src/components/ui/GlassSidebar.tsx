"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface SidebarItem {
  label: string;
  href: string;
  icon: string;
  badge?: string;
}

interface GlassSidebarProps {
  items: SidebarItem[];
  title: string;
  subtitle?: string;
  accentColor?: string;
  bottomItems?: SidebarItem[];
}

export function GlassSidebar({
  items,
  title,
  subtitle,
  accentColor = "var(--accent-primary)",
  bottomItems = [],
}: GlassSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const renderNav = (navItems: SidebarItem[]) => (
    <nav className="flex flex-col gap-1 flex-1">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
            "hover:bg-white/5 hover:text-white",
            isActive(item.href)
              ? "text-white"
              : "text-[var(--text-secondary)]"
          )}
          style={
            isActive(item.href)
              ? {
                  background: `linear-gradient(135deg, ${accentColor}20, transparent)`,
                  borderLeft: `3px solid ${accentColor}`,
                }
              : { borderLeft: "3px solid transparent" }
          }
        >
          <span className="text-lg">{item.icon}</span>
          {!collapsed && (
            <>
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: `${accentColor}30`, color: accentColor }}
                >
                  {item.badge}
                </span>
              )}
            </>
          )}
        </Link>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl glass"
        aria-label="Toggle menu"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {mobileOpen ? (
            <path d="M18 6L6 18M6 6l12 12" />
          ) : (
            <path d="M3 12h18M3 6h18M3 18h18" />
          )}
        </svg>
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full z-40 flex flex-col",
          "bg-[var(--bg-secondary)]/80 backdrop-blur-xl border-r border-[var(--glass-border)]",
          "transition-all duration-300",
          collapsed ? "w-[72px]" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="p-5 border-b border-[var(--glass-border)]">
          <div className="flex items-center justify-between">
            {!collapsed && (
              <div className="animate-fade-in">
                <h2 className="text-lg font-bold gradient-text">{title}</h2>
                {subtitle && (
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
                )}
              </div>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              aria-label="Collapse sidebar"
            >
              <svg
                width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                className={cn("transition-transform", collapsed && "rotate-180")}
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto p-3 py-4">{renderNav(items)}</div>

        {/* Bottom nav */}
        {bottomItems.length > 0 && (
          <div className="p-3 pt-0 border-t border-[var(--glass-border)]">
            {renderNav(bottomItems)}
          </div>
        )}

        {/* Collapse btn mobile */}
        <div className="lg:hidden p-3 border-t border-[var(--glass-border)]">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full p-2 rounded-lg text-xs text-[var(--text-muted)] hover:bg-white/5 text-center"
          >
            {collapsed ? "Expandir" : "Colapsar"}
          </button>
        </div>
      </aside>
    </>
  );
}
