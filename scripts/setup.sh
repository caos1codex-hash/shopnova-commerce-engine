#!/bin/bash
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
