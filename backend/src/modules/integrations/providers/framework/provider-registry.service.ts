/**
 * Provider Framework — Provider Registry Service
 * Singleton service that manages all registered integration providers.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { IProviderRegistry } from './provider-registry.interface';
import { IProvider } from './provider.interface';
import { ProviderHealthStatus, ProviderMetrics } from './types';

@Injectable()
export class ProviderRegistryService implements IProviderRegistry, OnModuleDestroy {
  private readonly logger = new Logger(ProviderRegistryService.name);
  private readonly providers = new Map<string, IProvider>();

  register(provider: IProvider): void {
    if (this.providers.has(provider.providerId)) {
      this.logger.warn(
        `Provider "${provider.providerId}" is already registered. Replacing...`,
      );
      this.providers.get(provider.providerId)?.destroy().catch((err) => {
        this.logger.error(
          `Failed to destroy previous instance of "${provider.providerId}": ${err.message}`,
        );
      });
    }
    this.providers.set(provider.providerId, provider);
    this.logger.log(`Provider "${provider.providerId}" registered successfully`);
  }

  async unregister(providerId: string): Promise<void> {
    const provider = this.providers.get(providerId);
    if (!provider) {
      this.logger.warn(`Provider "${providerId}" not found for unregistration`);
      return;
    }
    await provider.destroy();
    this.providers.delete(providerId);
    this.logger.log(`Provider "${providerId}" unregistered and destroyed`);
  }

  get<T extends IProvider = IProvider>(providerId: string): T | undefined {
    return this.providers.get(providerId) as T | undefined;
  }

  has(providerId: string): boolean {
    return this.providers.has(providerId);
  }

  listProviderIds(): string[] {
    return Array.from(this.providers.keys());
  }

  async getAllHealthStatuses(): Promise<ProviderHealthStatus[]> {
    const statuses: ProviderHealthStatus[] = [];
    for (const [id, provider] of this.providers) {
      try {
        const status = await provider.healthCheck();
        statuses.push(status);
      } catch (error) {
        const err = error as Error;
        statuses.push({
          providerId: id,
          status: 'unhealthy',
          latencyMs: null,
          lastCheckAt: new Date(),
          lastError: err.message,
          lastErrorAt: new Date(),
          consecutiveErrors: 0,
          totalRequests: 0,
          errorRate: 1,
          uptimePercentage: 0,
          details: { error: err.message },
        });
      }
    }
    return statuses;
  }

  async getHealthStatus(providerId: string): Promise<ProviderHealthStatus> {
    const provider = this.providers.get(providerId);
    if (!provider) {
      throw new Error(`Provider "${providerId}" not found`);
    }
    return provider.healthCheck();
  }

  getAllMetrics(): ProviderMetrics[] {
    return Array.from(this.providers.values()).map((p) => p.getMetrics());
  }

  async destroyAll(): Promise<void> {
    const destroyPromises = Array.from(this.providers.entries()).map(
      async ([id, provider]) => {
        try {
          await provider.destroy();
          this.logger.log(`Provider "${id}" destroyed`);
        } catch (error) {
          const err = error as Error;
          this.logger.error(`Failed to destroy "${id}": ${err.message}`);
        }
      },
    );
    await Promise.allSettled(destroyPromises);
    this.providers.clear();
    this.logger.log('All providers destroyed and registry cleared');
  }

  async onModuleDestroy(): Promise<void> {
    await this.destroyAll();
  }
}