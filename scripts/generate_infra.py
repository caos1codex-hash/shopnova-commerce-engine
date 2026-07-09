#!/usr/bin/env python3
"""Generate Docker, Database seed, Scripts, and Documentation."""
import os

BASE = "/home/z/my-project/shopnova-commerce-engine"

def w(path, content):
    full = os.path.join(BASE, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as f:
        f.write(content)
    print(f"  [+] {path}")

# ============================================================
# DOCKER COMPOSE
# ============================================================

w("docker/docker-compose.yml", '''services:
  # PostgreSQL Database
  postgres:
    image: postgres:16-alpine
    container_name: shopnova-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${DATABASE_USER:-shopnova}
      POSTGRES_PASSWORD: ${DATABASE_PASSWORD:-shopnova_secure_password}
      POSTGRES_DB: ${DATABASE_NAME:-shopnova_db}
    ports:
      - "${DATABASE_PORT:-5432}:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DATABASE_USER:-shopnova} -d ${DATABASE_NAME:-shopnova_db}"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Redis Cache
  redis:
    image: redis:7-alpine
    container_name: shopnova-redis
    restart: unless-stopped
    ports:
      - "${REDIS_PORT:-6379}:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # NestJS Backend API
  backend:
    build:
      context: ../backend
      dockerfile: ../docker/backend.Dockerfile
    container_name: shopnova-backend
    restart: unless-stopped
    ports:
      - "${PORT:-4000}:4000"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://${DATABASE_USER:-shopnova}:${DATABASE_PASSWORD:-shopnova_secure_password}@postgres:5432/${DATABASE_NAME:-shopnova_db}
      REDIS_HOST: redis
      REDIS_PORT: 6379
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRATION: ${JWT_EXPIRATION:-24h}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
      CORS_ORIGINS: ${CORS_ORIGINS:-http://localhost:3000}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy

  # Next.js Frontend
  frontend:
    build:
      context: ../frontend
      dockerfile: ../docker/frontend.Dockerfile
    container_name: shopnova-frontend
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://backend:4000
      NEXT_PUBLIC_APP_NAME: ${NEXT_PUBLIC_APP_NAME:-ShopNova}
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
''')

w("docker/backend.Dockerfile", '''FROM node:20-alpine AS base

# Dependencies
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Build
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Production
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./
USER nestjs
EXPOSE 4000
CMD ["node", "dist/main"]
''')

w("docker/frontend.Dockerfile", '''FROM node:20-alpine AS base

# Dependencies
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# Build
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
''')

w("docker/.dockerignore", '''node_modules
dist
.next
.env
.env.local
*.log
.git
.gitignore
README.md
''')

# ============================================================
# DATABASE SEED
# ============================================================

w("database/prisma/seed/index.ts", '''import { PrismaClient, UserRole, SettingType, IntegrationProvider, IntegrationStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // 1. Create Roles
  console.log("Creating roles...");
  const clientRole = await prisma.role.upsert({
    where: { name: "CLIENT" },
    update: {},
    create: {
      name: "CLIENT",
      description: "Regular customer who can browse, buy, and manage their account",
      permissions: {
        browse_products: true,
        add_to_cart: true,
        create_orders: true,
        view_own_orders: true,
        manage_own_account: true,
        write_reviews: true,
      },
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Business owner with full store management capabilities",
      permissions: {
        manage_products: true,
        manage_categories: true,
        manage_orders: true,
        manage_users: true,
        manage_settings: true,
        manage_integrations: true,
        view_analytics: true,
        manage_shipping: true,
        manage_taxes: true,
      },
    },
  });

  const developerRole = await prisma.role.upsert({
    where: { name: "DEVELOPER" },
    update: {},
    create: {
      name: "DEVELOPER",
      description: "System developer with full technical access and diagnostics",
      permissions: {
        all_admin_permissions: true,
        system_diagnostics: true,
        view_logs: true,
        manage_database: true,
        manage_system_config: true,
        api_access: true,
        view_all_data: true,
      },
    },
  });

  // 2. Create Admin User
  console.log("Creating admin user...");
  const bcrypt = require("bcryptjs");
  const adminPassword = await bcrypt.hash("Admin123!", 12);
  await prisma.user.upsert({
    where: { email: "admin@shopnova.com" },
    update: {},
    create: {
      email: "admin@shopnova.com",
      passwordHash: adminPassword,
      firstName: "Admin",
      lastName: "ShopNova",
      roleId: adminRole.id,
      emailVerified: true,
      isActive: true,
    },
  });

  // 3. Create System Settings
  console.log("Creating system settings...");
  const settings = [
    // General
    { key: "store_name", value: "ShopNova", type: SettingType.TEXT, group: "general", label: "Store Name", isPublic: true },
    { key: "store_description", value: "Premium Commerce Engine", type: SettingType.TEXT, group: "general", label: "Store Description", isPublic: true },
    { key: "store_currency", value: "USD", type: SettingType.SELECT, group: "general", label: "Default Currency", isPublic: true },
    { key: "store_locale", value: "es", type: SettingType.TEXT, group: "general", label: "Default Locale", isPublic: true },

    // Pricing
    { key: "default_margin", value: "20", type: SettingType.NUMBER, group: "pricing", label: "Default Profit Margin (%)", description: "Applied to external product prices" },
    { key: "price_display_mode", value: "with_tax", type: SettingType.SELECT, group: "pricing", label: "Price Display Mode", description: "with_tax or without_tax" },

    // Tax
    { key: "default_tax_rate", value: "10", type: SettingType.NUMBER, group: "tax", label: "Default Tax Rate (%)" },
    { key: "tax_included_in_price", value: "false", type: SettingType.BOOLEAN, group: "tax", label: "Tax Included in Price" },

    // Shipping
    { key: "base_shipping_cost", value: "5.00", type: SettingType.NUMBER, group: "shipping", label: "Base Shipping Cost" },
    { key: "free_shipping_above", value: "100.00", type: SettingType.NUMBER, group: "shipping", label: "Free Shipping Above ($)" },

    // Payment
    { key: "stripe_enabled", value: "false", type: SettingType.BOOLEAN, group: "payment", label: "Stripe Enabled" },
    { key: "payment_methods", value: \'["stripe","cash_on_delivery"]\', type: SettingType.JSON, group: "payment", label: "Active Payment Methods" },

    // Appearance
    { key: "theme_mode", value: "dark", type: SettingType.SELECT, group: "appearance", label: "Theme Mode", isPublic: true },
    { key: "primary_color", value: "#6c5ce7", type: SettingType.TEXT, group: "appearance", label: "Primary Color", isPublic: true },
    { key: "accent_color", value: "#00cec9", type: SettingType.TEXT, group: "appearance", label: "Accent Color", isPublic: true },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  // 4. Create a default shipping method
  console.log("Creating shipping methods...");
  await prisma.shippingMethod.upsert({
    where: { id: "default-standard" },
    update: {},
    create: {
      id: "default-standard",
      name: "Standard Shipping",
      description: "Delivery in 5-7 business days",
      baseCost: 5.00,
      freeAbove: 100.00,
      isActive: true,
      sortOrder: 1,
    },
  });

  // 5. Create a default tax rule
  console.log("Creating tax rules...");
  await prisma.taxRule.upsert({
    where: { id: "default-tax" },
    update: {},
    create: {
      id: "default-tax",
      name: "Default Tax",
      rate: 10.00,
      isActive: true,
      priority: 1,
    },
  });

  // 6. Create eBay integration placeholder
  console.log("Creating integrations...");
  await prisma.integration.upsert({
    where: { id: "ebay-integration" },
    update: {},
    create: {
      id: "ebay-integration",
      provider: IntegrationProvider.EBAY,
      name: "eBay Official API",
      status: IntegrationStatus.PENDING_SETUP,
      config: {
        sandbox: true,
        siteId: "EBAY-US",
      },
      credentials: {},
    },
  });

  console.log("Seed completed successfully!");
  console.log("Admin email: admin@shopnova.com");
  console.log("Admin password: Admin123!");
  console.log("IMPORTANT: Change the admin password after first login!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
''')

w("database/package.json", '''{
  "name": "@shopnova/database",
  "version": "1.0.0",
  "description": "ShopNova shared database package with Prisma ORM",
  "private": true,
  "scripts": {
    "generate": "prisma generate",
    "migrate": "prisma migrate dev --name init",
    "migrate:deploy": "prisma migrate deploy",
    "migrate:reset": "prisma migrate reset",
    "seed": "ts-node prisma/seed/index.ts",
    "studio": "prisma studio",
    "push": "prisma db push"
  },
  "dependencies": {
    "@prisma/client": "^6.5.0"
  },
  "devDependencies": {
    "prisma": "^6.5.0",
    "ts-node": "^10.9.2",
    "typescript": "^5.7.0",
    "bcryptjs": "^2.4.3"
  }
}''')

w("database/tsconfig.json", '''{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": ".",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "sourceMap": true
  },
  "include": ["prisma/seed/**/*"],
  "exclude": ["node_modules", "dist"]
}''')

# ============================================================
# SETUP SCRIPT
# ============================================================

w("scripts/setup.sh", '''#!/bin/bash
set -e

echo "============================================="
echo "  ShopNova Commerce Engine - Setup"
echo "============================================="

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed. Please install Node.js 20+"
    exit 1
fi

echo "Node.js version: $(node --version)"
echo "npm version: $(npm --version)"

# Copy .env if not exists
if [ ! -f .env ]; then
    cp .env.example .env
    echo "Created .env from .env.example"
    echo "IMPORTANT: Edit .env with your actual credentials!"
fi

# Install root dependencies
echo ""
echo "Installing root dependencies..."
npm install

# Setup database
echo ""
echo "Setting up database..."
cd database
npm install
npx prisma generate
cd ..

# Setup backend
echo ""
echo "Setting up backend..."
cd backend
npm install
cd ..

# Setup frontend
echo ""
echo "Setting up frontend..."
cd frontend
npm install
cd ..

echo ""
echo "============================================="
echo "  Setup Complete!"
echo "============================================="
echo ""
echo "Next steps:"
echo "  1. Start PostgreSQL and Redis (Docker):  npm run docker:up"
echo "  2. Run database migrations:              npm run db:migrate"
echo "  3. Seed the database:                    npm run db:seed"
echo "  4. Start development:                    npm run dev"
echo ""
echo "  Backend API:  http://localhost:4000"
echo "  Frontend:     http://localhost:3000"
echo "  Swagger Docs: http://localhost:4000/api/docs"
echo "  Prisma Studio: npx prisma studio (in database/)"
echo ""
echo "  Admin: admin@shopnova.com / Admin123!"
echo "============================================="
''')

# ============================================================
# CI/CD
# ============================================================

w(".github/workflows/ci.yml", '''name: ShopNova CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  build-and-test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: shopnova_test
          POSTGRES_PASSWORD: test_password
          POSTGRES_DB: shopnova_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm install

      - name: Setup Database
        run: |
          cd database
          npm install
          npx prisma generate
          DATABASE_URL=postgresql://shopnova_test:test_password@localhost:5432/shopnova_test npx prisma migrate deploy

      - name: Build Backend
        run: |
          cd backend
          npm install
          npm run build

      - name: Build Frontend
        run: |
          cd frontend
          npm install
          npm run build
''')

# ============================================================
# README.md
# ============================================================

w("README.md", '''# ShopNova Commerce Engine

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

## Features

- **Clean Architecture** — Modular, SOLID, maintainable codebase
- **Liquid Glass Design System** — Futuristic premium UI with glassmorphism
- **Role-Based Access Control** — Client, Admin, Developer roles
- **Database-Driven Configuration** — 95% of settings managed from admin panels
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

### Default Admin
- Email: `admin@shopnova.com`
- Password: `Admin123!`
- **Change this immediately after first login!**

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
''')

# ============================================================
# ARCHITECTURE.md
# ============================================================

w("docs/ARCHITECTURE.md", '''# ShopNova Commerce Engine — Architecture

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
- CORS configured from environment
- Input validation with class-validator
- SQL injection prevention via Prisma
- Prisma-specific exception handling

### Data Protection
- No plaintext passwords
- No API keys in frontend
- No credit card data stored
- Environment variables for all secrets
- Audit logging for sensitive operations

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
''')

print("\\n=== Docker, Seed, Scripts & Docs generation complete ===")