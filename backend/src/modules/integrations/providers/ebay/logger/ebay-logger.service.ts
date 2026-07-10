/**
 * eBay SDK — Logger Service
 * Structured logging for all eBay SDK operations.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger } from '@nestjs/common';

export class EbayLoggerService {
  private readonly logger = new Logger('EbaySDK');

  logRequest(requestId: string, method: string, path: string): void {
    this.logger.log(`[${requestId.substring(0, 8)}] → ${method} ${path}`);
  }

  logResponse(
    requestId: string,
    method: string,
    path: string,
    statusCode: number,
    latencyMs: number,
  ): void {
    const level = statusCode >= 400 ? 'warn' : 'log';
    this.logger[level](
      `[${requestId.substring(0, 8)}] ← ${method} ${path} ${statusCode} (${latencyMs}ms)`,
    );
  }

  logOAuth(action: string, details?: Record<string, unknown>): void {
    this.logger.log(`[OAuth] ${action}${details ? ` — ${JSON.stringify(details)}` : ''}`);
  }

  logCacheHit(key: string): void {
    this.logger.debug(`[Cache] HIT: ${key}`);
  }

  logCacheMiss(key: string): void {
    this.logger.debug(`[Cache] MISS: ${key}`);
  }

  logCacheInvalidation(pattern: string, count: number): void {
    this.logger.log(`[Cache] Invalidated ${count} keys: ${pattern}`);
  }

  logRetry(attempt: number, maxRetries: number, path: string, reason: string): void {
    this.logger.warn(
      `[Retry] Attempt ${attempt}/${maxRetries} for ${path} — ${reason}`,
    );
  }

  logRateLimit(remaining: number, limit: number, resetAt: Date): void {
    if (remaining < limit * 0.1) {
      this.logger.warn(
        `[RateLimit] Low: ${remaining}/${limit} remaining, resets at ${resetAt.toISOString()}`,
      );
    } else {
      this.logger.debug(
        `[RateLimit] ${remaining}/${limit} remaining, resets at ${resetAt.toISOString()}`,
      );
    }
  }

  logError(requestId: string, error: Error, path?: string): void {
    this.logger.error(
      `[${requestId.substring(0, 8)}] ERROR ${path ?? ''} — ${error.name}: ${error.message}`,
      error.stack,
    );
  }

  logHealthCheck(status: string, latencyMs: number | null): void {
    this.logger.log(`[Health] Status: ${status}${latencyMs !== null ? ` (${latencyMs}ms)` : ''}`);
  }
}