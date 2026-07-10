/**
 * Provider Framework — Metrics Types
 * ShopNova Commerce Engine — Sprint 2.1
 */

export interface ProviderMetrics {
  readonly providerId: string;
  readonly totalRequests: number;
  readonly successfulRequests: number;
  readonly failedRequests: number;
  readonly cachedRequests: number;
  readonly averageLatencyMs: number;
  readonly p50LatencyMs: number;
  readonly p95LatencyMs: number;
  readonly p99LatencyMs: number;
  readonly errorRate: number;
  readonly cacheHitRate: number;
  readonly rateLimitHits: number;
  readonly lastRequestAt: Date | null;
  readonly lastErrorAt: Date | null;
  readonly uptimeSince: Date;
  readonly periodStart: Date;
}

export interface ProviderHealthStatus {
  readonly providerId: string;
  readonly status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  readonly latencyMs: number | null;
  readonly lastCheckAt: Date;
  readonly lastError: string | null;
  readonly lastErrorAt: Date | null;
  readonly consecutiveErrors: number;
  readonly totalRequests: number;
  readonly errorRate: number;
  readonly uptimePercentage: number;
  readonly details: Record<string, unknown>;
}

export interface ProviderCallRecord {
  readonly requestId: string;
  readonly timestamp: Date;
  readonly method: string;
  readonly path: string;
  readonly statusCode: number;
  readonly latencyMs: number;
  readonly fromCache: boolean;
  readonly retried: boolean;
  readonly error?: string;
}

export interface RateLimitInfo {
  readonly remaining: number;
  readonly limit: number;
  readonly resetAt: Date;
  readonly retryAfterMs: number | null;
}