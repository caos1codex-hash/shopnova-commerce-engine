/**
 * eBay SDK — Cache Service
 * Redis-backed caching for eBay API responses.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger } from '@nestjs/common';
import { ProviderResponse, RateLimitInfo } from '../../framework/types';
import Redis from 'ioredis';

interface CacheEntry<T> {
  data: T;
  statusCode: number;
  headers: Record<string, string>;
  cachedAt: number;
  ttl: number;
}

export class EbayCacheService {
  private readonly logger = new Logger(EbayCacheService.name);
  private readonly prefix = 'ebay:cache:';
  private enabled = false;
  private redis: Redis | null = null;

  constructor(redisUrl?: string, private readonly defaultTtl = 300) {
    if (redisUrl) {
      try {
        this.redis = new Redis(redisUrl, {
          maxRetriesPerRequest: 3,
          retryStrategy(times) {
            return Math.min(times * 200, 5000);
          },
          lazyConnect: true,
        });
        this.redis.on('error', (err) => {
          this.logger.warn(`Redis connection error: ${err.message}`);
          this.enabled = false;
        });
        this.redis.on('connect', () => {
          this.logger.log('Redis connected for eBay cache');
          this.enabled = true;
        });
        this.redis.connect().catch(() => {
          this.logger.warn('Redis connection failed — cache disabled');
        });
      } catch (error) {
        this.logger.warn(`Redis initialization failed: ${(error as Error).message}`);
      }
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async get<T>(key: string): Promise<ProviderResponse<T> | null> {
    if (!this.enabled || !this.redis) return null;

    try {
      const raw = await this.redis.get(`${this.prefix}${key}`);
      if (!raw) return null;

      const entry: CacheEntry<T> = JSON.parse(raw);

      if (Date.now() - entry.cachedAt > entry.ttl * 1000) {
        await this.delete(key);
        return null;
      }

      this.logger.debug(`Cache HIT: ${key}`);
      return {
        data: entry.data,
        statusCode: entry.statusCode,
        headers: entry.headers,
        requestId: 'cached',
        timestamp: new Date(entry.cachedAt),
        fromCache: true,
        latencyMs: 0,
      };
    } catch (error) {
      this.logger.warn(`Cache get failed for ${key}: ${(error as Error).message}`);
      return null;
    }
  }

  async set<T>(key: string, response: ProviderResponse<T>, ttl?: number): Promise<void> {
    if (!this.enabled || !this.redis) return;

    try {
      const entry: CacheEntry<T> = {
        data: response.data,
        statusCode: response.statusCode,
        headers: response.headers,
        cachedAt: Date.now(),
        ttl: ttl ?? this.defaultTtl,
      };
      await this.redis.setex(
        `${this.prefix}${key}`,
        ttl ?? this.defaultTtl,
        JSON.stringify(entry),
      );
      this.logger.debug(`Cache SET: ${key} (${ttl ?? this.defaultTtl}s)`);
    } catch (error) {
      this.logger.warn(`Cache set failed for ${key}: ${(error as Error).message}`);
    }
  }

  async delete(key: string): Promise<void> {
    if (!this.enabled || !this.redis) return;
    try {
      await this.redis.del(`${this.prefix}${key}`);
      this.logger.debug(`Cache DELETE: ${key}`);
    } catch (error) {
      this.logger.warn(`Cache delete failed for ${key}: ${(error as Error).message}`);
    }
  }

  async invalidatePattern(pattern: string): Promise<number> {
    if (!this.enabled || !this.redis) return 0;
    try {
      const stream = this.redis.scanStream({
        match: `${this.prefix}${pattern}`,
        count: 100,
      });
      const keys: string[] = [];
      return new Promise((resolve) => {
        stream.on('data', (resultKeys) => keys.push(...resultKeys));
        stream.on('end', async () => {
          if (keys.length > 0 && this.redis) {
            await this.redis.del(...keys);
            this.logger.log(`Cache invalidated ${keys.length} keys matching: ${pattern}`);
          }
          resolve(keys.length);
        });
      });
    } catch (error) {
      this.logger.warn(`Cache invalidation failed: ${error}`);
      return 0;
    }
  }

  async getRateLimitInfo(providerId: string): Promise<RateLimitInfo | null> {
    if (!this.enabled || !this.redis) return null;
    try {
      const raw = await this.redis.get(`ebay:ratelimit:${providerId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async setRateLimitInfo(providerId: string, info: RateLimitInfo): Promise<void> {
    if (!this.enabled || !this.redis) return;
    try {
      await this.redis.setex(
        `ebay:ratelimit:${providerId}`,
        3600,
        JSON.stringify(info),
      );
    } catch (error) {
      this.logger.warn(`Rate limit cache set failed: ${(error as Error).message}`);
    }
  }

  async destroy(): Promise<void> {
    if (this.redis) {
      this.redis.disconnect();
      this.redis = null;
      this.enabled = false;
    }
  }
}