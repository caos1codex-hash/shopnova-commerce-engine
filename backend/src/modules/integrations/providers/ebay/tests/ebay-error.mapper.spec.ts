import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EbayErrorMapper } from '../error/ebay-error.mapper';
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
} from '../error/ebay-errors';

describe('EbayErrorMapper', () => {
  describe('mapFromHttpError', () => {
    it('should pass through existing EbaySdkError instances', () => {
      const error = new EbayRateLimitException('Rate limited', 5000);
      const result = EbayErrorMapper.mapFromHttpError(error);
      expect(result).toBe(error);
      expect(result).toBeInstanceOf(EbayRateLimitException);
    });

    it('should map ECONNREFUSED to EbayConnectionException', () => {
      const error = new Error('connect ECONNREFUSED 127.0.0.1:443') as NodeJS.ErrnoException;
      error.code = 'ECONNREFUSED';
      const result = EbayErrorMapper.mapFromHttpError(error, '/test');
      expect(result).toBeInstanceOf(EbayConnectionException);
      expect(result.message).toContain('Cannot connect');
    });

    it('should map ENOTFOUND to EbayConnectionException', () => {
      const error = new Error('getaddrinfo ENOTFOUND api.ebay.com') as NodeJS.ErrnoException;
      error.code = 'ENOTFOUND';
      const result = EbayErrorMapper.mapFromHttpError(error, '/test');
      expect(result).toBeInstanceOf(EbayConnectionException);
    });

    it('should map ETIMEDOUT to EbayTimeoutException', () => {
      const error = new Error('connect ETIMEDOUT') as NodeJS.ErrnoException;
      error.code = 'ETIMEDOUT';
      const result = EbayErrorMapper.mapFromHttpError(error, '/test');
      expect(result).toBeInstanceOf(EbayTimeoutException);
    });

    it('should map TimeoutError name to EbayTimeoutException', () => {
      const error = new Error('The operation timed out');
      error.name = 'TimeoutError';
      const result = EbayErrorMapper.mapFromHttpError(error, '/test');
      expect(result).toBeInstanceOf(EbayTimeoutException);
    });

    it('should map unknown errors to EbaySdkError', () => {
      const error = new Error('Something unexpected');
      const result = EbayErrorMapper.mapFromHttpError(error, '/test', 'req-123');
      expect(result).toBeInstanceOf(EbaySdkError);
      expect(result.statusCode).toBe(0);
      expect(result.providerCode).toBe('UNKNOWN');
    });
  });

  describe('mapFromHttpStatus', () => {
    it('should map 400 to EbayValidationException', () => {
      const body = { errors: [{ errorId: 1, message: 'Invalid input', category: 'REQUEST' }] };
      const result = EbayErrorMapper.mapFromHttpStatus(400, body, '/test', 'req-1');
      expect(result).toBeInstanceOf(EbayValidationException);
      expect(result.statusCode).toBe(400);
    });

    it('should map 401 to EbayAuthenticationException', () => {
      const result = EbayErrorMapper.mapFromHttpStatus(401, {}, '/test', 'req-2');
      expect(result).toBeInstanceOf(EbayAuthenticationException);
      expect(result.statusCode).toBe(401);
    });

    it('should map 403 to EbayAuthorizationException', () => {
      const result = EbayErrorMapper.mapFromHttpStatus(403, {}, '/test', 'req-3');
      expect(result).toBeInstanceOf(EbayAuthorizationException);
      expect(result.statusCode).toBe(403);
    });

    it('should map 403 with quota to EbayQuotaExceededException', () => {
      const body = { errors: [{ message: 'Quota exceeded for this API', category: 'REQUEST' }] };
      const result = EbayErrorMapper.mapFromHttpStatus(403, body, '/test', 'req-4');
      expect(result).toBeInstanceOf(EbayQuotaExceededException);
    });

    it('should map 404 to EbayResourceNotFoundException', () => {
      const result = EbayErrorMapper.mapFromHttpStatus(404, {}, '/test');
      expect(result).toBeInstanceOf(EbayResourceNotFoundException);
      expect(result.statusCode).toBe(404);
    });

    it('should map 429 to EbayRateLimitException', () => {
      const body = { errors: [{ message: 'Rate limit exceeded', category: 'REQUEST' }] };
      const result = EbayErrorMapper.mapFromHttpStatus(429, body, '/test', 'req-5');
      expect(result).toBeInstanceOf(EbayRateLimitException);
      expect(result.statusCode).toBe(429);
    });

    it('should map 429 with retry_after to EbayRateLimitException with retryAfterMs', () => {
      const body = { errors: [{ message: 'Rate limit exceeded. Retry after 5000ms', category: 'REQUEST' }] };
      const result = EbayErrorMapper.mapFromHttpStatus(429, body, '/test');
      expect(result).toBeInstanceOf(EbayRateLimitException);
      expect((result as EbayRateLimitException).retryAfterMs).toBe(5000000);
    });

    it('should map 500 to EbaySdkError with INTERNAL_SERVER_ERROR code', () => {
      const result = EbayErrorMapper.mapFromHttpStatus(500, {}, '/test');
      expect(result).toBeInstanceOf(EbaySdkError);
      expect(result.statusCode).toBe(500);
      expect(result.providerCode).toBe('INTERNAL_SERVER_ERROR');
    });

    it('should map 503 to EbaySdkError with SERVICE_UNAVAILABLE code', () => {
      const result = EbayErrorMapper.mapFromHttpStatus(503, {}, '/test');
      expect(result).toBeInstanceOf(EbaySdkError);
      expect(result.statusCode).toBe(503);
      expect(result.providerCode).toBe('SERVICE_UNAVAILABLE');
    });

    it('should map unknown status codes to generic EbaySdkError', () => {
      const result = EbayErrorMapper.mapFromHttpStatus(418, {}, '/test');
      expect(result).toBeInstanceOf(EbaySdkError);
      expect(result.statusCode).toBe(418);
      expect(result.providerCode).toBe('API_ERROR');
    });

    it('should extract longMessage when available', () => {
      const body = { errors: [{ errorId: 1, message: 'Short', longMessage: 'Detailed error description', category: 'REQUEST' }] };
      const result = EbayErrorMapper.mapFromHttpStatus(400, body, '/test');
      expect(result.message).toBe('Detailed error description');
    });
  });
});