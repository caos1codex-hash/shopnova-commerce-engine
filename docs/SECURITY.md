# Política de Seguridad

## Principios Fundamentales

1. **Never trust user input** - Toda entrada se valida con DTOs y class-validator
2. **Never store sensitive data unnecessarily** - Solo se almacena lo esencial
3. **Never expose private information** - Respuestas filtradas, mensajes genéricos en errores
4. **Defense in depth** - Múltiples capas de protección

## Contraseñas

- Almacenamiento: bcrypt con 12 rounds de salt
- Validación: mínimo 8 caracteres, mayúscula, minúscula, número
- Los tokens de verificación y reset se generan con `crypto.randomUUID()`
- Cambio de contraseña invalida TODAS las sesiones activas

## JWT

- Access token: corto plazo (24h por defecto)
- Refresh token: largo plazo (7d por defecto)
- Secrets separados para access y refresh
- Payload mínimo: solo `sub`, `email`, `role`
- El refresh token se devuelve pero también se crea un UserSession en BD

## Rate Limiting

- Global: 100 requests por 60 segundos (ThrottlerGuard)
- Aplica a todos los endpoints
- Configurable por endpoint en el futuro

## Auditoría

Cada acción sensible genera un registro en `audit_logs`:

| Acción | Cuándo |
|--------|--------|
| USER_REGISTER | Registro exitoso |
| USER_LOGIN | Login exitoso |
| LOGIN_FAILED | Intento fallido de login |
| USER_LOGOUT | Cierre de sesión |
| CHANGE_PASSWORD | Cambio de contraseña |
| PASSWORD_RESET_REQUESTED | Solicitud de recuperación |
| PASSWORD_RESET_COMPLETED | Reset completado |
| EMAIL_VERIFIED | Verificación de email |
| GOOGLE_OAUTH_REGISTER | Registro vía Google |
| GOOGLE_OAUTH_LOGIN | Login vía Google |
| BLOCK_USER | Admin bloquea usuario |
| ACTIVATE_USER | Admin activa usuario |
| SOFT_DELETE_USER | Soft delete |
| ADMIN_UPDATE_USER | Admin edita usuario |
| UPDATE_PROFILE | Usuario edita su perfil |
| UPDATE_SETTING | Cambio de configuración |

## Separación de Roles

- Un ADMIN **NUNCA** puede bloquear cuentas DEVELOPER
- Un ADMIN **NUNCA** puede acceder al panel Developer (`/developer`)
- Un DEVELOPER **NUNCA** puede acceder al panel Admin (`/admin`)
- La protección se aplica en backend (PermissionsGuard) y frontend (layout guards)

## Recuperación de Contraseña

- El endpoint `forgot-password` **no revela** si el email existe
- Token de reset expira en 1 hora
- Token de un solo uso (marcado como `usedAt`)
- Reset invalida todas las sesiones activas

## Verificación de Email

- Token generado al registrar, expira en 24h
- Marcar como usado tras verificación
- Estado del usuario pasa a ACTIVE automáticamente
- Login posible incluso sin verificar (pero estado muestra PENDING_VERIFICATION)

## Protección contra Ataques

- **Brute force**: Rate limiting global + bcrypt slow hash
- **SQL Injection**: Prisma ORM con parámetros tipados
- **XSS**: Next.js escapa por defecto, NestJS con ValidationPipe whitelist
- **CSRF**: JWT Bearer token (stateless, no cookies de sesión)
- **Mass assignment**: DTOs con `whitelist: true` y `forbidNonWhitelisted: true`

## Mejoras de Seguridad (Sprint 1.5)

### Helmet Middleware
- Se añadió `helmet` como middleware global en el backend
- Establece headers de seguridad HTTP: `X-Frame-Options`, `X-Content-Type-Options`,
  `Content-Security-Policy`, `Strict-Transport-Security`, entre otros
- Previene clickjacking, MIME sniffing y otras vulnerabilidades basadas en headers

### Rate Limiting en Auth Endpoints
- Los endpoints de autenticación (`/auth/login`, `/auth/register`, `/auth/forgot-password`)
  tienen rate limiting más estricto que el global (100 req/min)
- Esto mitiga ataques de fuerza bruta y abuso de formularios de recuperación

### Protección IDOR (Insecure Direct Object Reference)
- Rutas de órdenes (`/orders/my`) filtran por `userId` del token JWT — un usuario
  solo puede acceder a sus propias órdenes
- Rutas de administración verifican rol antes de exponer datos de otros usuarios
- Ningún endpoint acepta un `userId` arbitrario sin verificación de permisos

### Sanitización de Errores en Producción
- En `NODE_ENV=production` los filtros de excepción ocultan stack traces,
  detalles internos y mensajes de error de base de datos
- El cliente recibe respuestas genéricas de error sin filtrar información sensible

### Sin Secretos con Fallback
- `JWT_SECRET`, `JWT_REFRESH_SECRET` y `DATABASE_PASSWORD` son **obligatorios**
  en Docker Compose (sintaxis `${VAR:?mensaje}`)
- No existen valores por defecto para secretos críticos
- `.env.example` documenta cuáles variables son REQUIRED sin fallback