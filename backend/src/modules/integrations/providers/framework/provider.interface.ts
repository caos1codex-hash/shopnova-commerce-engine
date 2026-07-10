/**
 * Provider Framework — Provider Interface
 * Every external integration must implement this interface.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import {
  ProviderConfig,
  ProviderHealthStatus,
  ProviderMetrics,
  ProviderResponse,
  ProviderRequestOptions,
} from './types';

export interface IProvider {
  /** Unique provider identifier */
  readonly providerId: string;
  /** Human-readable provider name */
  readonly providerName: string;
  /** Check if the provider is properly configured and ready */
  isConfigured(): boolean;
  /** Perform a health check against the provider's API */
  healthCheck(): Promise<ProviderHealthStatus>;
  /** Get current provider metrics */
  getMetrics(): ProviderMetrics;
  /** Get provider configuration (sanitized — no secrets) */
  getConfig(): Omit<ProviderConfig, 'clientSecret'>;
  /** Reset provider metrics (for testing or rotation) */
  resetMetrics(): void;
  /** Execute a raw API request through the provider */
  request<T>(options: ProviderRequestOptions): Promise<ProviderResponse<T>>;
  /** Clean up resources (connections, timers, listeners) */
  destroy(): Promise<void>;
}