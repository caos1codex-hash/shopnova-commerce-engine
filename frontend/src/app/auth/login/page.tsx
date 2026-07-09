export default function LoginPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="glass rounded-[var(--radius-xl)] p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 gradient-text">Iniciar Sesion</h1>
        <form className="space-y-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Email</label>
            <input type="email" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" placeholder="tu@email.com" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Contrasena</label>
            <input type="password" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" placeholder="********" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-white font-medium hover:bg-[var(--accent-primary-hover)] transition-colors">
            Ingresar
          </button>
        </form>
      </div>
    </div>
  );
}
