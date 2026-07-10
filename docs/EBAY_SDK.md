# eBay Provider SDK — Sprint 2.1

## Architecture

```
ShopNova Commerce Engine
         │
         ▼
  Provider Framework          ← Reusable abstraction for all providers
  (IProvider, IProviderRegistry)
         │
         ▼
  Provider Registry Service   ← Registers, manages, and monitors providers
         │
         ▼
  eBay SDK (EbayService)      ← Implements IProvider
         │
    ┌────┼────┬────┬────┬────┬────┬────┐
    ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼
  OAuth  HTTP  Error Cache Monitor Logger Metrics API
                                                      │
                                              ┌───────┼───────┐
                                              ▼       ▼       ▼
                                            Browse  Catalog  Inventory
                                            Account  Fulfill.  Analytics
                                            Notif.   Identity
```

## SDK Components

### 1. Provider Framework (`providers/framework/`)
Reusable layer for any external integration (eBay, Amazon, AliExpress).

| File | Purpose |
|------|---------|
| `provider.interface.ts` | `IProvider` — contract every provider must implement |
| `provider-registry.interface.ts` | `IProviderRegistry` — registry contract |
| `provider-registry.service.ts` | Singleton registry managing all providers |
| `types/provider-config.interface.ts` | Configuration and OAuth types |
| `types/provider-response.interface.ts` | Request/response types |
| `types/provider-metrics.interface.ts` | Metrics and health types |

### 2. eBay SDK (`providers/ebay/`)

| Directory | Component | Description |
|-----------|-----------|-------------|
| `/http` | `EbayHttpClient` | HTTP client with timeout, retry, backoff, interceptors, rate limit tracking, request ID |
| `/oauth` | `EbayOAuthService` | Client Credentials, Authorization Code, Refresh Token, auto-renewal |
| `/error` | `EbayErrorMapper` | Maps eBay HTTP errors to typed domain exceptions |
| `/cache` | `EbayCacheService` | Redis-backed cache with TTL, pattern invalidation |
| `/monitor` | `EbayMonitorService` | Health checks, metrics aggregation, snapshots |
| `/logger` | `EbayLoggerService` | Structured logging with request IDs |
| `/metrics` | `EbayMetricsService` | Request counts, latency percentiles, error rates |
| `/api` | 8 API modules | Browse, Catalog, Inventory, Account, Fulfillment, Analytics, Notification, Identity |

### 3. REST API Endpoints

All endpoints are under `/api/integrations/ebay/` and require JWT + permissions.

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/status` | `integrations.view` | SDK status, config, metrics |
| GET | `/health` | `integrations.view` | Health check |
| GET | `/metrics` | `integrations.view` | Full metrics |
| GET | `/rate-limit` | `integrations.view` | Rate limit status |
| GET | `/oauth/authorize-url` | `integrations.manage` | OAuth authorization URL |
| POST | `/oauth/callback` | `integrations.manage` | Exchange auth code |
| GET | `/browse/search` | `integrations.view` | Search items |
| GET | `/browse/item/:itemId` | `integrations.view` | Item details |
| GET | `/browse/categories` | `integrations.view` | Category tree |
| GET | `/catalog/search` | `integrations.view` | Catalog search |
| GET | `/catalog/product/:epid` | `integrations.view` | Product by ePID |
| GET | `/inventory/items` | `integrations.manage` | List inventory |
| GET | `/account/fulfillment-policies` | `integrations.manage` | Fulfillment policies |
| GET | `/fulfillment/orders` | `integrations.manage` | eBay orders |
| GET | `/analytics/seller-metrics` | `integrations.view` | Seller metrics |
| GET | `/identity/user` | `integrations.view` | Current user |
| GET | `/notification/topics` | `integrations.manage` | Notification topics |
| GET | `/monitor/snapshot` | `integrations.view` | Full monitor snapshot |
| POST | `/cache/invalidate` | `system.manage` | Invalidate cache |
| GET | `/registry` | `integrations.view` | List providers |
| GET | `/registry/health` | `integrations.view` | All providers health |
| POST | `/playground/request` | `integrations.manage` | Raw request (Playground) |

## OAuth Flows

### Client Credentials (App-Level)
Used for Browse API and public endpoints. No user consent needed.

```
ShopNova                           eBay
   │                                 │
   ├─ POST /identity/v1/oauth2/token─►
   │  (grant_type=client_credentials) │
   │                                 │
   ├──────── access_token ───────────┤
   │  (expires in 2 hours)           │
   │                                 │
   ├─ GET /buy/browse/v1/...─────────►
   │  (Authorization: Bearer token)  │
   │                                 │
```

### Authorization Code (User-Level)
Used for Inventory, Fulfillment, Account — requires user consent.

```
User                    ShopNova                    eBay
  │                        │                          │
  ├─ Click "Connect eBay"─►│                          │
  │                        ├─ Redirect to eBay ──────►│
  │                        │  /oauth2/authorize       │
  │◄─── Login + Consent ──┤                          │
  │                        │                          │
  ├─ Redirect with code ──►│                          │
  │                        ├─ POST /token ────────────►│
  │                        │  (code → tokens)         │
  │                        │                          │
  │                        ├─ access_token + refresh ─┤
  │                        │                          │
  │                        ├─ Store tokens encrypted  │
  │                        │  in Integration record    │
```

## Error Mapping

| eBay HTTP | Exception | Class |
|-----------|-----------|-------|
| 400 | Validation Error | `EbayValidationException` |
| 401 | Authentication Failed | `EbayAuthenticationException` |
| 403 (quota) | Quota Exceeded | `EbayQuotaExceededException` |
| 403 (other) | Authorization Failed | `EbayAuthorizationException` |
| 404 | Resource Not Found | `EbayResourceNotFoundException` |
| 429 | Rate Limit Exceeded | `EbayRateLimitException` |
| 500 | Internal Server Error | `EbaySdkError` |
| 503 | Service Unavailable | `EbaySdkError` |
| ECONNREFUSED/ENOTFOUND | Connection Error | `EbayConnectionException` |
| ETIMEDOUT | Timeout | `EbayTimeoutException` |

## Caching Strategy

- **Backend**: Redis with configurable TTL (default 300s)
- **Cached endpoints**: All GET requests through Browse API, Categories, Catalog
- **Invalidation**: Pattern-based (`req:GET:/browse/*`)
- **Rate limit tracking**: Stored in Redis with 1h TTL
- **Graceful degradation**: If Redis is unavailable, cache is silently disabled

## Security

- Access tokens stored in database `Integration.credentials` JSON field
- Tokens are never logged or exposed in API responses
- Client Secret only used in Authorization header (Base64), never stored or logged
- All eBay endpoints require JWT authentication + specific permissions
- Sandbox mode by default — production only when `NODE_ENV=production`

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `EBAY_APP_ID` | Yes | eBay App ID (Client ID) |
| `EBAY_CERT_ID` | Yes | eBay Cert ID (Client Secret) |
| `EBAY_DEV_ID` | No | eBay Dev ID |
| `EBAY_RUNAME` | No | eBay RuName (redirect URI name) |
| `EBAY_TIMEOUT_MS` | No | Request timeout (default: 30000) |
| `EBAY_MAX_RETRIES` | No | Max retry attempts (default: 3) |
| `EBAY_CACHE_TTL` | No | Cache TTL in seconds (default: 300) |
| `REDIS_URL` | No | Redis URL for cache (optional) |

## Playground

Available at `/developer/playground` in the Developer Panel. Provides:
- Method selector (GET, POST, PUT, DELETE, PATCH)
- Path input with presets for all API modules
- JSON body editor for POST/PUT/PATCH
- Response viewer with status code, latency, cache hit/miss, request ID
- Quick preset endpoints grouped by API module

## Testing

```bash
cd backend
npm test                    # Run all tests
npm test -- --watch         # Watch mode
npm test:cov                # With coverage
```

Test files:
- `ebay-error.mapper.spec.ts` — Error mapping (14 tests)
- `ebay-metrics.spec.ts` — Metrics tracking (10 tests)
- `provider-registry.service.spec.ts` — Registry management (8 tests)

## Preparation for Future Providers

The Provider Framework is designed to support Amazon and AliExpress:

1. Create `providers/amazon/` following the same structure as `providers/ebay/`
2. Implement `IProvider` interface
3. Register in `IntegrationsModule`
4. Add controller endpoints or reuse the Playground

No changes to the framework are needed for new providers.