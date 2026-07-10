/**
 * Provider Framework — Provider Registry Interface
 * Manages registration and retrieval of all integration providers.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { IProvider } from './provider.interface';
import { ProviderHealthStatus, ProviderMetrics } from './types';

export interface IProviderRegistry {
  /** Register a new provider instance */
  register(provider: IProvider): void;
  /** Unregister and destroy a provider */
  unregister(providerId: string): Promise<void>;
  /** Get a provider by ID */
  get<T extends IProvider = IProvider>(providerId: string): T | undefined;
  /** Check if a provider is registered */
  has(providerId: string): boolean;
  /** List all registered provider IDs */
  listProviderIds(): string[];
  /** Get health status for all providers */
  getAllHealthStatuses(): Promise<ProviderHealthStatus[]>;
  /** Get health status for a specific provider */
  getHealthStatus(providerId: string): Promise<ProviderHealthStatus>;
  /** Get metrics for all providers */
  getAllMetrics(): ProviderMetrics[];
  /** Destroy all providers and clear registry */
  destroyAll(): Promise<void>;
}