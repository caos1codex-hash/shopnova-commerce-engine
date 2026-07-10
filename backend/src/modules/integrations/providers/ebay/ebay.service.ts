/**
 * eBay SDK — Main Service
 * Implements IProvider and orchestrates all SDK components.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/common/prisma/prisma.service';
import type { IProvider } from '../framework/provider.interface';
import type {
  ProviderConfig,
  ProviderResponse,
  ProviderRequestOptions,
  ProviderHealthStatus,
  ProviderMetrics,
  RateLimitInfo,
} from '../framework/types';
import { EBAY_CONSTANTS } from './ebay.constants';
import { EbayHttpClient } from './http';
import { EbayOAuthService } from './oauth';
import { EbayCacheService } from './cache';
import { EbayMetricsService } from './metrics';
import { EbayLoggerService } from './logger';
import { EbayMonitorService } from './monitor/ebay-monitor.service';
import { BrowseApiService } from './api/browse-api.service';
import { CatalogApiService } from './api/catalog-api.service';
import { InventoryApiService } from './api/inventory-api.service';
import { AccountApiService } from './api/account-api.service';
import { FulfillmentApiService } from './api/fulfillment-api.service';
import { AnalyticsApiService } from './api/analytics-api.service';
import { NotificationApiService } from './api/notification-api.service';
import { IdentityApiService } from './api/identity-api.service';

@Injectable()
export class EbayService implements IProvider, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EbayService.name);
  readonly providerId = 'ebay';
  readonly providerName = 'eBay';
  private sandbox: boolean;

  private httpClient!: EbayHttpClient;
  private metrics!: EbayMetricsService;
  private ebayLogger!: EbayLoggerService;
  private cache!: EbayCacheService;
  private oauth!: EbayOAuthService;
  private monitor!: EbayMonitorService;

  private _browse!: BrowseApiService;
  private _catalog!: CatalogApiService;
  private _inventory!: InventoryApiService;
  private _account!: AccountApiService;
  private _fulfillment!: FulfillmentApiService;
  private _analytics!: AnalyticsApiService;
  private _notification!: NotificationApiService;
  private _identity!: IdentityApiService;

  get browse() { return this._browse; }
  get catalog() { return this._catalog; }
  get inventory() { return this._inventory; }
  get account() { return this._account; }
  get fulfillment() { return this._fulfillment; }
  get analytics() { return this._analytics; }
  get notification() { return this._notification; }
  get identity() { return this._identity; }

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.sandbox = this.configService.get<string>('NODE_ENV') !== 'production';
  }

  async onModuleInit(): Promise<void> {
    this.sandbox = this.configService.get<string>('NODE_ENV') !== 'production';
    const appId = this.configService.get<string>('EBAY_APP_ID');
    const certId = this.configService.get<string>('EBAY_CERT_ID');

    if (!appId || !certId) {
      this.logger.warn(
        'eBay SDK not configured (missing EBAY_APP_ID or EBAY_CERT_ID). Provider will be disabled.',
      );
      return;
    }

    this.metrics = new EbayMetricsService();
    this.ebayLogger = new EbayLoggerService();

    const baseUrl = this.sandbox
      ? EBAY_CONSTANTS.SANDBOX.BASE_URL
      : EBAY_CONSTANTS.PRODUCTION.BASE_URL;

    this.httpClient = new EbayHttpClient(
      baseUrl,
      {
        timeout: this.configService.get<number>('EBAY_TIMEOUT_MS') ?? EBAY_CONSTANTS.DEFAULT_TIMEOUT_MS,
        maxRetries: this.configService.get<number>('EBAY_MAX_RETRIES') ?? EBAY_CONSTANTS.DEFAULT_MAX_RETRIES,
        retryBaseDelay: EBAY_CONSTANTS.DEFAULT_RETRY_BASE_DELAY_MS,
        retryMaxDelay: EBAY_CONSTANTS.DEFAULT_RETRY_MAX_DELAY_MS,
      },
      this.metrics,
      this.ebayLogger,
    );

    const redisUrl = this.configService.get<string>('REDIS_URL');
    const cacheTtl = this.configService.get<number>('EBAY_CACHE_TTL') ?? EBAY_CONSTANTS.DEFAULT_CACHE_TTL_SECONDS;
    this.cache = new EbayCacheService(redisUrl, cacheTtl);

    this.oauth = new EbayOAuthService(
      this.configService,
      this.prisma,
      this.metrics,
      this.ebayLogger,
      this.sandbox,
    );

    this.monitor = new EbayMonitorService(
      baseUrl,
      this.httpClient,
      this.metrics,
      this.cache,
      this.oauth,
      this.sandbox,
    );

    this._browse = new BrowseApiService(this.httpClient);
    this._catalog = new CatalogApiService(this.httpClient);
    this._inventory = new InventoryApiService(this.httpClient);
    this._account = new AccountApiService(this.httpClient);
    this._fulfillment = new FulfillmentApiService(this.httpClient);
    this._analytics = new AnalyticsApiService(this.httpClient);
    this._notification = new NotificationApiService(this.httpClient);
    this._identity = new IdentityApiService(this.httpClient);

    this.httpClient.addInterceptor(async (req) => {
      if (this.oauth) {
        const token = await this.oauth.getValidAccessToken();
        if (token) {
          this.httpClient.setAccessToken(token);
        }
      }
      return req;
    });

    this.logger.log(
      `eBay SDK initialized (mode: ${this.sandbox ? 'SANDBOX' : 'PRODUCTION'})`,
    );
  }

  isConfigured(): boolean {
    const appId = this.configService.get<string>('EBAY_APP_ID');
    const certId = this.configService.get<string>('EBAY_CERT_ID');
    return !!(appId && certId);
  }

  async healthCheck(): Promise<ProviderHealthStatus> {
    if (!this.isConfigured()) {
      return {
        providerId: this.providerId,
        status: 'unknown',
        latencyMs: null,
        lastCheckAt: new Date(),
        lastError: 'eBay SDK not configured (missing credentials)',
        lastErrorAt: null,
        consecutiveErrors: 0,
        totalRequests: 0,
        errorRate: 0,
        uptimePercentage: 0,
        details: { notConfigured: true },
      };
    }
    return this.monitor.checkHealth();
  }

  getMetrics(): ProviderMetrics {
    return this.metrics ? this.metrics.getMetrics() : this.getEmptyMetrics();
  }

  getConfig(): Omit<ProviderConfig, 'clientSecret'> {
    return {
      providerId: this.providerId,
      providerName: this.providerName,
      sandboxBaseUrl: EBAY_CONSTANTS.SANDBOX.BASE_URL,
      productionBaseUrl: EBAY_CONSTANTS.PRODUCTION.BASE_URL,
      sandboxAuthUrl: EBAY_CONSTANTS.SANDBOX.AUTH_URL,
      productionAuthUrl: EBAY_CONSTANTS.PRODUCTION.AUTH_URL,
      sandboxTokenUrl: EBAY_CONSTANTS.SANDBOX.TOKEN_URL,
      productionTokenUrl: EBAY_CONSTANTS.PRODUCTION.TOKEN_URL,
      sandbox: this.sandbox,
      timeout: EBAY_CONSTANTS.DEFAULT_TIMEOUT_MS,
      maxRetries: EBAY_CONSTANTS.DEFAULT_MAX_RETRIES,
      retryBaseDelay: EBAY_CONSTANTS.DEFAULT_RETRY_BASE_DELAY_MS,
      retryMaxDelay: EBAY_CONSTANTS.DEFAULT_RETRY_MAX_DELAY_MS,
      rateLimitMax: EBAY_CONSTANTS.DEFAULT_RATE_LIMIT_MAX,
      rateLimitWindowSeconds: EBAY_CONSTANTS.DEFAULT_RATE_LIMIT_WINDOW_SECONDS,
      cacheEnabled: this.cache?.isEnabled() ?? false,
      cacheTtlSeconds: EBAY_CONSTANTS.DEFAULT_CACHE_TTL_SECONDS,
    };
  }

  getRateLimitInfo(): RateLimitInfo | null {
    return this.httpClient?.getRateLimitInfo() ?? null;
  }

  async request<T>(options: ProviderRequestOptions): Promise<ProviderResponse<T>> {
    return this.executeWithCache<T>(options);
  }

  getMonitor() {
    return this.monitor;
  }

  getCache() {
    return this.cache;
  }

  getOAuthService() {
    return this.oauth;
  }

  resetMetrics(): void {
    this.metrics?.reset();
  }

  async destroy(): Promise<void> {
    await this.cache?.destroy();
    this.logger.log('eBay SDK destroyed');
  }

  async onModuleDestroy(): Promise<void> {
    await this.destroy();
  }

  private async executeWithCache<T>(
    options: ProviderRequestOptions,
  ): Promise<ProviderResponse<T>> {
    if (options.skipCache || !this.cache?.isEnabled() || options.method !== 'GET') {
      return this.httpClient.request<T>(options);
    }

    const cacheKey = `req:${options.method}:${options.path}:${JSON.stringify(options.params ?? {})}`;

    const cached = await this.cache.get<T>(cacheKey);
    if (cached) {
      this.metrics.recordCached();
      return cached;
    }

    const response = await this.httpClient.request<T>(options);
    await this.cache.set(cacheKey, response);
    return response;
  }

  private getEmptyMetrics(): ProviderMetrics {
    const now = new Date();
    return {
      providerId: 'ebay',
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      cachedRequests: 0,
      averageLatencyMs: 0,
      p50LatencyMs: 0,
      p95LatencyMs: 0,
      p99LatencyMs: 0,
      errorRate: 0,
      cacheHitRate: 0,
      rateLimitHits: 0,
      lastRequestAt: null,
      lastErrorAt: null,
      uptimeSince: now,
      periodStart: now,
    };
  }
}