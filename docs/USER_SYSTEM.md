# Sistema de Usuarios

## Modelo de Datos

### User (24 campos)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| email | String (unique) | Email del usuario |
| username | String? (unique) | Nombre público único |
| passwordHash | String | Hash bcrypt (12 rounds) |
| firstName | String | Nombre |
| lastName | String | Apellido |
| phone | String? | Teléfono |
| avatarUrl | String? | URL del avatar |
| status | UserStatus | ACTIVE/INACTIVE/BLOCKED/PENDING_VERIFICATION |
| isActive | Boolean | Compatibilidad con Sprint 1.2 |
| emailVerified | Boolean | Email verificado |
| lastLoginAt | DateTime? | Último acceso exitoso |
| deletedAt | DateTime? | Soft delete |
| metadata | JSON | Datos adicionales |
| roleId | String | FK a Role |
| createdAt | DateTime | Fecha de creación |
| updatedAt | DateTime | Fecha de actualización |

### Relaciones del Usuario

| Relación | Tipo | Descripción |
|----------|------|-------------|
| role | Many-to-One | Rol del usuario |
| oauthAccounts | One-to-Many | Cuentas OAuth vinculadas |
| addresses | One-to-Many | Direcciones de envío |
| orders | One-to-Many | Pedidos realizados |
| cartItems | One-to-Many | Items en el carrito |
| reviews | One-to-Many | Reseñas escritas |
| auditLogs | One-to-Many | Registros de auditoría |
| systemLogs | One-to-Many | Logs del sistema |
| sessions | One-to-Many | Sesiones activas |
| verificationTokens | One-to-Many | Tokens de verificación |
| passwordResetTokens | One-to-Many | Tokens de reset |

### UserSession

| Campo | Tipo | Descripción |
|-------|------|-------------|
| token | String (unique) | Identificador de sesión |
| device | String? | Dispositivo detectado |
| ipAddress | String? | IP de conexión |
| userAgent | String? | User-Agent completo |
| isActive | Boolean | Sesión vigente |
| expiresAt | DateTime | Fecha de expiración |
| lastActivity | DateTime? | Última actividad |

### VerificationToken

| Campo | Tipo | Descripción |
|-------|------|-------------|
| token | String (unique) | Token de verificación |
| type | String | Tipo (email_verification, etc.) |
| expiresAt | DateTime | Fecha de expiración (24h) |
| usedAt | DateTime? | Cuándo fue usado |

### PasswordResetToken

| Campo | Tipo | Descripción |
|-------|------|-------------|
| token | String (unique) | Token de reset |
| expiresAt | DateTime | Fecha de expiración (1h) |
| usedAt | DateTime? | Cuándo fue usado |
| ipAddress | String? | IP de la solicitud |
| userAgent | String? | User-Agent de la solicitud |

## API Endpoints

### Autenticación

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | /api/auth/register | Público | Registro |
| POST | /api/auth/login | Público | Login |
| POST | /api/auth/logout | JWT | Logout (cierra todas las sesiones) |
| POST | /api/auth/refresh | JWT | Renovar access token |
| GET | /api/auth/me | JWT | Perfil del usuario actual |
| PATCH | /api/auth/profile | JWT | Actualizar perfil propio |
| POST | /api/auth/change-password | JWT | Cambiar contraseña |
| POST | /api/auth/forgot-password | Público | Solicitar reset |
| POST | /api/auth/reset-password | Público | Ejecutar reset con token |
| POST | /api/auth/verify-email | Público | Verificar email |
| GET | /api/auth/sessions | JWT | Listar sesiones |
| POST | /api/auth/sessions/revoke-all | JWT | Cerrar todas las sesiones |
| POST | /api/auth/sessions/:id/revoke | JWT | Cerrar sesión específica |
| GET | /api/auth/google | Público | Iniciar Google OAuth |
| GET | /api/auth/google/callback | Público | Callback Google OAuth |

### Administración de Usuarios

| Método | Ruta | Permiso | Descripción |
|--------|------|---------|-------------|
| GET | /api/users | users.view_all | Listar usuarios (paginación, búsqueda) |
| GET | /api/users/stats | analytics.view | Estadísticas (total, por estado, recientes) |
| GET | /api/users/:id | users.view_own | Ver detalle de usuario |
| PATCH | /api/users/:id | users.update_own | Editar usuario |
| POST | /api/users/:id/block | users.manage | Bloquear usuario |
| POST | /api/users/:id/activate | users.manage | Activar usuario |
| DELETE | /api/users/:id | users.delete | Soft delete |
| GET | /api/users/:id/audit | audit.view | Historial de auditoría |
| GET | /api/users/:id/orders | users.view_own | Pedidos del usuario |
| GET | /api/users/:id/addresses | users.view_own | Direcciones del usuario |

## Frontend Pages

| Ruta | Descripción | Componentes |
|------|-------------|------------|
| /auth/login | Login con email/contraseña + Google | AuthCard, GlassInput, GoogleLoginButton |
| /auth/register | Registro con validación en tiempo real | AuthCard, GlassInput, GoogleLoginButton |
| /auth/forgot-password | Recuperación de contraseña | AuthCard, GlassInput |
| /profile | Perfil, edición, seguridad, sesiones | ProfileCard, SecurityCard, GlassCard |
| /admin/users | Gestión completa de usuarios (Admin) | DataTable, ModalGlass, Badge |
| /developer/users | Estadísticas y logs de autenticación | DashboardCard, DataTable |

## Componentes UI (Auth)

| Componente | Descripción |
|-----------|-------------|
| AuthCard | Contenedor glass con título y subtítulo para páginas de auth |
| GlassInput | Input con label, error, icono, estilo glass |
| GoogleLoginButton | Botón de "Continuar con Google" con logo SVG |
| ProfileCard | Tarjeta de perfil con avatar, nombre, estado, rol |
| SecurityCard | Formulario de cambio de contraseña con confirmación |