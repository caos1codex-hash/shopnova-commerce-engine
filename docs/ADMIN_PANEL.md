# Panel de Administración

## Acceso

- **URL**: `/admin`
- **Roles permitidos**: ADMIN, DEVELOPER
- **Redirección**: Si no está autenticado o no tiene rol permitido, redirige a `/auth/login`

## Estructura

```
/admin
├── layout.tsx           # Layout con GlassSidebar + verificación de rol
├── page.tsx             # Dashboard administrativo
├── products/page.tsx    # Gestión de productos (skeleton)
├── orders/page.tsx      # Gestión de pedidos (skeleton)
├── users/page.tsx       # Gestión de usuarios (skeleton)
└── settings/page.tsx    # Configuración comercial completa
```

## Dashboard (`/admin`)

Vista general del comercio con:
- **4 tarjetas de estadísticas**: Productos, Pedidos, Usuarios, Ingresos
- **Pedidos recientes**: Lista de los últimos 5 pedidos con estado
- **Acciones rápidas**: Enlaces directos a secciones clave

## Configuración (`/admin/settings`)

La configuración comercial se gestiona completamente desde la base de datos. No hay valores hardcodeados.

### Grupos de Configuración

| Grupo | Color | Configuraciones |
|-------|-------|-----------------|
| General | Violeta | Nombre, descripción, logo, idioma, zona horaria |
| Comercio | Cyan | Moneda, margen, modo de precio |
| Impuestos | Amarillo | Tasa por defecto, incluido en precio, activo |
| Envíos | Azul | Costo base, envío gratis, activo |
| Pagos | Verde | Stripe, métodos activos, claves |
| Integraciones | Naranja | eBay sandbox, Google OAuth |
| Apariencia | Púrpura | Tema, colores primario/acento, reducir motion |
| Sistema | Rojo | Mantenimiento, cache, retención logs, intentos login |

### Funcionalidades
- Navegación por grupos en panel lateral
- Edición inline con detección de cambios
- Guardado individual o masivo
- Indicador visual de campos modificados
- Badge "público" para settings visibles en el storefront

## Componentes Utilizados

- `GlassSidebar` - Barra lateral glassmorphism colapsable
- `DashboardCard` - Tarjeta de estadística con indicador de tendencia
- `GlassButton` - Botón con 5 variantes
- `LoadingState` - Estado de carga animado
- `StatusDot` - Indicador de estado con pulse

## Diseño Liquid Glass

- Dark mode por defecto
- Glassmorphism con backdrop-blur
- Bordes suaves (border-radius 12-16px)
- Sombras dinámicas
- Animaciones `fadeIn` y `slideIn`
- Responsive completo (mobile: sidebar overlay, desktop: fixed)
- Soporte `prefers-reduced-motion` (reduce blur y animaciones)