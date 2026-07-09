export default function RegisterPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="glass rounded-[var(--radius-xl)] p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 gradient-text">Crear Cuenta</h1>
        <form className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Nombre</label>
              <input type="text" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Apellido</label>
              <input type="text" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Email</label>
            <input type="email" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Contrasena</label>
            <input type="password" className="w-full px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-white font-medium hover:bg-[var(--accent-primary-hover)] transition-colors">
            Registrarse
          </button>
        </form>
      </div>
    </div>
  );
}
