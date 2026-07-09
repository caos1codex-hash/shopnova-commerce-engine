#!/bin/bash
cd /home/z/my-project/shopnova-commerce-engine

echo "========================================="
echo "  SHOPNOVA VERIFICATION (SANDBOX)"
echo "========================================="
echo ""

PASS=0
FAIL=0

pass() { echo "  ✅ $1"; PASS=$((PASS+1)); }
fail() { echo "  ❌ $1"; FAIL=$((FAIL+1)); }

# ---- 1. ROOT INSTALL ----
echo "[1] Root npm install..."
if [ -d "node_modules" ] && [ -d "backend/node_modules" ] && [ -d "frontend/node_modules" ] && [ -d "database/node_modules" ]; then
    pass "All workspace node_modules installed"
else
    fail "Missing node_modules"
fi

# ---- 2. DOCKER ----
echo ""
echo "[2] Docker configuration..."
if [ -f "docker/docker-compose.yml" ]; then
    pass "docker-compose.yml exists"
else
    fail "docker-compose.yml missing"
fi
if [ -f "docker/backend.Dockerfile" ] && [ -f "docker/frontend.Dockerfile" ]; then
    pass "Dockerfiles exist"
else
    fail "Dockerfiles missing"
fi
echo "  ℹ️  Docker runtime not available in sandbox (test on your PC)"

# ---- 3. PRISMA SCHEMA VALIDATION ----
echo ""
echo "[3] Prisma schema validation..."
cd database
npx prisma validate 2>&1
if [ $? -eq 0 ]; then
    pass "Prisma schema is valid"
else
    fail "Prisma schema has errors"
fi

npx prisma generate 2>&1 | tail -2
if [ $? -eq 0 ]; then
    pass "Prisma client generated"
else
    fail "Prisma client generation failed"
fi
cd ..

# ---- 4. BACKEND TYPESCRIPT ----
echo ""
echo "[4] Backend TypeScript compilation..."
cd backend
TS_ERRORS=$(npx tsc --noEmit 2>&1)
TS_EXIT=$?
if [ $TS_EXIT -eq 0 ]; then
    pass "Backend TypeScript: 0 errors"
else
    ERROR_COUNT=$(echo "$TS_ERRORS" | rg "error TS" | wc -l)
    if [ "$ERROR_COUNT" -gt 0 ]; then
        echo "  ⚠️  $ERROR_COUNT TypeScript errors found. Fixing..."
        echo "$TS_ERRORS" | head -30
    fi
    fail "Backend TypeScript: $ERROR_COUNT errors"
fi
cd ..

# ---- 5. FRONTEND TYPESCRIPT ----
echo ""
echo "[5] Frontend TypeScript compilation..."
cd frontend
TS_ERRORS_FE=$(npx tsc --noEmit 2>&1)
TS_FE_EXIT=$?
if [ $TS_FE_EXIT -eq 0 ]; then
    pass "Frontend TypeScript: 0 errors"
else
    ERROR_COUNT_FE=$(echo "$TS_ERRORS_FE" | rg "error TS" | wc -l)
    if [ "$ERROR_COUNT_FE" -gt 0 ]; then
        echo "  ⚠️  $ERROR_COUNT_FE TypeScript errors found. Fixing..."
        echo "$TS_ERRORS_FE" | head -30
    fi
    fail "Frontend TypeScript: $ERROR_COUNT_FE errors"
fi
cd ..

# ---- 6. NEST BUILD ----
echo ""
echo "[6] Backend NestJS build..."
cd backend
BUILD_OUT=$(npx nest build 2>&1)
if [ $? -eq 0 ]; then
    pass "NestJS build successful"
else
    echo "$BUILD_OUT" | tail -10
    fail "NestJS build failed"
fi
cd ..

# ---- SUMMARY ----
echo ""
echo "========================================="
echo "  RESULTS: $PASS passed, $FAIL failed"
echo "========================================="
if [ $FAIL -eq 0 ]; then
    echo "  🟢 ALL CHECKS PASSED"
    echo "  Docker/DB require your local PC to test"
else
    echo "  🟡 Some checks need fixes"
fi
echo "========================================="
exit $FAIL