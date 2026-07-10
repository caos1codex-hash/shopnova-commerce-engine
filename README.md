# ShopNova Commerce Engine

Professional e-commerce platform built from scratch with modern architecture.

Inspired by Amazon, Shopify, and Magento — but built with cutting-edge technology from the ground up.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS 4, Framer Motion |
| Backend | NestJS 11, TypeScript, Passport.js |
| Database | PostgreSQL 16, Prisma ORM |
| Cache | Redis 7 |
| Auth | JWT, Google OAuth, bcrypt |
| Containerization | Docker, Docker Compose |
| CI/CD | GitHub Actions |

## Features (Sprint 1.5)

- **Security Hardening** — Helmet middleware, stricter auth rate limiting, IDOR protection, production error sanitization
- **Database Indexes** — Added composite and missing indexes for audit logs, users, and all critical query paths
- **Docker Security** — Required secrets (no fallbacks), Redis password support, health checks on all services
- **CI Improvements** — Lint and test steps added for both backend and frontend
- **Secret Management** — DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET marked as REQUIRED with no defaults

## Features (Sprint 1.3)

- **Professional Auth** — Login/Register wired to backend, Google OAuth, JWT with sessions in DB
- **User Sessions** — Track active sessions per user, device detection, revoke individual or all
- **Email Verification** — Token-based system (24h expiry), auto-activate on verify
- **Password Recovery** — Forgot/reset flow with 1h tokens, single-use, audit logged
- **Password Policy** — Min 8 chars, uppercase+lowercase+digit, bcrypt 12 rounds
- **User Status** — ACTIVE, INACTIVE, BLOCKED, PENDING_VERIFICATION with full lifecycle
- **Change Password** — Current password verification, all sessions invalidated
- **Auth Components** — AuthCard, GlassInput, GoogleLoginButton, ProfileCard, SecurityCard
- **Profile Page** — `/profile` with edit, security, session management
- **Admin User Management** — `/admin/users` with search, block, activate, audit history
- **Developer User Tools** — `/developer/users` with stats, auth logs, status distribution
- **Forgot Password Page** — `/auth/forgot-password` with email form
- **Full Auth Audit** — 15+ audit actions (register, login, failed login, block, verify, etc.)
- **Soft Delete** — Users soft-deleted with deletedAt timestamp

## Features (Sprint 1.2)

- **Granular RBAC** — 37 permissions across 12 modules, role-permission pivote table
- **Dynamic Settings** — 24 settings in 8 groups, all from database, no hardcoded values
- **Admin Panel** — `/admin` with dashboard, products, orders, users, full settings editor
- **Developer Panel** — `/developer` with system diagnostics, logs, audit, maintenance tools
- **Audit Logging** — Full before/after tracking, user attribution, entity history
- **System Logs** — 4 levels (INFO/WARNING/ERROR/SECURITY), filtered queries, cleanup
- **Liquid Glass Design** — GlassSidebar, DataTable, ModalGlass, StatusDot, reduced motion
- **API Prefix** — All endpoints under `/api/` for clean routing
- **Separated Panels** — ADMIN never accesses Developer panel and vice versa
- **Seed Data** — 2 users (admin + developer), 3 roles, 37 permissions, 24 settings

## Features (Sprint 1.1)

- **Clean Architecture** — Modular, SOLID, maintainable codebase
- **Liquid Glass Design System** — Futuristic premium UI with glassmorphism
- **Role-Based Access Control** — Client, Admin, Developer roles
- **External Integrations** — eBay API (first), Amazon, AliExpress ready
- **Payment Processing** — Stripe integration prepared
- **Real-time Cart** — Zustand state management
- **API Documentation** — Swagger/OpenAPI at `/api/docs`
- **Docker Ready** — Full containerization for development and production

## Quick Start

### Prerequisites
- Node.js 20+
- npm 10+
- Docker & Docker Compose (for database)

### 1. Clone & Install

```bash
git clone https://github.com/caos1codex-hash/shopnova-commerce-engine.git
cd shopnova-commerce-engine
npm run setup
```

### 2. Start Infrastructure

```bash
npm run docker:up
```

### 3. Database Setup

```bash
npm run db:migrate
npm run db:seed
```

### 4. Development

```bash
npm run dev
```

### 5. Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000 |
| Swagger Docs | http://localhost:4000/api/docs |
| Prisma Studio | `cd database && npm run studio` |

### Default Users

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@shopnova.com` | `Admin123!` |
| Developer | `dev@shopnova.com` | `Dev123!` |

**Change default passwords immediately after first login!**

## Project Structure

```
shopnova-commerce-engine/
  frontend/           # Next.js 15 application
    src/
      app/            # App Router pages
      components/     # React components
        ui/           # Glass Design System components
        layout/       # Navbar, Footer
      hooks/          # Custom React hooks
      stores/         # Zustand state stores
      lib/            # Utilities, API client
  backend/            # NestJS 11 application
    src/
      common/         # Shared infrastructure
        prisma/       # Prisma service (global)
        config/       # Configuration
        decorators/   # Custom decorators
        guards/       # Auth & role guards
        filters/      # Exception filters
        interceptors/ # Response transformers
        dto/          # Shared DTOs
        interfaces/   # TypeScript interfaces
      modules/        # Feature modules
        auth/         # Authentication & OAuth
        users/        # User management
        products/     # Product catalog
        categories/   # Category tree
        orders/       # Order management
        cart/         # Shopping cart
        settings/     # System configuration
        integrations/ # External APIs (eBay, etc.)
        health/       # Health checks
  database/           # Prisma schema & seeds
    prisma/
      schema.prisma   # Complete data model
      seed/           # Database seeder
  docker/             # Docker configuration
    docker-compose.yml
    backend.Dockerfile
    frontend.Dockerfile
  docs/               # Technical documentation
  scripts/            # Setup & utility scripts
```

## API Endpoints

### Auth
- `POST /auth/register` — Register new user
- `POST /auth/login` — Login
- `POST /auth/refresh` — Refresh token
- `GET /auth/me` — Get current user
- `GET /auth/google` — Google OAuth
- `GET /auth/google/callback` — Google callback

### Products
- `GET /products` — List products (public)
- `GET /products/:id` — Get product (public)
- `POST /products` — Create product (admin)
- `PATCH /products/:id` — Update product (admin)
- `DELETE /products/:id` — Delete product (admin)

### Categories
- `GET /categories` — List categories tree (public)
- `POST /categories` — Create category (admin)
- `PATCH /categories/:id` — Update category (admin)
- `DELETE /categories/:id` — Delete category (admin)

### Orders
- `POST /orders` — Create order
- `GET /orders/my` — My orders
- `GET /orders` — All orders (admin)
- `PATCH /orders/:id/status` — Update status (admin)

### Cart
- `GET /cart` — Get cart
- `POST /cart/items` — Add to cart
- `PATCH /cart/items/:id` — Update quantity
- `DELETE /cart/items/:id` — Remove item
- `DELETE /cart` — Clear cart

### Settings
- `GET /settings/public` — Public settings
- `GET /settings` — All settings (admin)
- `PUT /settings/:key` — Update setting (admin)
- `POST /settings/bulk` — Bulk update (admin)

### Integrations
- `GET /integrations` — List integrations (admin)
- `POST /integrations` — Create integration (admin)
- `POST /integrations/:id/sync` — Trigger sync (admin)

### Health
- `GET /health` — System health check

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Key variables:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — JWT signing secret
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google OAuth
- `EBAY_APP_ID` / `EBAY_CERT_ID` — eBay API
- `STRIPE_SECRET_KEY` — Stripe payments

## Production Deployment

The architecture is ready for VPS deployment with:
- Docker Compose for all services
- Nginx reverse proxy
- HTTPS/SSL support
- PostgreSQL production instance

Target: Max Dominios Paraguay (or any Linux VPS).

## License

Private project. All rights reserved.
