export default function ProductsPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-8 gradient-text">Productos</h1>
      <div className="glass rounded-[var(--radius-lg)] p-10 text-center text-[var(--text-secondary)]">
        <p>La API de productos esta disponible en /api/products</p>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Los productos se cargan dinamicamente desde el backend NestJS
        </p>
      </div>
    </div>
  );
}
