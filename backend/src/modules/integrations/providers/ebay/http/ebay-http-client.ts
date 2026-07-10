/**
 * eBay SDK — HTTP Client
 * Reusable HTTP client with timeout, retry, backoff, interceptors,
 * request ID generation, and rate limit tracking.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger } from '@nestjs/common';
import { EbayErrorMapper } from '../error';
import { EbaySdkError } from '../error/ebay-errors';
import { EBAY_CONSTANTS } from '../ebay.constants';
import { EbayMetricsService } from '../metrics/ebay-metrics.service';
import { EbayLoggerService } from '../logger/ebay-logger.service';
import { ProviderRequestOptions, ProviderResponse, RateLimitInfo } from '../../framework/types';
import { EbayRateLimitException } from '../error/ebay-errors';
import { randomUUID } from 'crypto';

type InterceptorFn = (
  request: RequestInit,
  requestId: string,
) => RequestInit | Promise<RequestInit>;

interface RateLimitState {
  remaining: number;
  limit: number;
  resetAt: number;
  windowStart: number;
}

export class EbayHttpClient {
  private readonly logger = new Logger(EbayHttpClient.name);
  private baseUrl: string;
  private accessToken: string | null = null;
  private interceptors: InterceptorFn[] = [];
  private rateLimitState: RateLimitState = {
    remaining: EBAY_CONSTANTS.DEFAULT_RATE_LIMIT_MAX,
    limit: EBAY_CONSTANTS.DEFAULT_RATE_LIMIT_MAX,
    resetAt: 0,
    windowStart: Date.now(),
  };

  constructor(
    baseUrl: string,
    private readonly config: {
      timeout: number;
      maxRetries: number;
      retryBaseDelay: number;
      retryMaxDelay: number;
    },
    private readonly metrics: EbayMetricsService,
    private readonly ebayLogger: EbayLoggerService,
  ) {
    this.baseUrl = baseUrl;
  }

  setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  addInterceptor(fn: InterceptorFn): void {
    this.interceptors.push(fn);
  }

  clearInterceptors(): void {
    this.interceptors = [];
  }

  getRateLimitInfo(): RateLimitInfo {
    return {
      remaining: this.rateLimitState.remaining,
      limit: this.rateLimitState.limit,
      resetAt: new Date(this.rateLimitState.resetAt),
      retryAfterMs: this.rateLimitState.remaining <= 0
        ? Math.max(0, this.rateLimitState.resetAt - Date.now())
        : null,
    };
  }

  async request<T>(
    options: ProviderRequestOptions,
  ): Promise<ProviderResponse<T>> {
    const requestId = options.requestId ?? randomUUID();
    const startTime = Date.now();

    this.ebayLogger.logRequest(requestId, options.method, options.path);

    let lastError: Error | null = null;
    let retried = false;

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      if (attempt > 0) {
        retried = true;
        const delay = this.calculateBackoff(attempt);
        this.logger.debug(`Retry ${attempt} after ${delay}ms for ${options.method} ${options.path}`);
        await this.sleep(delay);
      }

      try {
        const response = await this.executeRequest<T>(options, requestId, startTime);
        return response;
      } catch (error) {
        lastError = error as Error;

        if (this.shouldNotRetry(error as EbaySdkError, options)) {
          throw error;
        }

        if (error instanceof EbayRateLimitException && error.retryAfterMs) {
          await this.sleep(error.retryAfterMs);
          continue;
        }

        this.logger.warn(
          `Request failed (attempt ${attempt + 1}/${this.config.maxRetries + 1}): ${options.method} ${options.path} — ${(error as Error).message}`,
        );
      }
    }

    this.metrics.recordError();
    throw lastError ?? new Error('Request failed after all retries');
  }

  private async executeRequest<T>(
    options: ProviderRequestOptions,
    requestId: string,
    startTime: number,
  ): Promise<ProviderResponse<T>> {
    const url = this.buildUrl(options);
    let requestInit: RequestInit = {
      method: options.method,
      headers: this.buildHeaders(options),
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(options.timeout ?? this.config.timeout),
    };

    for (const interceptor of this.interceptors) {
      requestInit = await interceptor(requestInit, requestId);
    }

    this.metrics.recordRequest();
    const response = await fetch(url, requestInit);
    const latencyMs = Date.now() - startTime;

    this.updateRateLimitState(response.headers);
    this.ebayLogger.logResponse(requestId, options.method, options.path, response.status, latencyMs);

    if (!response.ok) {
      const body = await this.safeParseBody(response);
      const error = EbayErrorMapper.mapFromHttpStatus(
        response.status,
        body,
        options.path,
        requestId,
      );
      this.metrics.recordError();
      throw error;
    }

    const data = (await response.json()) as T;

    this.metrics.recordSuccess(latencyMs);
    this.metrics.recordLatency(latencyMs);

    return {
      data,
      statusCode: response.status,
      headers: this.extractHeaders(response),
      requestId,
      timestamp: new Date(),
      fromCache: false,
      latencyMs,
    };
  }

  private buildUrl(options: ProviderRequestOptions): string {
    let url = `${this.baseUrl}${options.path}`;
    if (options.params && Object.keys(options.params).length > 0) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(options.params)) {
        params.append(key, String(value));
      }
      url += `?${params.toString()}`;
    }
    return url;
  }

  private buildHeaders(options: ProviderRequestOptions): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Accept-Language': 'en-US',
      ...options.headers,
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    return headers;
  }

  private updateRateLimitState(headers: Headers): void {
    const remaining = headers.get('x-ratelimit-remaining');
    const limit = headers.get('x-ratelimit-limit');
    const reset = headers.get('x-ratelimit-reset');

    if (remaining !== null) this.rateLimitState.remaining = parseInt(remaining, 10);
    if (limit !== null) this.rateLimitState.limit = parseInt(limit, 10);
    if (reset !== null) this.rateLimitState.resetAt = parseInt(reset, 10) * 1000;

    if (Date.now() > this.rateLimitState.resetAt) {
      this.rateLimitState.windowStart = Date.now();
      this.rateLimitState.remaining = this.rateLimitState.limit;
    }
  }

  private extractHeaders(response: Response): Record<string, string> {
    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return headers;
  }

  private async safeParseBody(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      return { raw: await response.text().catch(() => '(unreadable body)') };
    }
  }

  private shouldNotRetry(error: EbaySdkError, options: ProviderRequestOptions): boolean {
    if (options.skipRetry) return true;
    if (error instanceof EbayRateLimitException && error.retryAfterMs) return false;
    if (error.statusCode === 400) return true;
    if (error.statusCode === 401) return true;
    if (error.statusCode === 403) return true;
    if (error.statusCode === 404) return true;
    return false;
  }

  private calculateBackoff(attempt: number): number {
    const jitter = Math.random() * 0.3 + 0.85;
    const delay = Math.min(
      this.config.retryBaseDelay * Math.pow(2, attempt - 1) * jitter,
      this.config.retryMaxDelay,
    );
    return Math.round(delay);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}