/**
 * eBay SDK — Error Mapper
 * Transforms raw HTTP errors and eBay API error responses into typed exceptions.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { Logger } from '@nestjs/common';
import {
  EbaySdkError,
  EbayRateLimitException,
  EbayAuthenticationException,
  EbayAuthorizationException,
  EbayResourceNotFoundException,
  EbayValidationException,
  EbayTimeoutException,
  EbayConnectionException,
  EbayQuotaExceededException,
} from './ebay-errors';

interface EbayErrorResponse {
  errors?: Array<{
    errorId: number;
    domain: string;
    subdomain: string;
    severity: string;
    category: string;
    message: string;
    longMessage?: string;
    parameter?: Array<{ field: string; value: string }>;
  }>;
}

export class EbayErrorMapper {
  private static readonly logger = new Logger(EbayErrorMapper.name);

  static mapFromHttpError(
    error: unknown,
    path?: string,
    requestId?: string,
  ): EbaySdkError {
    if (error instanceof EbaySdkError) {
      return error;
    }

    const err = error as Error & { code?: string; response?: unknown };

    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      return new EbayConnectionException(
        `Cannot connect to eBay API: ${err.message}`,
        path,
      );
    }

    if (err.code === 'ETIMEDOUT' || err.name === 'TimeoutError') {
      return new EbayTimeoutException(
        `eBay API request timed out: ${err.message}`,
        path,
      );
    }

    if (err.code === 'ABORTED') {
      return new EbayTimeoutException(
        'eBay API request was aborted',
        path,
      );
    }

    return new EbaySdkError(
      `Unexpected eBay API error: ${err.message}`,
      0,
      err.code ?? 'UNKNOWN',
      path,
      requestId,
    );
  }

  static mapFromHttpStatus(
    statusCode: number,
    body: unknown,
    path?: string,
    requestId?: string,
  ): EbaySdkError {
    const ebayResponse = body as EbayErrorResponse;
    const primaryError = ebayResponse?.errors?.[0];
    const message = primaryError?.longMessage ?? primaryError?.message ?? this.getDefaultMessage(statusCode);

    switch (statusCode) {
      case 400:
        return new EbayValidationException(
          message,
          ebayResponse?.errors ?? null,
          path,
          requestId,
        );

      case 401:
        return new EbayAuthenticationException(
          message,
          path,
          requestId,
          ebayResponse?.errors,
        );

      case 403: {
        if (this.isQuotaError(ebayResponse)) {
          return new EbayQuotaExceededException(
            message,
            path,
            requestId,
            ebayResponse?.errors,
          );
        }
        return new EbayAuthorizationException(
          message,
          path,
          requestId,
          ebayResponse?.errors,
        );
      }

      case 404:
        return new EbayResourceNotFoundException(message, path, requestId);

      case 429: {
        const retryAfterMs = this.extractRetryAfter(ebayResponse);
        return new EbayRateLimitException(
          message,
          retryAfterMs,
          path,
          requestId,
        );
      }

      case 500:
        return new EbaySdkError(
          `eBay internal server error: ${message}`,
          500,
          'INTERNAL_SERVER_ERROR',
          path,
          requestId,
          ebayResponse?.errors,
        );

      case 503:
        return new EbaySdkError(
          `eBay service unavailable: ${message}`,
          503,
          'SERVICE_UNAVAILABLE',
          path,
          requestId,
          ebayResponse?.errors,
        );

      default:
        return new EbaySdkError(
          `eBay API error (${statusCode}): ${message}`,
          statusCode,
          'API_ERROR',
          path,
          requestId,
          ebayResponse?.errors,
        );
    }
  }

  private static getDefaultMessage(statusCode: number): string {
    const messages: Record<number, string> = {
      400: 'Bad request — invalid parameters',
      401: 'Authentication failed — invalid or expired token',
      403: 'Authorization failed — insufficient permissions',
      404: 'Requested resource not found',
      429: 'Rate limit exceeded — too many requests',
      500: 'eBay internal server error',
      503: 'eBay service temporarily unavailable',
    };
    return messages[statusCode] ?? `HTTP error ${statusCode}`;
  }

  private static isQuotaError(response: EbayErrorResponse): boolean {
    return response?.errors?.some(
      (e) => e.category === 'REQUEST' && e.message?.toLowerCase().includes('quota'),
    ) ?? false;
  }

  private static extractRetryAfter(response: EbayErrorResponse): number | null {
    const error = response?.errors?.[0];
    if (!error) return null;
    const msg = error.message?.toLowerCase() ?? '';
    const match = msg.match(/retry\s+after\s+(\d+)/);
    if (match) return parseInt(match[1], 10) * 1000;
    return null;
  }
}