# Sistema de Permisos y Roles (RBAC)

## Arquitectura

ShopNova implementa un sistema RBAC (Role-Based Access Control) profesional con permisos granulares. Toda la configuración de permisos reside en la base de datos, no en código duro.

## Modelos de Datos

### Role
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| name | String (unique) | Nombre del rol (CLIENT, ADMIN, DEVELOPER) |
| description | String? | Descripción del rol |
| isSystem | Boolean | Los roles del sistema no se pueden eliminar |
| permissions | RolePermission[] | Permisos asignados vía tabla pivote |

### Permission
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| name | String (unique) | Nombre del permiso (e.g., `products.create`) |
| description | String? | Descripción legible |
| module | String | Módulo al que pertenece (products, orders, users...) |

### RolePermission (Tabla Pivote)
| Campo | Tipo | Descripción |
|-------|------|-------------|
| roleId | UUID | Referencia al rol |
| permissionId | UUID | Referencia al permiso |

La relación es many-to-many con constraint `@@unique([roleId, permissionId])`.

## Roles del Sistema

### CLIENT (8 permisos)
- `products.view` - Ver productos
- `categories.view` - Ver categorías
- `orders.view_own` - Ver sus propios pedidos
- `orders.create` - Crear pedidos
- `users.view_own` - Ver su perfil
- `users.update_own` - Actualizar su perfil
- `cart.manage_own` - Gestionar su carrito
- `reviews.write_own` - Escribir reseñas

### ADMIN (21 permisos)
Todos los permisos de CLIENT más:
- Gestión completa de productos (CRUD + imágenes)
- Gestión completa de categorías (CRUD)
- Gestión completa de pedidos (ver todos, actualizar estado)
- Gestión de usuarios (ver todos, administrar)
- Gestión de reseñas (administrar todas)
- Configuración (ver y actualizar settings)
- Integraciones (ver y gestionar)
- Analytics (ver estadísticas)
- Auditoría (ver logs)

### DEVELOPER (37 permisos)
Todos los permisos de ADMIN más:
- Eliminar usuarios
- Gestión completa de settings
- Gestión de roles y permisos (CRUD)
- Exportar audit logs
- Acceso completo al sistema (dashboard, logs, configuración, mantenimiento, backup, cache, diagnósticos)

## Uso en el Backend

### Decorador de Permisos
```typescript
@RequirePermissions('products.create', 'products.update')
@Post()
async createProduct(@Body() dto: CreateProductDto) { ... }
```

### Decorador de Roles
```typescript
@Roles('ADMIN', 'DEVELOPER')
@Get()
async findAll() { ... }
```

### PermissionsGuard
El `PermissionsGuard` verifica tanto roles como permisos:
1. Si se especifica `@Roles()`, verifica que el usuario tenga ese rol
2. Si se especifica `@RequirePermissions()`, consulta la tabla `role_permissions` para verificar que el rol del usuario tenga los permisos requeridos
3. Si no se especifica ninguno, permite el acceso

## Convención de Nombres de Permisos

Formato: `{modulo}.{accion}`

Módulos existentes:
- `products.*` - Gestión de productos
- `categories.*` - Gestión de categorías
- `orders.*` - Gestión de pedidos
- `users.*` - Gestión de usuarios
- `cart.*` - Carrito de compras
- `reviews.*` - Reseñas
- `settings.*` - Configuración
- `integrations.*` - Integraciones externas
- `analytics.*` - Estadísticas
- `rbac.*` - Roles y permisos
- `audit.*` - Logs de auditoría
- `system.*` - Funciones técnicas del sistema

## API Endpoints

### Roles
- `GET /api/rbac/roles` - Listar todos los roles con permisos
- `GET /api/rbac/roles/:id` - Obtener rol por ID
- `POST /api/rbac/roles` - Crear nuevo rol
- `PUT /api/rbac/roles/:id` - Actualizar rol
- `DELETE /api/rbac/roles/:id` - Eliminar rol (no system roles)
- `PUT /api/rbac/roles/:id/permissions` - Asignar permisos a rol

### Permisos
- `GET /api/rbac/permissions` - Listar todos los permisos
- `GET /api/rbac/permissions/modules` - Agrupar permisos por módulo
- `GET /api/rbac/permissions/:id` - Obtener permiso por ID
- `POST /api/rbac/permissions` - Crear nuevo permiso
- `DELETE /api/rbac/permissions/:id` - Eliminar permiso

### Usuario Actual
- `GET /api/rbac/me/permissions` - Obtener permisos del usuario autenticado

## Separación estricta ADMIN/DEVELOPER

Un ADMIN **NUNCA** puede acceder al panel de Developer (`/developer`), y viceversa el panel de Admin está restringido. La protección se aplica en dos capas:

1. **Frontend**: El layout verifica `user.role` antes de renderizar
2. **Backend**: Los endpoints de `system.*` requieren permisos que solo DEVELOPER tiene

## Respuesta de Autenticación

El login y register devuelven los permisos del usuario:
```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": {
    "id": "...",
    "email": "admin@shopnova.com",
    "role": "ADMIN",
    "permissions": ["products.view", "products.create", ...]
  }
}
```