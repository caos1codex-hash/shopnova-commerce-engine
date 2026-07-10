/**
 * eBay SDK — Provider Monitor Service
 * Aggregates metrics from all SDK components for observability.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger } from '@nestjs/common';
import { ProviderHealthStatus, ProviderMetrics } from '../../framework/types';
import { EbayMetricsService } from '../metrics/ebay-metrics.service';
import { EbayHttpClient } from '../http/ebay-http-client';
import { EbayCacheService } from '../cache/ebay-cache.service';
import { EbayOAuthService } from '../oauth/ebay-oauth.service';

export interface MonitorSnapshot {
  timestamp: Date;
  health: ProviderHealthStatus;
  metrics: ProviderMetrics;
  rateLimit: {
    remaining: number;
    limit: number;
    resetAt: Date | null;
    retryAfterMs: number | null;
  } | null;
  cache: {
    enabled: boolean;
  };
}

export class EbayMonitorService {
  private readonly logger = new Logger(EbayMonitorService.name);
  private lastHealthCheck: ProviderHealthStatus | null = null;
  private lastHealthCheckAt: Date | null = null;
  private sandbox: boolean;

  constructor(
    private readonly baseUrl: string,
    private readonly httpClient: EbayHttpClient,
    private readonly metrics: EbayMetricsService,
    private readonly cache: EbayCacheService,
    private readonly oauth: EbayOAuthService,
    sandbox: boolean,
  ) {
    this.sandbox = sandbox;
  }

  async getSnapshot(): Promise<MonitorSnapshot> {
    const health = await this.checkHealth();
    const metrics = this.metrics.getMetrics();

    return {
      timestamp: new Date(),
      health,
      metrics,
      rateLimit: this.httpClient.getRateLimitInfo(),
      cache: { enabled: this.cache.isEnabled() },
    };
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    const startTime = Date.now();
    let latencyMs: number | null = null;

    try {
      const token = await this.oauth.getValidAccessToken();
      if (!token) {
        const health = this.metrics.getHealthStatus(null);
        health.details.noToken = true;
        this.lastHealthCheck = health;
        this.lastHealthCheckAt = new Date();
        return health;
      }

      const checkUrl = `${this.baseUrl}/sell/marketplace_insights/v1_beta/tasks`;
      const response = await fetch(checkUrl, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });

      latencyMs = Date.now() - startTime;

      if (!response.ok && response.status !== 404) {
        this.metrics.recordError();
        this.metrics.setLastError(`Health check returned ${response.status}`);
        const health = this.metrics.getHealthStatus(latencyMs);
        this.lastHealthCheck = health;
        this.lastHealthCheckAt = new Date();
        return health;
      }

      this.metrics.recordSuccess(latencyMs);
      const health = this.metrics.getHealthStatus(latencyMs);
      this.lastHealthCheck = health;
      this.lastHealthCheckAt = new Date();
      return health;
    } catch (error) {
      latencyMs = Date.now() - startTime;
      this.metrics.recordError();
      this.metrics.setLastError((error as Error).message);

      const health: ProviderHealthStatus = {
        providerId: 'ebay',
        status: 'unhealthy',
        latencyMs,
        lastCheckAt: new Date(),
        lastError: (error as Error).message,
        lastErrorAt: new Date(),
        consecutiveErrors: 0,
        totalRequests: 0,
        errorRate: 1,
        uptimePercentage: 0,
        details: { error: (error as Error).message },
      };

      this.lastHealthCheck = health;
      this.lastHealthCheckAt = new Date();
      return health;
    }
  }

  getLastHealthCheck(): ProviderHealthStatus | null {
    return this.lastHealthCheck;
  }

  getLastHealthCheckAt(): Date | null {
    return this.lastHealthCheckAt;
  }

  getMetrics(): ProviderMetrics {
    return this.metrics.getMetrics();
  }
}