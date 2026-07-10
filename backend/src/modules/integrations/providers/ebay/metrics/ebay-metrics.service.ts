/**
 * eBay SDK — Metrics Service
 * Tracks request counts, latencies, errors, and rate limits.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderMetrics, ProviderHealthStatus } from '../../framework/types';

interface LatencyBucket {
  count: number;
  totalMs: number;
}

export class EbayMetricsService {
  private totalRequests = 0;
  private successfulRequests = 0;
  private failedRequests = 0;
  private cachedRequests = 0;
  private rateLimitHits = 0;
  private consecutiveErrors = 0;
  private lastErrorAt: Date | null = null;
  private lastRequestAt: Date | null = null;
  private lastError: string | null = null;
  private readonly latencyBuckets: LatencyBucket[] = [];
  private readonly uptimeSince = new Date();
  private readonly maxLatencySamples = 1000;

  recordRequest(): void {
    this.totalRequests++;
    this.lastRequestAt = new Date();
  }

  recordSuccess(latencyMs: number): void {
    this.successfulRequests++;
    this.consecutiveErrors = 0;
    this.addLatencySample(latencyMs);
  }

  recordCached(): void {
    this.cachedRequests++;
    this.totalRequests++;
  }

  recordError(): void {
    this.failedRequests++;
    this.consecutiveErrors++;
    this.lastErrorAt = new Date();
  }

  recordRateLimitHit(): void {
    this.rateLimitHits++;
  }

  setLastError(message: string): void {
    this.lastError = message;
    this.lastErrorAt = new Date();
  }

  recordLatency(latencyMs: number): void {
    this.addLatencySample(latencyMs);
  }

  private addLatencySample(latencyMs: number): void {
    this.latencyBuckets.push({ count: 1, totalMs: latencyMs });
    if (this.latencyBuckets.length > this.maxLatencySamples) {
      this.latencyBuckets.shift();
    }
  }

  private getSortedLatencies(): number[] {
    const allLatencies: number[] = [];
    for (const bucket of this.latencyBuckets) {
      for (let i = 0; i < bucket.count; i++) {
        allLatencies.push(bucket.totalMs / bucket.count);
      }
    }
    return allLatencies.sort((a, b) => a - b);
  }

  private percentile(sorted: number[], p: number): number {
    if (sorted.length === 0) return 0;
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  getMetrics(): ProviderMetrics {
    const sorted = this.getSortedLatencies();
    const totalLatency = sorted.reduce((sum, l) => sum + l, 0);
    const averageLatency = sorted.length > 0 ? totalLatency / sorted.length : 0;

    return {
      providerId: 'ebay',
      totalRequests: this.totalRequests,
      successfulRequests: this.successfulRequests,
      failedRequests: this.failedRequests,
      cachedRequests: this.cachedRequests,
      averageLatencyMs: Math.round(averageLatency),
      p50LatencyMs: Math.round(this.percentile(sorted, 50)),
      p95LatencyMs: Math.round(this.percentile(sorted, 95)),
      p99LatencyMs: Math.round(this.percentile(sorted, 99)),
      errorRate: this.totalRequests > 0 ? this.failedRequests / this.totalRequests : 0,
      cacheHitRate: this.totalRequests > 0 ? this.cachedRequests / this.totalRequests : 0,
      rateLimitHits: this.rateLimitHits,
      lastRequestAt: this.lastRequestAt,
      lastErrorAt: this.lastErrorAt,
      uptimeSince: this.uptimeSince,
      periodStart: this.uptimeSince,
    };
  }

  getHealthStatus(latencyMs: number | null): ProviderHealthStatus {
    const metrics = this.getMetrics();
    const now = new Date();
    const uptimeMs = now.getTime() - this.uptimeSince.getTime();
    const uptimePct = uptimeMs > 0
      ? ((uptimeMs - (this.consecutiveErrors > 5 ? 30000 : 0)) / uptimeMs) * 100
      : 100;

    let status: ProviderHealthStatus['status'] = 'healthy';
    if (this.consecutiveErrors >= 5) status = 'unhealthy';
    else if (this.consecutiveErrors >= 2) status = 'degraded';
    else if (this.totalRequests === 0) status = 'unknown';

    return {
      providerId: 'ebay',
      status,
      latencyMs,
      lastCheckAt: now,
      lastError: this.lastError,
      lastErrorAt: this.lastErrorAt,
      consecutiveErrors: this.consecutiveErrors,
      totalRequests: metrics.totalRequests,
      errorRate: metrics.errorRate,
      uptimePercentage: Math.min(100, Math.max(0, uptimePct)),
      details: {
        averageLatencyMs: metrics.averageLatencyMs,
        p95LatencyMs: metrics.p95LatencyMs,
        cacheHitRate: metrics.cacheHitRate,
        rateLimitHits: metrics.rateLimitHits,
      },
    };
  }

  reset(): void {
    this.totalRequests = 0;
    this.successfulRequests = 0;
    this.failedRequests = 0;
    this.cachedRequests = 0;
    this.rateLimitHits = 0;
    this.consecutiveErrors = 0;
    this.lastErrorAt = null;
    this.lastRequestAt = null;
    this.lastError = null;
    this.latencyBuckets.length = 0;
  }
}