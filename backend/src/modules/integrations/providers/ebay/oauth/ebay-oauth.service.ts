/**
 * eBay SDK — OAuth Service
 * Handles Client Credentials and Authorization Code flows.
 * Token storage uses the database Integration model with encrypted fields.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/common/prisma/prisma.service';
import { EbayHttpClient } from '../http/ebay-http-client';
import { EbayAuthenticationException, EbayTokenExpiredException } from '../error';
import { EBAY_CONSTANTS } from '../ebay.constants';
import { EbayMetricsService } from '../metrics/ebay-metrics.service';
import { EbayLoggerService } from '../logger/ebay-logger.service';
import { OAuthTokenResponse, StoredOAuthToken, ProviderOAuthConfig } from '../../framework/types';

interface EbayTokenPayload {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope?: string;
}

export class EbayOAuthService {
  private readonly logger = new Logger(EbayOAuthService.name);
  private readonly httpClient: EbayHttpClient;
  private cachedToken: StoredOAuthToken | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly metrics: EbayMetricsService,
    private readonly ebayLogger: EbayLoggerService,
    private readonly sandbox: boolean,
  ) {
    const tokenUrl = sandbox
      ? EBAY_CONSTANTS.SANDBOX.TOKEN_URL
      : EBAY_CONSTANTS.PRODUCTION.TOKEN_URL;

    this.httpClient = new EbayHttpClient(
      tokenUrl,
      {
        timeout: EBAY_CONSTANTS.DEFAULT_TIMEOUT_MS,
        maxRetries: 2,
        retryBaseDelay: EBAY_CONSTANTS.DEFAULT_RETRY_BASE_DELAY_MS,
        retryMaxDelay: EBAY_CONSTANTS.DEFAULT_RETRY_MAX_DELAY_MS,
      },
      metrics,
      ebayLogger,
    );
  }

  private getOAuthConfig(): ProviderOAuthConfig {
    const clientId = this.config.get<string>('EBAY_APP_ID');
    const clientSecret = this.config.get<string>('EBAY_CERT_ID');
    const redirectUri = this.config.get<string>('EBAY_RU_NAME', '');

    if (!clientId || !clientSecret) {
      throw new Error('eBay OAuth credentials not configured (EBAY_APP_ID / EBAY_CERT_ID)');
    }

    return {
      clientId,
      clientSecret,
      redirectUri,
      scopes: [EBAY_CONSTANTS.SCOPES.BROWSE],
    };
  }

  /**
   * Client Credentials flow — app-level token, no user consent.
   * Used for Browse API and public endpoints.
   */
  async getClientCredentialsToken(): Promise<StoredOAuthToken> {
    const cached = this.getValidCachedToken('client_credentials');
    if (cached) return cached;

    const oauthConfig = this.getOAuthConfig();
    this.ebayLogger.logOAuth('Requesting Client Credentials token');

    const response = await this.httpClient.request<EbayTokenPayload>({
      method: 'POST',
      path: '',
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        scope: oauthConfig.scopes.join(' '),
      }).toString(),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${oauthConfig.clientId}:${oauthConfig.clientSecret}`).toString('base64')}`,
      },
      skipRetry: false,
    });

    const token = this.mapToStoredToken(response.data, 'client_credentials');
    this.cachedToken = token;
    await this.persistToken(token, 'client_credentials');

    this.ebayLogger.logOAuth('Client Credentials token obtained successfully');
    return token;
  }

  /**
   * Authorization Code flow — user-level token with consent.
   * Step 1: Generate the authorization URL to redirect the user.
   */
  getAuthorizationUrl(state: string, scopes?: string[]): string {
    const oauthConfig = this.getOAuthConfig();
    const authUrl = this.sandbox
      ? EBAY_CONSTANTS.SANDBOX.AUTH_URL
      : EBAY_CONSTANTS.PRODUCTION.AUTH_URL;

    const params = new URLSearchParams({
      client_id: oauthConfig.clientId,
      response_type: 'code',
      redirect_uri: oauthConfig.redirectUri,
      state,
      scope: (scopes ?? oauthConfig.scopes).join(' '),
    });

    return `${authUrl}?${params.toString()}`;
  }

  /**
   * Authorization Code flow — Step 2: Exchange code for tokens.
   */
  async exchangeAuthorizationCode(code: string): Promise<StoredOAuthToken> {
    const oauthConfig = this.getOAuthConfig();
    this.ebayLogger.logOAuth('Exchanging authorization code for tokens');

    const response = await this.httpClient.request<EbayTokenPayload>({
      method: 'POST',
      path: '',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: oauthConfig.redirectUri,
      }).toString(),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${oauthConfig.clientId}:${oauthConfig.clientSecret}`).toString('base64')}`,
      },
    });

    const token = this.mapToStoredToken(response.data, 'authorization_code');
    this.cachedToken = token;
    await this.persistToken(token, 'authorization_code');

    this.ebayLogger.logOAuth('Authorization code exchanged successfully');
    return token;
  }

  /**
   * Refresh an existing token using the refresh token.
   */
  async refreshToken(refreshToken: string): Promise<StoredOAuthToken> {
    const oauthConfig = this.getOAuthConfig();
    this.ebayLogger.logOAuth('Refreshing access token');

    const response = await this.httpClient.request<EbayTokenPayload>({
      method: 'POST',
      path: '',
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        scope: oauthConfig.scopes.join(' '),
      }).toString(),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${oauthConfig.clientId}:${oauthConfig.clientSecret}`).toString('base64')}`,
      },
    });

    const token = this.mapToStoredToken(response.data, 'refresh');
    this.cachedToken = token;
    await this.persistToken(token, 'refresh');

    this.ebayLogger.logOAuth('Token refreshed successfully');
    return token;
  }

  /**
   * Get a valid access token, refreshing automatically if needed.
   */
  async getValidAccessToken(): Promise<string> {
    if (this.cachedToken && !this.isTokenExpired(this.cachedToken)) {
      return this.cachedToken.accessToken;
    }

    const stored = await this.loadTokenFromDb();
    if (stored && !this.isTokenExpired(stored)) {
      this.cachedToken = stored;
      return stored.accessToken;
    }

    if (stored?.refreshToken) {
      try {
        const refreshed = await this.refreshToken(stored.refreshToken);
        return refreshed.accessToken;
      } catch (error) {
        this.logger.warn(`Token refresh failed, falling back to client credentials: ${(error as Error).message}`);
      }
    }

    const token = await this.getClientCredentialsToken();
    return token.accessToken;
  }

  private getValidCachedToken(grantType: string): StoredOAuthToken | null {
    if (this.cachedToken && !this.isTokenExpired(this.cachedToken)) {
      return this.cachedToken;
    }
    return null;
  }

  private isTokenExpired(token: StoredOAuthToken): boolean {
    const bufferMs = EBAY_CONSTANTS.TOKEN_EXPIRY_BUFFER_SECONDS * 1000;
    return Date.now() >= token.expiresAt.getTime() - bufferMs;
  }

  private mapToStoredToken(payload: EbayTokenPayload, grantType: string): StoredOAuthToken {
    const expiresInMs = (payload.expires_in ?? 7200) * 1000;
    return {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
      expiresAt: new Date(Date.now() + expiresInMs),
      scope: payload.scope,
      obtainedAt: new Date(),
    };
  }

  private async persistToken(token: StoredOAuthToken, grantType: string): Promise<void> {
    try {
      await this.prisma.integration.updateMany({
        where: { provider: 'EBAY' },
        data: {
          credentials: {
            accessToken: token.accessToken,
            refreshToken: token.refreshToken ?? null,
            expiresAt: token.expiresAt.toISOString(),
            scope: token.scope ?? null,
            grantType,
            obtainedAt: token.obtainedAt.toISOString(),
          },
          lastSyncAt: new Date(),
        },
      });
    } catch (error) {
      this.logger.error(`Failed to persist token: ${(error as Error).message}`);
    }
  }

  private async loadTokenFromDb(): Promise<StoredOAuthToken | null> {
    try {
      const integration = await this.prisma.integration.findFirst({
        where: { provider: 'EBAY' },
      });
      const creds = integration?.credentials as Record<string, unknown> | null;
      if (!creds?.accessToken || !creds?.expiresAt) return null;
      return {
        accessToken: creds.accessToken as string,
        refreshToken: (creds.refreshToken as string) ?? undefined,
        expiresAt: new Date(creds.expiresAt as string),
        scope: (creds.scope as string) ?? undefined,
        obtainedAt: creds.obtainedAt ? new Date(creds.obtainedAt as string) : new Date(),
      };
    } catch (error) {
      this.logger.error(`Failed to load token from DB: ${(error as Error).message}`);
      return null;
    }
  }
}