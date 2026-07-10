/**
 * eBay SDK — Custom Exceptions
 * Maps eBay HTTP errors to domain-specific exceptions.
 * ShopNova Commerce Engine — Sprint 2.1
 */

export class EbaySdkError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly providerCode: string | null = null,
    public readonly path: string | null = null,
    public readonly requestId: string | null = null,
    public readonly details: unknown = null,
  ) {
    super(message);
    this.name = 'EbaySdkError';
  }
}

export class EbayRateLimitException extends EbaySdkError {
  public readonly retryAfterMs: number | null;
  constructor(
    message: string,
    retryAfterMs: number | null = null,
    path?: string,
    requestId?: string,
  ) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED', path, requestId);
    this.name = 'EbayRateLimitException';
    this.retryAfterMs = retryAfterMs;
  }
}

export class EbayAuthenticationException extends EbaySdkError {
  constructor(
    message: string,
    path?: string,
    requestId?: string,
    details?: unknown,
  ) {
    super(message, 401, 'AUTHENTICATION_FAILED', path, requestId, details);
    this.name = 'EbayAuthenticationException';
  }
}

export class EbayAuthorizationException extends EbaySdkError {
  constructor(
    message: string,
    path?: string,
    requestId?: string,
    details?: unknown,
  ) {
    super(message, 403, 'AUTHORIZATION_FAILED', path, requestId, details);
    this.name = 'EbayAuthorizationException';
  }
}

export class EbayResourceNotFoundException extends EbaySdkError {
  constructor(
    message: string,
    path?: string,
    requestId?: string,
  ) {
    super(message, 404, 'RESOURCE_NOT_FOUND', path, requestId);
    this.name = 'EbayResourceNotFoundException';
  }
}

export class EbayValidationException extends EbaySdkError {
  constructor(
    message: string,
    details?: unknown,
    path?: string,
    requestId?: string,
  ) {
    super(message, 400, 'VALIDATION_ERROR', path, requestId, details);
    this.name = 'EbayValidationException';
  }
}

export class EbayTimeoutException extends EbaySdkError {
  constructor(
    message: string,
    path?: string,
    timeoutMs?: number,
  ) {
    super(message, 0, 'TIMEOUT', path, null, { timeoutMs });
    this.name = 'EbayTimeoutException';
  }
}

export class EbayConnectionException extends EbaySdkError {
  constructor(message: string, path?: string) {
    super(message, 0, 'CONNECTION_ERROR', path);
    this.name = 'EbayConnectionException';
  }
}

export class EbayTokenExpiredException extends EbayAuthenticationException {
  constructor() {
    super('eBay access token has expired. Token refresh is required.');
    this.name = 'EbayTokenExpiredException';
  }
}

export class EbayQuotaExceededException extends EbaySdkError {
  constructor(
    message: string,
    path?: string,
    requestId?: string,
    details?: unknown,
  ) {
    super(message, 403, 'QUOTA_EXCEEDED', path, requestId, details);
    this.name = 'EbayQuotaExceededException';
  }
}