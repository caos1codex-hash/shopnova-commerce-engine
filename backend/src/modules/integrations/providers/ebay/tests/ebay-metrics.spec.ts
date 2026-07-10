import { EbayMetricsService } from '../metrics/ebay-metrics.service';

describe('EbayMetricsService', () => {
  let metrics: EbayMetricsService;

  beforeEach(() => {
    metrics = new EbayMetricsService();
  });

  it('should start with zero metrics', () => {
    const m = metrics.getMetrics();
    expect(m.totalRequests).toBe(0);
    expect(m.successfulRequests).toBe(0);
    expect(m.failedRequests).toBe(0);
    expect(m.cachedRequests).toBe(0);
    expect(m.averageLatencyMs).toBe(0);
    expect(m.errorRate).toBe(0);
  });

  it('should record successful requests', () => {
    metrics.recordRequest();
    metrics.recordSuccess(100);

    const m = metrics.getMetrics();
    expect(m.totalRequests).toBe(1);
    expect(m.successfulRequests).toBe(1);
    expect(m.averageLatencyMs).toBe(100);
    expect(m.errorRate).toBe(0);
  });

  it('should record errors', () => {
    metrics.recordRequest();
    metrics.recordError();

    const m = metrics.getMetrics();
    expect(m.totalRequests).toBe(1);
    expect(m.failedRequests).toBe(1);
    expect(m.errorRate).toBe(1);
  });

  it('should calculate error rate correctly', () => {
    for (let i = 0; i < 7; i++) {
      metrics.recordRequest();
      metrics.recordSuccess(50);
    }
    for (let i = 0; i < 3; i++) {
      metrics.recordRequest();
      metrics.recordError();
    }

    const m = metrics.getMetrics();
    expect(m.totalRequests).toBe(10);
    expect(m.errorRate).toBe(0.3);
  });

  it('should record cached requests', () => {
    metrics.recordCached();
    metrics.recordCached();

    const m = metrics.getMetrics();
    expect(m.cachedRequests).toBe(2);
    expect(m.cacheHitRate).toBe(1);
  });

  it('should record rate limit hits', () => {
    metrics.recordRateLimitHit();
    metrics.recordRateLimitHit();

    const m = metrics.getMetrics();
    expect(m.rateLimitHits).toBe(2);
  });

  it('should track last error', () => {
    metrics.recordRequest();
    metrics.recordError();
    metrics.setLastError('Token expired');

    const m = metrics.getMetrics();
    expect(m.lastErrorAt).not.toBeNull();
  });

  it('should reset all metrics', () => {
    metrics.recordRequest();
    metrics.recordSuccess(100);
    metrics.recordRequest();
    metrics.recordError();

    metrics.reset();

    const m = metrics.getMetrics();
    expect(m.totalRequests).toBe(0);
    expect(m.successfulRequests).toBe(0);
    expect(m.failedRequests).toBe(0);
  });

  it('should calculate health status as healthy', () => {
    metrics.recordRequest();
    metrics.recordSuccess(100);

    const health = metrics.getHealthStatus(100);
    expect(health.status).toBe('healthy');
    expect(health.latencyMs).toBe(100);
    expect(health.errorRate).toBe(0);
  });

  it('should calculate health status as degraded after 2 consecutive errors', () => {
    metrics.recordError();
    metrics.recordError();

    const health = metrics.getHealthStatus(null);
    expect(health.status).toBe('degraded');
  });

  it('should calculate health status as unhealthy after 5 consecutive errors', () => {
    for (let i = 0; i < 5; i++) {
      metrics.recordError();
    }

    const health = metrics.getHealthStatus(null);
    expect(health.status).toBe('unhealthy');
  });

  it('should show unknown status with zero requests', () => {
    const health = metrics.getHealthStatus(null);
    expect(health.status).toBe('unknown');
  });
});