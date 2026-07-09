# Sistema de Autenticación y Seguridad

## Arquitectura General

ShopNova implementa un sistema de autenticación profesional con JWT, OAuth, verificación de email y recuperación de contraseña. Toda acción sensible queda registrada en audit logs.

## Flujo de Autenticación

### Registro (`POST /api/auth/register`)
1. Validación de DTO (email único, username único, password con complejidad mínima)
2. Hash de contraseña con bcrypt (12 rounds)
3. Creación de usuario con estado `PENDING_VERIFICATION`
4. Generación de VerificationToken (expira en 24h)
5. Asignación automática de rol CLIENT
6. Auditoría: `USER_REGISTER`
7. Respuesta con access token + refresh token + permisos

### Login (`POST /api/auth/login`)
1. Búsqueda de usuario por email
2. Validación de estado (BLOCKED → rechaza, INACTIVE → rechaza)
3. Comparación bcrypt de contraseña
4. Si falla: auditoría `LOGIN_FAILED` + SystemLog SECURITY
5. Si exita: actualización de `lastLoginAt`, creación de UserSession
6. Auditoría: `USER_LOGIN` con sessionId y device
7. Respuesta con tokens

### Refresh Token (`POST /api/auth/refresh`)
1. Validación de access token (JwtAuthGuard)
2. Búsqueda de usuario activo
3. Limpieza de sesiones expiradas
4. Generación de nuevos tokens

### Logout (`POST /api/auth/logout`)
1. Desactivación de todas las sesiones del usuario
2. Auditoría: `USER_LOGOUT`

### Google OAuth (`GET /api/auth/google`)
1. Redirección a Google con scope email+profile
2. Callback: validación de identidad Google
3. Si usuario existe: actualizar OAuthAccount
4. Si usuario nuevo: crear con password random, emailVerified=true, status=ACTIVE
5. Auditoría: `GOOGLE_OAUTH_REGISTER` o `GOOGLE_OAUTH_LOGIN`

### Verificación de Email (`POST /api/auth/verify-email`)
1. Búsqueda de VerificationToken por token
2. Validación: no usado, no expirado
3. Actualización: emailVerified=true, status=ACTIVE
4. Marcar token como usado
5. Auditoría: `EMAIL_VERIFIED`

### Recuperación de Contraseña
**Solicitud** (`POST /api/auth/forgot-password`):
- No revela si el email existe (seguridad)
- Genera PasswordResetToken (expira en 1h)
- Auditoría: `PASSWORD_RESET_REQUESTED`

**Reset** (`POST /api/auth/reset-password`):
- Validación del token
- Hash de nueva contraseña
- Invalidación de todas las sesiones
- Marcar token como usado
- Auditoría: `PASSWORD_RESET_COMPLETED`

## Cambio de Contraseña (`POST /api/auth/change-password`)
- Verificación de contraseña actual
- Hash de nueva contraseña con bcrypt (12 rounds)
- **Invalidación de todas las sesiones activas** (incluida la actual)
- El usuario debe volver a iniciar sesión
- Auditoría: `CHANGE_PASSWORD`

## JWT Configuration

| Token | Duración | Secreto | Uso |
|-------|----------|--------|-----|
| Access Token | 24h (configurable) | `jwt.secret` | Autenticación de requests |
| Refresh Token | 7d (configurable) | `jwt.refreshSecret` | Renovación de access token |

Los tokens contienen: `sub` (userId), `email`, `role` (nombre del rol).

## Sesiones de Usuario (UserSession)

Cada login exitoso crea un registro en `user_sessions`:
- Token UUID único
- Device detectado del User-Agent
- IP address
- Fecha de expiración
- lastActivity actualizable
- isActive para revocación

### Endpoints de Sesiones
- `GET /api/auth/sessions` - Listar sesiones del usuario actual
- `POST /api/auth/sessions/revoke-all` - Cerrar todas excepto actual
- `POST /api/auth/sessions/:id/revoke` - Cerrar sesión específica

## Estados de Usuario (UserStatus)

| Estado | Descripción | Puede login? |
|--------|-------------|-------------|
| ACTIVE | Usuario normal activo | Si |
| INACTIVE | Cuenta desactivada (soft delete) | No |
| BLOCKED | Bloqueado por administración | No |
| PENDING_VERIFICATION | Esperando verificación de email | Si (pero marcará) |

## Validación de Contraseñas

Requisitos mínimos:
- Mínimo 8 caracteres
- Al menos una letra mayúscula
- Al menos una letra minúscula
- Al menos un dígito

Regex: `(?=.*[a-z])(?=.*[A-Z])(?=.*\d)`

## Modelo de Datos

### Nuevas Tablas (Sprint 1.3)

**user_sessions**: Sesiones activas por usuario
**verification_tokens**: Tokens de verificación de email (24h)
**password_reset_tokens**: Tokens de recuperación (1h)

### Campos Agregados a User

| Campo | Tipo | Descripción |
|-------|------|-------------|
| username | String? (unique) | Nombre de usuario público |
| status | UserStatus (enum) | ACTIVE/INACTIVE/BLOCKED/PENDING_VERIFICATION |
| deletedAt | DateTime? | Para soft delete |

## Seguridad Implementada

- Hash bcrypt con 12 rounds
- JWT con secrets separados para access/refresh
- Rate limiting vía ThrottlerGuard (100 req/60s global)
- Auditoría de todos los eventos de autenticación
- SystemLog SECURITY para login fallidos
- Tokens de un solo uso (verificación, reset)
- Expiración de tokens
- Revocación de sesiones
- Separación ADMIN/DEVELOPER (no se puede bloquear developers)