# ShopNova Commerce Engine — Architecture

## Overview

ShopNova follows **Clean Architecture** principles with clear separation of concerns across all layers. The system is designed for production scalability, maintainability, and extensibility.

## System Architecture

```
Client (Browser)
    |
    v
Next.js Frontend (Port 3000)
    |  - React Server Components
    |  - Client-side navigation
    |  - Zustand state management
    |  - Liquid Glass Design System
    |
    v
NestJS Backend API (Port 4000)
    |  - JWT Authentication
    |  - RBAC (Client/Admin/Developer)
    |  - Rate Limiting
    |  - Swagger Documentation
    |
    +---> Prisma ORM
    |       |
    |       v
    |   PostgreSQL (Port 5432)
    |       - Users, Roles, Products
    |       - Orders, Payments, Cart
    |       - Settings, Integrations
    |       - Audit Logs
    |
    +---> Redis (Port 6379)
    |       - Session cache
    |       - Rate limit counters
    |
    +---> External Services
            - Google OAuth
            - eBay API
            - Stripe Payments
```

## Backend Architecture (NestJS)

### Module Structure

Each feature module follows the same pattern:
```
modules/
  {feature}/
    {feature}.module.ts    — Module registration & providers
    {feature}.controller.ts — HTTP endpoints & routing
    {feature}.service.ts   — Business logic
    dto/
      create-{feature}.dto.ts  — Input validation
      update-{feature}.dto.ts  — Update validation
      index.ts
```

### Shared Infrastructure (common/)

| Directory | Purpose |
|-----------|---------|
| `prisma/` | Global PrismaService, database connection |
| `config/` | Typed configuration via @nestjs/config |
| `decorators/` | @CurrentUser, @Roles, @Public |
| `guards/` | JwtAuthGuard, RolesGuard |
| `filters/` | HTTP & Prisma exception handling |
| `interceptors/` | Response transformation, logging |
| `dto/` | Shared PaginationDto, ApiResponse |
| `interfaces/` | JwtPayload, AuthenticatedUser |

### Request Flow

1. Request arrives at controller
2. JwtAuthGuard validates JWT token (unless @Public)
3. RolesGuard checks user role (if @Roles specified)
4. ValidationPipe validates DTO with class-validator
5. Service executes business logic
6. PrismaService interacts with PostgreSQL
7. TransformInterceptor wraps response in standard format
8. LoggingInterceptor records request duration

### Authentication Flow

```
Register:
  POST /auth/register
    -> bcrypt hash password
    -> Create user with CLIENT role
    -> Generate JWT + Refresh token
    <- { accessToken, refreshToken, user }

Login:
  POST /auth/login
    -> Validate credentials
    -> Update lastLoginAt
    -> Generate tokens
    <- { accessToken, refreshToken, user }

Google OAuth:
  GET /auth/google
    -> Redirect to Google
  GET /auth/google/callback
    -> Validate Google profile
    -> Find or create user
    -> Generate tokens
    <- { accessToken, refreshToken, user }

Protected Request:
  Authorization: Bearer <token>
    -> JwtAuthGuard extracts token
    -> JwtStrategy validates & loads user
    -> @CurrentUser() available in controller
```

## Frontend Architecture (Next.js)

### Component Hierarchy

```
app/
  layout.tsx          — Root layout (Navbar + Footer)
  page.tsx            — Home page
  products/           — Product catalog
  auth/
    login/            — Login page
    register/         — Registration page

components/
  ui/                 — Glass Design System
    GlassCard         — Glassmorphism card
    GlassButton       — Themed button (5 variants)
    Modal             — Animated modal dialog
    DashboardCard     — KPI/metric card
    Input             — Styled form input
    Badge             — Status badges
  layout/
    Navbar            — Navigation bar
    Footer            — Site footer

lib/
  api.ts              — Axios client with interceptors
  utils.ts            — cn() utility (clsx + tailwind-merge)

stores/
  auth.store.ts       — Authentication state (Zustand)
  cart.store.ts       — Cart state (Zustand)

hooks/
  useApi.ts           — API hook with loading/error state
  useDebounce.ts      — Debounced value hook
```

### Liquid Glass Design System

The design system uses CSS custom properties for theming:
- Glassmorphism: `backdrop-filter: blur(20px)` with semi-transparent backgrounds
- Dark theme by default with accent gradient: `#6c5ce7` to `#00cec9`
- Smooth animations: fade-in, slide-in, pulse-glow, float
- Consistent border radius, spacing, and transition timing

## Database Schema (Prisma)

### Core Entities

| Entity | Purpose | Key Relations |
|--------|---------|--------------|
| `Role` | User roles (CLIENT/ADMIN/DEVELOPER) | has many Users |
| `User` | User accounts | belongs to Role, has OAuth, Addresses, Orders |
| `Product` | Product catalog | belongs to Category, has Images, Variants |
| `Category` | Category tree (self-referencing) | has parent/children, has Products |
| `Order` | Customer orders | belongs to User, has Items, Payments |
| `CartItem` | Shopping cart | belongs to User, references Product |
| `Setting` | System configuration | standalone, key-value |
| `Integration` | External APIs | has ExternalProducts |
| `AuditLog` | Activity tracking | belongs to User |

### Configuration System

All business rules are stored in the `settings` table:
- `default_tax_rate` — Tax percentage
- `base_shipping_cost` — Shipping base price
- `free_shipping_above` — Free shipping threshold
- `default_margin` — Profit margin for external products
- `store_currency` — Active currency
- `theme_mode` / `primary_color` — Appearance settings

The Settings module provides:
- `GET /settings/public` — Client-safe settings (store name, theme)
- `PUT /settings/:key` — Admin updates individual settings
- `POST /settings/bulk` — Batch updates

## Security Architecture

### Authentication
- Passwords hashed with bcrypt (12 rounds)
- JWT access tokens (24h expiry)
- JWT refresh tokens (7d expiry)
- Google OAuth 2.0 support

### Authorization
- Role-Based Access Control (RBAC)
- Three roles: CLIENT, ADMIN, DEVELOPER
- Guard-based route protection
- @Public() decorator for public endpoints

### API Security
- Rate limiting (100 req/min via @nestjs/throttler)
- **Stricter rate limiting on auth endpoints** (login, register, forgot-password)
- **Helmet middleware** for secure HTTP headers (X-Frame-Options, CSP, HSTS, etc.)
- CORS configured from environment
- Input validation with class-validator
- SQL injection prevention via Prisma
- Prisma-specific exception handling
- **IDOR protection** on order and user routes (users can only access their own resources)
- **Production error sanitization** — stack traces and internal details are never exposed to clients

### Data Protection
- No plaintext passwords
- No API keys in frontend
- No credit card data stored
- Environment variables for all secrets
- Audit logging for sensitive operations
- **No hardcoded fallback secrets** — JWT_SECRET, JWT_REFRESH_SECRET, and DATABASE_URL are REQUIRED with no defaults

## Deployment Architecture

```
VPS (Linux)
  Docker Compose
    ├── nginx (reverse proxy, SSL termination)
    ├── frontend (Next.js standalone)
    ├── backend (NestJS)
    ├── postgres (PostgreSQL 16)
    └── redis (Redis 7)
```

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| NestJS over Express | Module system, DI, decorators, enterprise patterns |
| Prisma over TypeORM | Type-safe queries, migrations, excellent DX |
| Next.js App Router | RSC support, better performance, modern React patterns |
| Zustand over Redux | Simpler API, less boilerplate, TypeScript native |
| PostgreSQL | ACID compliance, JSON support, production proven |
| Clean Architecture | Testable, maintainable, framework-agnostic business logic |
| Monorepo with workspaces | Shared types, single dependency management |

## Security Improvements (Sprint 1.5)

### Database
- Added composite index `@@index([entity, entityId])` on `AuditLog` for fast lookups by entity
- Added `@@index([email])` on `User` for authentication queries
- All critical foreign-key and filter columns now have explicit indexes

### Docker & Deployment
- PostgreSQL and JWT secrets are **required** via `${VAR:?message}` syntax — no hardcoded fallbacks
- Redis password supported in production via `REDIS_PASSWORD` env var
- Health checks added to backend and frontend services
- No secrets passed as Docker build args

### CI/CD
- Lint step added for both backend and frontend before builds
- Test step placeholders added for future unit/integration tests

### Secret Management
- `.env.example` marks `DATABASE_URL`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` as REQUIRED
- Docker Compose enforces mandatory secrets at container startup
- No fallback values for any security-critical environment variable
