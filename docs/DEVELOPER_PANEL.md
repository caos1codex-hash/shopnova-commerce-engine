# Panel de Desarrollador

## Acceso

- **URL**: `/developer`
- **Roles permitidos**: **SOLO DEVELOPER**
- **Redirección**: Si no es DEVELOPER, redirige a `/auth/login`
- **Separación estricta**: Un ADMIN no puede acceder bajo ninguna circunstancia

## Estructura

```
/developer
├── layout.tsx              # Layout con GlassSidebar (accent cyan)
├── page.tsx                # Dashboard técnico
├── system/page.tsx         # Estado de servicios
├── logs/page.tsx           # System Logs con filtros
├── audit/page.tsx          # Audit Log con paginación
├── config/page.tsx         # Módulos, roles y permisos
└── maintenance/page.tsx    # Mantenimiento del sistema
```

## Dashboard Técnico (`/developer`)

Diagnóstico del sistema en tiempo real:
- **Banner de estado**: Indicador global de salud (todos los servicios operativos / hay problemas)
- **Estado de servicios**: API Server, PostgreSQL, Redis con StatusDot
- **Estadísticas de logs**: Total logs, logs de hoy, errores, eventos de seguridad
- **Acciones rápidas**: Enlaces a todas las secciones del panel + API Docs

## Sistema (`/developer/system`)

Monitoreo de servicios con auto-refresh cada 30 segundos:
- Estado de API, Database y Cache
- Versión del sistema
- Último check de salud

## Logs (`/developer/logs`)

Visualización profesional de System Logs:
- **Filtros por nivel**: Todos, INFO, WARNING, ERROR, SECURITY
- **DataTable** con columnas: Nivel (colorizado), Mensaje, Módulo, Fecha, Usuario
- **Paginación** servidor-side
- Niveles con colores diferenciados

## Auditoría (`/developer/audit`)

Registro de auditoría completo:
- Acción, Entidad, Usuario, IP, Fecha
- Colores por tipo de acción (CREATE=verde, UPDATE=azul, DELETE=rojo)
- Paginación servidor-side

## Configuración Avanzada (`/developer/config`)

- **Módulos de permisos**: Vista de todos los módulos con conteo de permisos
- **Roles del sistema**: Lista de roles con permisos asignados y badge de sistema
- **Información del sistema**: Framework, BD, ORM, Cache, Sprint actual

## Mantenimiento (`/developer/maintenance`)

Herramientas operativas:
- **Modo mantenimiento**: Toggle para desactivar acceso público
- **Cache**: Estado de Redis y botón de limpieza
- **Limpieza de logs**: Eliminar logs mayores a 30 días
- **Información de BD**: Motor, ORM, modelos

## API Endpoints Utilizados

| Endpoint | Permiso | Descripción |
|----------|---------|-------------|
| `GET /api/health` | Público | Estado de servicios |
| `GET /api/system-logs` | `system.logs` | Consultar logs |
| `GET /api/system-logs/stats` | `system.logs` | Estadísticas de logs |
| `DELETE /api/system-logs` | `system.logs_clear` | Limpiar logs |
| `GET /api/audit` | `audit.view` | Consultar auditoría |
| `GET /api/audit/stats` | `audit.view` | Estadísticas de auditoría |
| `GET /api/rbac/permissions/modules` | `permissions.view` | Módulos de permisos |
| `GET /api/rbac/roles` | `roles.view` | Roles con permisos |
| `GET/PUT /api/settings/*` | `settings.view/update` | Configuración |