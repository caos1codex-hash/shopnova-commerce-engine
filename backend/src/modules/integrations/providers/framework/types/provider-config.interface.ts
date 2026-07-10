/**
 * Provider Framework — Core Configuration Types
 * ShopNova Commerce Engine — Sprint 2.1
 */

export interface ProviderConfig {
  /** Unique provider identifier (e.g., 'ebay', 'amazon') */
  readonly providerId: string;
  /** Human-readable provider name */
  readonly providerName: string;
  /** API base URL for sandbox environment */
  readonly sandboxBaseUrl: string;
  /** API base URL for production environment */
  readonly productionBaseUrl: string;
  /** OAuth authorization URL (sandbox) */
  readonly sandboxAuthUrl: string;
  /** OAuth authorization URL (production) */
  readonly productionAuthUrl: string;
  /** OAuth token URL (sandbox) */
  readonly sandboxTokenUrl: string;
  /** OAuth token URL (production) */
  readonly productionTokenUrl: string;
  /** Whether sandbox mode is enabled */
  readonly sandbox: boolean;
  /** Connection timeout in milliseconds */
  readonly timeout: number;
  /** Maximum number of retry attempts */
  readonly maxRetries: number;
  /** Base delay for exponential backoff in milliseconds */
  readonly retryBaseDelay: number;
  /** Maximum backoff delay in milliseconds */
  readonly retryMaxDelay: number;
  /** Rate limit — max requests per window */
  readonly rateLimitMax: number;
  /** Rate limit — window duration in seconds */
  readonly rateLimitWindowSeconds: number;
  /** Whether caching is enabled */
  readonly cacheEnabled: boolean;
  /** Default cache TTL in seconds */
  readonly cacheTtlSeconds: number;
}

export interface ProviderCredentials {
  readonly appId: string;
  readonly certId: string;
  readonly devId: string;
  readonly ruName: string;
  readonly clientSecret?: string;
}

export interface ProviderOAuthConfig {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
  readonly scopes: string[];
}

export interface OAuthTokenResponse {
  readonly accessToken: string;
  readonly refreshToken?: string;
  readonly expiresIn: number;
  readonly tokenType: string;
  readonly scope?: string;
}

export interface StoredOAuthToken {
  readonly accessToken: string;
  readonly refreshToken?: string;
  readonly expiresAt: Date;
  readonly scope?: string;
  readonly obtainedAt: Date;
}