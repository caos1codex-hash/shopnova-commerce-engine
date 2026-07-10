/**
 * Provider Framework — Response & Request Types
 * ShopNova Commerce Engine — Sprint 2.1
 */

export interface ProviderResponse<T> {
  readonly data: T;
  readonly statusCode: number;
  readonly headers: Record<string, string>;
  readonly requestId: string;
  readonly timestamp: Date;
  readonly fromCache: boolean;
  readonly latencyMs: number;
}

export interface ProviderRequestOptions {
  readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  readonly path: string;
  readonly body?: unknown;
  readonly headers?: Record<string, string>;
  readonly params?: Record<string, string | number | boolean>;
  readonly timeout?: number;
  readonly skipCache?: boolean;
  readonly skipRetry?: boolean;
  readonly requestId?: string;
  readonly metadata?: Record<string, string>;
}

export interface ProviderApiError {
  readonly code: string;
  readonly message: string;
  readonly details?: unknown;
  readonly statusCode: number;
  readonly providerCode?: string;
  readonly timestamp: Date;
  readonly path?: string;
  readonly requestId?: string;
}

export interface PaginationOptions {
  readonly page?: number;
  readonly limit?: number;
  readonly offset?: number;
  readonly sort?: string;
  readonly sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedResponse<T> {
  readonly data: T[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly hasNext: boolean;
  readonly hasPrevious: boolean;
}