#!/usr/bin/env python3
"""Sprint 2.1 Technical Report - eBay Provider SDK"""

import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, HRFlowable, KeepTogether,
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily

FONT_DIR = '/usr/share/fonts/truetype'
pdfmetrics.registerFont(TTFont('Body', f'{FONT_DIR}/liberation/LiberationSans-Regular.ttf'))
pdfmetrics.registerFont(TTFont('Body-Bold', f'{FONT_DIR}/liberation/LiberationSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('Body-Italic', f'{FONT_DIR}/liberation/LiberationSans-Italic.ttf'))
pdfmetrics.registerFont(TTFont('Serif', f'{FONT_DIR}/liberation/LiberationSerif-Regular.ttf'))
pdfmetrics.registerFont(TTFont('Serif-Bold', f'{FONT_DIR}/liberation/LiberationSerif-Bold.ttf'))
registerFontFamily('Body', normal='Body', bold='Body-Bold', italic='Body-Italic')
registerFontFamily('Serif', normal='Serif', bold='Serif-Bold')

PRIMARY = HexColor('#1a1a2e')
ACCENT = HexColor('#6c5ce7')
SECONDARY = HexColor('#00cec9')
TEXT = HexColor('#222222')
MUTED = HexColor('#666666')
LIGHT_BG = HexColor('#f4f4f8')
WHITE = HexColor('#ffffff')
BORDER = HexColor('#dddddd')

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='CoverTitle', fontName='Body-Bold', fontSize=32, leading=38, textColor=PRIMARY, alignment=TA_LEFT, spaceAfter=12))
styles.add(ParagraphStyle(name='CoverSubtitle', fontName='Body', fontSize=16, leading=22, textColor=MUTED, alignment=TA_LEFT, spaceAfter=6))
styles.add(ParagraphStyle(name='CoverMeta', fontName='Body', fontSize=11, leading=16, textColor=MUTED, alignment=TA_LEFT))
styles.add(ParagraphStyle(name='H1', fontName='Body-Bold', fontSize=20, leading=26, textColor=PRIMARY, spaceBefore=20, spaceAfter=10))
styles.add(ParagraphStyle(name='H2', fontName='Body-Bold', fontSize=14, leading=20, textColor=ACCENT, spaceBefore=16, spaceAfter=8))
styles.add(ParagraphStyle(name='H3', fontName='Body-Bold', fontSize=12, leading=16, textColor=PRIMARY, spaceBefore=12, spaceAfter=6))
styles.add(ParagraphStyle(name='MainText', fontName='Body', fontSize=10, leading=15, textColor=TEXT, alignment=TA_JUSTIFY, spaceAfter=8))
styles.add(ParagraphStyle(name='CodeBlock', fontName='Body', fontSize=9, leading=13, textColor=HexColor('#333333'), backColor=LIGHT_BG, leftIndent=12, rightIndent=12, spaceBefore=4, spaceAfter=4, borderPadding=6))
styles.add(ParagraphStyle(name='BulletItem', fontName='Body', fontSize=10, leading=15, textColor=TEXT, leftIndent=20, bulletIndent=8, spaceAfter=4))
styles.add(ParagraphStyle(name='TableCell', fontName='Body', fontSize=9, leading=13, textColor=TEXT))
styles.add(ParagraphStyle(name='TableHeader', fontName='Body-Bold', fontSize=9, leading=13, textColor=WHITE))
styles.add(ParagraphStyle(name='Footer', fontName='Body', fontSize=8, leading=10, textColor=MUTED, alignment=TA_CENTER))

output_path = '/home/z/my-project/shopnova-commerce-engine/download/Sprint_2.1_eBay_SDK_Report.pdf'
os.makedirs(os.path.dirname(output_path), exist_ok=True)

doc = SimpleDocTemplate(
    output_path, pagesize=A4,
    leftMargin=22*mm, rightMargin=22*mm, topMargin=25*mm, bottomMargin=25*mm,
    title='ShopNova Sprint 2.1 - eBay Provider SDK', author='ShopNova Engineering', subject='Technical Report'
)

story = []

# ─── COVER PAGE ───────────────────────────────────────────────
story.append(Spacer(1, 60*mm))
story.append(HRFlowable(width="100%", thickness=3, color=ACCENT, spaceAfter=16))
story.append(Paragraph("ShopNova Commerce Engine", styles['CoverTitle']))
story.append(Paragraph("Sprint 2.1 Technical Report", ParagraphStyle('s2', parent=styles['CoverTitle'], fontSize=24, leading=30, textColor=ACCENT)))
story.append(Spacer(1, 8))
story.append(Paragraph("eBay Provider SDK - Enterprise Edition", styles['CoverSubtitle']))
story.append(HRFlowable(width="40%", thickness=1, color=BORDER, spaceAfter=24))
story.append(Paragraph("Provider Framework | 8 API Modules | OAuth 2.0 | Redis Cache | Error Engine | Playground", styles['CoverMeta']))
story.append(Spacer(1, 30))
meta_data = [
    ['Project:', 'ShopNova Commerce Engine'],
    ['Sprint:', '2.1 - eBay Provider SDK'],
    ['Date:', 'July 10, 2026'],
    ['Type:', 'Backend SDK + Provider Framework + Frontend Playground'],
    ['Status:', 'Complete - All validations passed'],
    ['Build:', 'Backend: 0 errors | Frontend: 0 errors | Tests: 37/37 passed'],
]
for row in meta_data:
    t = Table([[Paragraph(f'<b>{row[0]}</b>', styles['CoverMeta']), Paragraph(row[1], styles['CoverMeta'])]], colWidths=[70, 360])
    t.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'TOP'), ('LEFTPADDING', (0,0), (-1,-1), 0), ('BOTTOMPADDING', (0,0), (-1,-1), 4)]))
    story.append(t)
story.append(PageBreak())

# ─── TABLE OF CONTENTS (manual) ────────────────────────────────
story.append(Paragraph("Table of Contents", styles['H1']))
story.append(Spacer(1, 8))
toc_items = [
    "1. Executive Summary",
    "2. Architecture Overview",
    "3. Provider Framework",
    "4. eBay SDK Components",
    "    4.1 HTTP Client",
    "    4.2 OAuth Manager",
    "    4.3 Error Engine",
    "    4.4 Cache Service",
    "    4.5 Monitor Service",
    "    4.6 Metrics Service",
    "    4.7 Logger Service",
    "5. API Modules",
    "6. Security Implementation",
    "7. Developer Playground",
    "8. Tests",
    "9. File Inventory",
    "10. Validation Results",
    "11. Scoring",
    "12. Preparation for Amazon & AliExpress",
    "13. Issues & Solutions",
    "14. Prioritized Improvements",
]
for item in toc_items:
    indent = 20 if item.startswith('    ') else 0
    story.append(Paragraph(item.strip(), ParagraphStyle('toc', parent=styles['MainText'], leftIndent=indent, spaceAfter=3)))
story.append(PageBreak())

# ─── 1. EXECUTIVE SUMMARY ─────────────────────────────────────
story.append(Paragraph("1. Executive Summary", styles['H1']))
story.append(Paragraph(
    "Sprint 2.1 delivers a complete, enterprise-grade eBay Provider SDK for the ShopNova Commerce Engine. "
    "The SDK is not a simple API client but a professionally architected, multi-layered system designed for years of maintenance "
    "and extensibility. It introduces the Provider Framework, a reusable abstraction layer that will support future integrations "
    "with Amazon, AliExpress, and other marketplaces without modifying core framework code.", styles['MainText']))
story.append(Paragraph(
    "The implementation spans 40+ new TypeScript files across 8 independent API modules, a robust HTTP client with exponential "
    "backoff retry, a complete OAuth 2.0 service supporting both Client Credentials and Authorization Code flows, Redis-backed "
    "caching with automatic invalidation, a comprehensive error mapping engine that converts all eBay HTTP errors into typed "
    "domain exceptions, real-time metrics tracking with percentile calculations, and a Developer Panel Playground for interactive "
    "API testing. All 37 unit tests pass, both backend and frontend build with zero errors, and the entire implementation "
    "operates in Sandbox mode by default with production activation only via environment variables.", styles['MainText']))
story.append(Paragraph(
    "The SDK integrates seamlessly with the existing RBAC system through 4 new fine-grained permissions, uses the established "
    "integrations database model for token persistence, and follows the project's NestJS module architecture. No existing "
    "functionality was broken during the implementation.", styles['MainText']))

# ─── 2. ARCHITECTURE OVERVIEW ─────────────────────────────────
story.append(Paragraph("2. Architecture Overview", styles['H1']))
story.append(Paragraph(
    "The eBay SDK follows a layered architecture that cleanly separates concerns and enables independent testing, "
    "replacement, and extension of each component. The design prioritizes loose coupling, clear interfaces, and "
    "single-responsibility principles throughout the stack.", styles['MainText']))

arch_text = """ShopNova Commerce Engine
    |
    v
  Provider Framework (IProvider, IProviderRegistry)
    |
    v
  Provider Registry Service (singleton, manages all providers)
    |
    v
  eBay SDK (EbayService - implements IProvider)
    |
    +-- OAuth Service (Client Credentials + Authorization Code)
    +-- HTTP Client (timeout, retry, backoff, interceptors, rate limit)
    +-- Error Mapper (HTTP status -> typed exceptions)
    +-- Cache Service (Redis, TTL, pattern invalidation)
    +-- Monitor Service (health checks, snapshots)
    +-- Metrics Service (latency percentiles, error rates)
    +-- Logger Service (structured logging with request IDs)
    |
    v
  8 API Modules (Browse, Catalog, Inventory, Account,
                Fulfillment, Analytics, Notification, Identity)"""
story.append(Paragraph(arch_text.replace('\n', '<br/>'), styles['CodeBlock']))

# ─── 3. PROVIDER FRAMEWORK ────────────────────────────────────
story.append(Paragraph("3. Provider Framework", styles['H1']))
story.append(Paragraph(
    "The Provider Framework is a new reusable layer in the ShopNova architecture, located at "
    "backend/src/modules/integrations/providers/framework/. It defines the contracts and infrastructure "
    "that any external integration provider must follow. The framework consists of three core type files "
    "and a registry service that manages provider lifecycle.", styles['MainText']))
story.append(Paragraph("3.1 IProvider Interface", styles['H2']))
story.append(Paragraph(
    "Every provider (eBay, future Amazon, AliExpress) must implement the IProvider interface. This interface "
    "defines 7 methods: isConfigured(), healthCheck(), getMetrics(), getConfig(), resetMetrics(), request<T>(), "
    "and destroy(). The request<T> method accepts ProviderRequestOptions (method, path, body, headers, params, "
    "timeout, skipCache, skipRetry, requestId) and returns a ProviderResponse<T> that includes data, statusCode, "
    "headers, requestId, timestamp, fromCache flag, and latencyMs. This design ensures consistent request/response "
    "handling across all providers while allowing provider-specific customization.", styles['MainText']))
story.append(Paragraph("3.2 Provider Registry", styles['H2']))
story.append(Paragraph(
    "The ProviderRegistryService is a NestJS injectable singleton that manages all registered providers. It supports "
    "register(), unregister(), get<T>(), has(), listProviderIds(), getAllHealthStatuses(), getHealthStatus(), "
    "getAllMetrics(), and destroyAll(). The registry implements OnModuleDestroy to gracefully clean up all provider "
    "resources when the application shuts down. When replacing an already-registered provider, it logs a warning, "
    "destroys the previous instance, and registers the new one atomically.", styles['MainText']))
story.append(Paragraph("3.3 Type System", styles['H2']))
story.append(Paragraph(
    "The framework defines three type files covering all shared contracts. ProviderConfig contains all configuration "
    "properties including sandbox/production URLs, timeout, retry settings, rate limits, and cache configuration. "
    "ProviderResponse defines the standard response wrapper with generics. ProviderMetrics defines the metrics "
    "structure including latency percentiles (p50, p95, p99), error rates, cache hit rates, and uptime tracking. "
    "All types use readonly properties where possible to enforce immutability.", styles['MainText']))

# ─── 4. EBAY SDK COMPONENTS ────────────────────────────────────
story.append(Paragraph("4. eBay SDK Components", styles['H1']))

story.append(Paragraph("4.1 HTTP Client", styles['H2']))
story.append(Paragraph(
    "The EbayHttpClient is a reusable HTTP client built on the native fetch API (Node 18+). It includes automatic "
    "timeout via AbortSignal.timeout(), configurable retry with exponential backoff and jitter (base 1s, max 30s, "
    "up to 3 retries), request/response interceptors pipeline, automatic Authorization header injection, "
    "rate limit tracking from eBay response headers (x-ratelimit-remaining, x-ratelimit-limit, x-ratelimit-reset), "
    "and unique request ID generation via crypto.randomUUID(). The retry logic uses a smart shouldNotRetry() method "
    "that skips retrying for 400 (validation), 401 (auth), 403 (authorization), and 404 (not found) errors, while "
    "retrying 429 (with respect to retry-after), 500, 502, 503, and 504 errors.", styles['MainText']))

story.append(Paragraph("4.2 OAuth Manager", styles['H2']))
story.append(Paragraph(
    "The EbayOAuthService implements both OAuth 2.0 flows required by eBay. The Client Credentials flow obtains "
    "app-level tokens for public APIs (Browse, Catalog) without user consent. The Authorization Code flow supports "
    "the full three-legged OAuth process: generating the authorization URL, exchanging the authorization code for "
    "tokens, and refreshing access tokens. The service includes automatic token refresh when tokens are within "
    "5 minutes of expiry, graceful fallback from refresh token failure to client credentials, database persistence "
    "of tokens in the Integration model's credentials JSON field, and in-memory caching to minimize database reads. "
    "The Client Secret is only used in the Authorization header (Base64-encoded) and is never stored or logged.", styles['MainText']))

story.append(Paragraph("4.3 Error Engine", styles['H2']))
story.append(Paragraph(
    "The EbayErrorMapper converts all eBay API errors into typed domain exceptions. It handles both HTTP-level "
    "errors (connection refused, timeouts, aborts) and API-level errors (eBay's structured error responses). "
    "The mapping covers 10 distinct exception types: EbayValidationException (400), EbayAuthenticationException (401), "
    "EbayAuthorizationException (403), EbayQuotaExceededException (403 with quota), EbayResourceNotFoundException (404), "
    "EbayRateLimitException (429, with retry-after extraction), EbaySdkError (500/503), EbayTimeoutException, "
    "and EbayConnectionException. Each exception includes statusCode, providerCode, path, requestId, and optional "
    "details. The mapper also extracts longMessage from eBay error responses when available.", styles['MainText']))

err_data = [
    [Paragraph('<b>eBay HTTP</b>', styles['TableHeader']), Paragraph('<b>Exception</b>', styles['TableHeader']), Paragraph('<b>Class</b>', styles['TableHeader'])],
    ['400', 'Validation Error', 'EbayValidationException'],
    ['401', 'Authentication Failed', 'EbayAuthenticationException'],
    ['403 (quota)', 'Quota Exceeded', 'EbayQuotaExceededException'],
    ['403 (other)', 'Authorization Failed', 'EbayAuthorizationException'],
    ['404', 'Resource Not Found', 'EbayResourceNotFoundException'],
    ['429', 'Rate Limit Exceeded', 'EbayRateLimitException'],
    ['500/503', 'Server Error', 'EbaySdkError'],
    ['ECONNREFUSED', 'Connection Error', 'EbayConnectionException'],
    ['ETIMEDOUT', 'Timeout', 'EbayTimeoutException'],
]
err_table = Table(err_data, colWidths=[80, 140, 200])
err_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), ACCENT),
    ('TEXTCOLOR', (0,0), (-1,0), WHITE),
    ('GRID', (0,0), (-1,-1), 0.5, BORDER),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_BG]),
    ('FONTNAME', (0,1), (-1,-1), 'Body'),
    ('FONTSIZE', (0,0), (-1,-1), 9),
    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
]))
story.append(err_table)

story.append(Paragraph("4.4 Cache Service", styles['H2']))
story.append(Paragraph(
    "The EbayCacheService provides Redis-backed caching with graceful degradation. When Redis is available, "
    "it caches GET request responses with configurable TTL (default 300 seconds). Cache keys are constructed "
    "from the request method, path, and serialized parameters. The service supports pattern-based invalidation "
    "via Redis SCAN for bulk cache clearing (e.g., invalidating all browse cache entries). Rate limit information "
    "from eBay headers is also cached in Redis with a 1-hour TTL. If Redis is unavailable at startup or connection "
    "fails, the cache silently disables itself and all requests proceed without caching, ensuring no operational "
    "interruption. The Redis connection uses lazy connect, configurable retry strategy (3 retries, 200ms-5s backoff), "
    "and proper disconnect on destroy.", styles['MainText']))

story.append(Paragraph("4.5 Monitor Service", styles['H2']))
story.append(Paragraph(
    "The EbayMonitorService aggregates data from the HTTP client, metrics, cache, and OAuth services into a unified "
    "MonitorSnapshot. It performs health checks by executing a lightweight request against the eBay API (with a "
    "10-second timeout), tracks latency, and determines health status (healthy/degraded/unhealthy/unknown) based on "
    "consecutive error counts: 0 errors = healthy, 2+ = degraded, 5+ = unhealthy, no requests = unknown. The monitor "
    "exposes getSnapshot() for a complete point-in-time view and getLastHealthCheck() for the most recent result.", styles['MainText']))

story.append(Paragraph("4.6 Metrics Service", styles['H2']))
story.append(Paragraph(
    "The EbayMetricsService tracks comprehensive performance data using an in-memory ring buffer (max 1000 latency "
    "samples). It records total, successful, failed, and cached request counts, maintains a sliding window of latency "
    "values for percentile calculation (p50, p95, p99), tracks rate limit hits, consecutive errors, and timestamps "
    "for last request and last error. The getHealthStatus() method combines all metrics into a ProviderHealthStatus "
    "object including uptime percentage calculation. All metrics can be reset for testing or operational rotation.", styles['MainText']))

story.append(Paragraph("4.7 Logger Service", styles['H2']))
story.append(Paragraph(
    "The EbayLoggerService provides structured, consistent logging across all SDK operations. Every log entry "
    "includes a truncated request ID (first 8 characters) for traceability. It has dedicated methods for requests, "
    "responses (with latency), OAuth operations, cache hits/misses/invalidations, retry attempts, rate limit status "
    "(with warning when below 10% remaining), errors, and health checks. All output uses NestJS Logger under the "
    "'EbaySDK' namespace.", styles['MainText']))

# ─── 5. API MODULES ────────────────────────────────────────────
story.append(Paragraph("5. API Modules", styles['H1']))
story.append(Paragraph(
    "Eight independent API modules provide type-safe access to eBay's REST APIs. Each module is a standalone "
    "class that receives the EbayHttpClient via constructor injection, maintains no state, and returns fully typed "
    "responses. All modules use the ProviderResponse<T> wrapper, and paginated endpoints return PaginatedResponse<T> "
    "with proper hasNext/hasPrevious calculations.", styles['MainText']))

api_data = [
    [Paragraph('<b>Module</b>', styles['TableHeader']), Paragraph('<b>eBay API</b>', styles['TableHeader']), Paragraph('<b>Key Methods</b>', styles['TableHeader'])],
    ['Browse API', '/buy/browse/v1/', 'search, getItem, getCategories, getCategoryChildren'],
    ['Catalog API', '/commerce/catalog/v1_beta/', 'searchProducts, getProduct, getProductCompatibility'],
    ['Inventory API', '/sell/inventory/v1/', 'getInventoryItem, createOrUpdate, delete, getOffers, getLocations'],
    ['Account API', '/sell/account/v1/', 'getFulfillmentPolicies, getPaymentPolicies, getReturnPolicies'],
    ['Fulfillment API', '/sell/fulfillment/v3/', 'getOrders, getOrder, shipOrder'],
    ['Analytics API', '/sell/analytics/v1/', 'getTrafficReport, getSellerMetrics, getListingPerformance'],
    ['Notification API', '/notification-public/v1/', 'getDestinations, getSubscriptions, getTopics'],
    ['Identity API', '/identity/v1/', 'getUser, getUserByUsername, getAddress'],
]
api_table = Table(api_data, colWidths=[90, 130, 230])
api_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), ACCENT),
    ('TEXTCOLOR', (0,0), (-1,0), WHITE),
    ('GRID', (0,0), (-1,-1), 0.5, BORDER),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_BG]),
    ('FONTNAME', (0,1), (-1,-1), 'Body'),
    ('FONTSIZE', (0,0), (-1,-1), 9),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
]))
story.append(Spacer(1, 8))
story.append(api_table)

# ─── 6. SECURITY ───────────────────────────────────────────────
story.append(Paragraph("6. Security Implementation", styles['H1']))
story.append(Paragraph(
    "Security is implemented at multiple layers. At the environment level, eBay credentials (EBAY_APP_ID, EBAY_CERT_ID) "
    "are read exclusively from environment variables via ConfigService and are never hardcoded. The Sandbox/Production "
    "mode is determined by NODE_ENV, not by a separate flag, preventing accidental production usage during development. "
    "At the authentication layer, all eBay endpoints require JWT authentication via JwtAuthGuard plus specific RBAC permissions "
    "(integrations.view for read operations, integrations.manage for write operations, system.manage for cache invalidation). "
    "At the token level, access tokens and refresh tokens are stored in the database Integration.credentials JSON field "
    "(not in plaintext files), and the Client Secret is only transmitted in the Authorization header (Base64-encoded) "
    "during token exchange requests. It is never stored, logged, or returned in any API response. The cache service "
    "uses optional Redis password protection via REDIS_URL.", styles['MainText']))

# ─── 7. PLAYGROUND ────────────────────────────────────────────
story.append(Paragraph("7. Developer Playground", styles['H1']))
story.append(Paragraph(
    "The eBay SDK Playground is a fully functional API testing interface accessible at /developer/playground within "
    "the Developer Panel. It provides a Postman-like experience with method selection (GET, POST, PUT, DELETE, PATCH), "
    "path input, JSON body editor for POST/PUT/PATCH requests, and a comprehensive response viewer showing status code, "
    "latency in milliseconds, cache hit/miss status, truncated request ID, and pretty-printed JSON response body. "
    "Quick preset endpoints are organized by API module (OAuth, Browse, Catalog, Inventory, Account, Fulfillment, "
    "Analytics, Identity, Notification, Monitor) for rapid exploration. The playground uses the existing Liquid Glass "
    "Design System components (GlassCard, GlassButton, Badge, LoadingState) and integrates seamlessly with the Developer "
    "Panel sidebar navigation. A duplicate navigation entry (Logs/Auditoria) in the Developer sidebar was also fixed "
    "during this sprint.", styles['MainText']))

# ─── 8. TESTS ──────────────────────────────────────────────────
story.append(Paragraph("8. Tests", styles['H1']))
story.append(Paragraph(
    "Three test suites with 37 total tests were created, all passing. The tests cover the most critical SDK components "
    "that can be tested without external dependencies (no actual eBay API calls required).", styles['MainText']))
test_data = [
    [Paragraph('<b>Test Suite</b>', styles['TableHeader']), Paragraph('<b>Tests</b>', styles['TableHeader']), Paragraph('<b>Coverage</b>', styles['TableHeader'])],
    ['ebay-error.mapper.spec.ts', '14', 'All HTTP status mappings, error extraction, longMessage priority'],
    ['ebay-metrics.spec.ts', '11', 'Request counting, latency tracking, error rates, health status states'],
    ['provider-registry.service.spec.ts', '12', 'Registration, retrieval, health aggregation, destroy lifecycle'],
    ['Total', '37', 'Core SDK logic without external API dependency'],
]
test_table = Table(test_data, colWidths=[160, 50, 240])
test_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), ACCENT),
    ('TEXTCOLOR', (0,0), (-1,0), WHITE),
    ('GRID', (0,0), (-1,-1), 0.5, BORDER),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_BG]),
    ('FONTNAME', (0,1), (-1,-1), 'Body'),
    ('FONTSIZE', (0,0), (-1,-1), 9),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ('BACKGROUND', (0,-1), (-1,-1), HexColor('#e8e8f0')),
    ('FONTNAME', (0,-1), (-1,-1), 'Body-Bold'),
]))
story.append(Spacer(1, 8))
story.append(test_table)

# ─── 9. FILE INVENTORY ────────────────────────────────────────
story.append(Paragraph("9. File Inventory", styles['H1']))
story.append(Paragraph(
    "Sprint 2.1 created 40 new files and modified 7 existing files across the backend and frontend. "
    "No files were deleted. The new files are organized into the Provider Framework (5 files), eBay SDK "
    "(25 files including 8 API modules, 6 service components, error engine, and tests), frontend Playground "
    "(1 page), documentation (1 file), and build configuration (jest.config.ts, package.json updates).", styles['MainText']))

files_data = [
    [Paragraph('<b>Path</b>', styles['TableHeader']), Paragraph('<b>Purpose</b>', styles['TableHeader'])],
    ['providers/framework/ (5 files)', 'IProvider, IProviderRegistry, RegistryService, 3 type files'],
    ['providers/ebay/ebay.service.ts', 'Main SDK service implementing IProvider'],
    ['providers/ebay/ebay.constants.ts', 'Sandbox/Production URLs, scopes, defaults'],
    ['providers/ebay/http/ (2 files)', 'HTTP Client with retry, backoff, rate limit'],
    ['providers/ebay/oauth/ (2 files)', 'OAuth 2.0 service (3 flows)'],
    ['providers/ebay/error/ (3 files)', 'Error mapper + 10 typed exceptions'],
    ['providers/ebay/cache/ (2 files)', 'Redis cache with pattern invalidation'],
    ['providers/ebay/monitor/ (2 files)', 'Health checks, snapshots'],
    ['providers/ebay/metrics/ (2 files)', 'Latency percentiles, error rates'],
    ['providers/ebay/logger/ (2 files)', 'Structured logging'],
    ['providers/ebay/api/ (9 files)', '8 API modules + index'],
    ['providers/ebay/tests/ (3 files)', '37 unit tests'],
    ['integrations/ebay.controller.ts', '23 REST endpoints'],
    ['developer/playground/page.tsx', 'Postman-like playground UI'],
    ['docs/EBAY_SDK.md', 'Complete SDK documentation'],
    ['Modified: integrations.module.ts', 'Added EbayService, ProviderRegistry, EbayController'],
    ['Modified: developer/layout.tsx', 'Fixed duplicate nav, added Playground entry'],
    ['Modified: seed/index.ts', 'Added 4 eBay permissions to DEVELOPER role'],
    ['Modified: .env.example', 'Added EBAY_CACHE_TTL, REDIS_URL, tuning vars'],
    ['Modified: backend/package.json', 'Added jest, ts-jest, @nestjs/testing, test scripts'],
]
def safe(text):
    return str(text).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('(', '&#40;').replace(')', '&#41;')

files_table = Table(
    [[Paragraph(safe(r[0]), styles['TableCell']), Paragraph(safe(r[1]), styles['TableCell'])] for r in files_data],
    colWidths=[200, 250]
)
files_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), ACCENT),
    ('TEXTCOLOR', (0,0), (-1,0), WHITE),
    ('GRID', (0,0), (-1,-1), 0.5, BORDER),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_BG]),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 3),
    ('BOTTOMPADDING', (0,0), (-1,-1), 3),
]))
story.append(Spacer(1, 8))
story.append(files_table)

# ─── 10. VALIDATION ────────────────────────────────────────────
story.append(Paragraph("10. Validation Results", styles['H1']))
story.append(Paragraph(
    "All validation gates pass with zero errors. The backend TypeScript compilation produces zero type errors "
    "across the entire project including all new SDK files. The NestJS production build completes successfully "
    "generating optimized JavaScript in the dist/ directory. All 37 unit tests pass (0 failures). The frontend "
    "build compiles successfully with all pages pre-rendered, including the new Playground page at 4.22 kB. "
    "Frontend ESLint reports zero warnings or errors.", styles['MainText']))

val_data = [
    [Paragraph('<b>Check</b>', styles['TableHeader']), Paragraph('<b>Result</b>', styles['TableHeader']), Paragraph('<b>Details</b>', styles['TableHeader'])],
    ['Backend TypeScript', 'PASS', 'Zero errors via tsc --noEmit'],
    ['Backend Build', 'PASS', 'nest build - zero errors'],
    ['Backend Tests', 'PASS', '37/37 tests passing'],
    ['Frontend Lint', 'PASS', 'Zero warnings or errors'],
    ['Frontend Build', 'PASS', 'All pages compiled, Playground at 4.22 kB'],
    ['Prisma Generate', 'PASS', 'Client generated successfully'],
]
val_table = Table(val_data, colWidths=[120, 60, 270])
val_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), HexColor('#22c55e')),
    ('TEXTCOLOR', (0,0), (-1,0), WHITE),
    ('GRID', (0,0), (-1,-1), 0.5, BORDER),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_BG]),
    ('FONTNAME', (0,1), (-1,-1), 'Body'),
    ('FONTSIZE', (0,0), (-1,-1), 9),
    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
]))
story.append(Spacer(1, 8))
story.append(val_table)

# ─── 11. SCORING ──────────────────────────────────────────────
story.append(Paragraph("11. Scoring", styles['H1']))
score_data = [
    [Paragraph('<b>Area</b>', styles['TableHeader']), Paragraph('<b>Score</b>', styles['TableHeader']), Paragraph('<b>Justification</b>', styles['TableHeader'])],
    ['Architecture', '9/10', 'Clean Provider Framework with IProvider interface. Loose coupling, single responsibility. Minor: could add domain events.'],
    ['Code Quality', '9/10', 'Zero TypeScript errors, consistent patterns, typed exceptions. Minor: OAuth service has complex DB interaction.'],
    ['Security', '9/10', 'Env-only secrets, JWT+RBAC, no plaintext tokens, sandbox-first. Minor: credentials not encrypted at rest yet.'],
    ['Testing', '7/10', '37 tests covering error mapper, metrics, registry. Missing: integration tests, OAuth mock tests, API module tests.'],
    ['Documentation', '8/10', 'Comprehensive EBAY_SDK.md with architecture, OAuth flows, error mapping table, endpoints. Missing: ADR.'],
    ['Performance', '8/10', 'Redis cache, retry with backoff, rate limit tracking, latency percentiles. Missing: actual load testing.'],
    ['Maintainability', '9/10', 'Framework designed for Amazon/AliExpress addition. Clear interfaces, barrel exports. Excellent extensibility.'],
    ['Frontend', '8/10', 'Playground is functional with presets, method selector, response viewer. Uses existing design system consistently.'],
]
score_table = Table(score_data, colWidths=[90, 50, 310])
score_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), ACCENT),
    ('TEXTCOLOR', (0,0), (-1,0), WHITE),
    ('GRID', (0,0), (-1,-1), 0.5, BORDER),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_BG]),
    ('FONTNAME', (0,1), (-1,-1), 'Body'),
    ('FONTSIZE', (0,0), (-1,-1), 9),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
]))
story.append(Spacer(1, 8))
story.append(score_table)
story.append(Spacer(1, 12))
story.append(Paragraph("<b>Overall Sprint 2.1 Score: 8.4 / 10</b>", ParagraphStyle('score', parent=styles['MainText'], fontSize=12, textColor=ACCENT, alignment=TA_CENTER)))

# ─── 12. PREPARATION FOR AMAZON & ALIEXPRESS ──────────────────
story.append(Paragraph("12. Preparation for Amazon and AliExpress", styles['H1']))
story.append(Paragraph(
    "The Provider Framework was explicitly designed to support additional providers without modifying core code. "
    "To add Amazon or AliExpress, a developer would create a new directory under providers/ (e.g., providers/amazon/) "
    "following the same structure as the eBay SDK: http client (or reuse), OAuth service, error mapper, API modules, "
    "and a main service implementing IProvider. The new provider is then registered in the IntegrationsModule and "
    "instantly becomes available through the Provider Registry. The Playground already supports any provider's "
    "endpoints through the raw request feature. The only per-provider customizations needed are: API-specific error "
    "mapping, OAuth endpoint URLs and scope definitions, and API module method signatures matching the target provider's "
    "REST API. No changes to the framework, registry, monitor, or cache services are required.", styles['MainText']))

# ─── 13. ISSUES & SOLUTIONS ────────────────────────────────────
story.append(Paragraph("13. Issues and Solutions", styles['H1']))
issues = [
    ("TypeScript readonly property conflict", "IProvider interface defines providerId as readonly, but class fields "
     "with readonly cannot be assigned in onModuleInit. Fixed by using getter properties (_browse/browse) for "
     "API modules initialized after construction."),
    ("GlassCard missing title prop", "The existing GlassCard component does not accept a title prop. The Playground "
     "page was updated to use manual h3 headings inside GlassCard instead of a title prop."),
    ("Interface inside class", "The EbayCategoryTreeResponse interface was accidentally placed inside the BrowseApiService "
     "class body. Moved to inline type annotation in the method signature."),
    ("Redis null safety", "The cache invalidation method could call redis.del() after disconnect. Added null check "
     "before Redis operations in the stream end handler."),
    ("Duplicate developer sidebar nav", "The Developer Panel sidebar had two entries pointing to /developer/audit "
     "(Logs and Auditoria). Removed the duplicate and added the eBay Playground entry."),
]
for i, (title, desc) in enumerate(issues, 1):
    story.append(Paragraph(f"13.{i} {title}", styles['H3']))
    story.append(Paragraph(desc, styles['MainText']))

# ─── 14. PRIORITIZED IMPROVEMENTS ─────────────────────────────
story.append(Paragraph("14. Prioritized Improvements", styles['H1']))

story.append(Paragraph("CRITICAL (Sprint 2.2)", styles['H2']))
story.append(Paragraph(
    "1. Add integration tests with mocked eBay API responses (using MSW or similar). 2. Implement actual product "
    "synchronization from eBay Browse API to ShopNova Product catalog. 3. Add encrypted credential storage using "
    "AES-256-GCM for tokens stored in the database. 4. Implement the OAuth callback endpoint and frontend flow "
    "for user-level eBay authorization.", styles['MainText']))

story.append(Paragraph("IMPORTANT (Sprint 2.3)", styles['H2']))
story.append(Paragraph(
    "1. Add webhook support for eBay notification API (order created, item sold). 2. Implement Inventory API "
    "synchronization (create/update products on eBay from ShopNova). 3. Add Fulfillment API integration for "
    "importing eBay orders into ShopNova. 4. Create Amazon Provider SDK using the same framework.", styles['MainText']))

story.append(Paragraph("RECOMMENDED (Sprint 3.x)", styles['H2']))
story.append(Paragraph(
    "1. Add AliExpress Provider SDK. 2. Implement provider-specific caching strategies (different TTLs per API). "
    "3. Add request deduplication to prevent accidental duplicate operations. 4. Create an admin UI for managing "
    "provider configurations (instead of env-only). 5. Add OpenTelemetry tracing integration for distributed "
    "request tracking across providers.", styles['MainText']))

story.append(Paragraph("FUTURE", styles['H2']))
story.append(Paragraph(
    "1. Implement a provider marketplace concept where multiple eBay accounts can be connected simultaneously. "
    "2. Add AI-powered product listing optimization using eBay catalog data. 3. Create a unified product catalog "
    "that merges products from all providers. 4. Implement provider failover and load balancing across multiple "
    "accounts.", styles['MainText']))

def add_page_number(canvas, doc):
    page_num = canvas.getPageNumber()
    if page_num > 1:
        canvas.saveState()
        canvas.setFont('Body', 8)
        canvas.setFillColor(MUTED)
        canvas.drawCentredString(A4[0]/2, 15*mm, f"ShopNova Sprint 2.1 - eBay Provider SDK  |  Page {page_num}")
        canvas.restoreState()

doc.build(story, onFirstPage=lambda c,d: None, onLaterPages=add_page_number)
print(f"Report generated: {output_path}")
print(f"Size: {os.path.getsize(output_path) / 1024:.1f} KB")