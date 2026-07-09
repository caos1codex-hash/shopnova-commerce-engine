export function Footer() {
  return (
    <footer className="border-t border-[var(--glass-border)] py-8 px-6 mt-auto relative z-10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm text-[var(--text-muted)]">
          ShopNova Commerce Engine v1.0.0
        </p>
        <p className="text-sm text-[var(--text-muted)]">
          Built with NestJS, Next.js, PostgreSQL & Docker
        </p>
      </div>
    </footer>
  );
}
