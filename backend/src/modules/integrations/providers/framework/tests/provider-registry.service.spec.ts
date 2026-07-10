import { ProviderRegistryService } from '../provider-registry.service';

describe('ProviderRegistryService', () => {
  let registry: ProviderRegistryService;

  beforeEach(() => {
    registry = new ProviderRegistryService();
  });

  afterEach(async () => {
    await registry.destroyAll();
  });

  it('should register a provider', () => {
    const provider = createMockProvider('ebay', 'eBay');
    registry.register(provider);
    expect(registry.has('ebay')).toBe(true);
  });

  it('should list provider IDs', () => {
    registry.register(createMockProvider('ebay', 'eBay'));
    registry.register(createMockProvider('amazon', 'Amazon'));
    const ids = registry.listProviderIds();
    expect(ids).toContain('ebay');
    expect(ids).toContain('amazon');
    expect(ids.length).toBe(2);
  });

  it('should get a provider by ID', () => {
    const provider = createMockProvider('ebay', 'eBay');
    registry.register(provider);
    const retrieved = registry.get('ebay');
    expect(retrieved).toBe(provider);
  });

  it('should return undefined for non-existent provider', () => {
    expect(registry.get('nonexistent')).toBeUndefined();
  });

  it('should get health statuses for all providers', async () => {
    const healthyProvider = createMockProvider('ebay', 'eBay');
    registry.register(healthyProvider);
    const statuses = await registry.getAllHealthStatuses();
    expect(statuses.length).toBe(1);
    expect(statuses[0].providerId).toBe('ebay');
  });

  it('should handle provider health check failures gracefully', async () => {
    const failingProvider = createMockProvider('ebay', 'eBay', true);
    registry.register(failingProvider);
    const statuses = await registry.getAllHealthStatuses();
    expect(statuses.length).toBe(1);
    expect(statuses[0].status).toBe('unhealthy');
  });

  it('should get metrics for all providers', () => {
    registry.register(createMockProvider('ebay', 'eBay'));
    const allMetrics = registry.getAllMetrics();
    expect(allMetrics.length).toBe(1);
    expect(allMetrics[0].providerId).toBe('ebay');
  });

  it('should destroy all providers', async () => {
    registry.register(createMockProvider('ebay', 'eBay'));
    registry.register(createMockProvider('amazon', 'Amazon'));
    await registry.destroyAll();
    expect(registry.listProviderIds().length).toBe(0);
  });
});

function createMockProvider(
  id: string,
  name: string,
  shouldFail = false,
) {
  const now = new Date();
  return {
    providerId: id,
    providerName: name,
    isConfigured: () => true,
    healthCheck: shouldFail
      ? () => Promise.reject(new Error('Health check failed'))
      : () =>
          Promise.resolve({
            providerId: id,
            status: 'healthy' as const,
            latencyMs: 50,
            lastCheckAt: now,
            lastError: null,
            lastErrorAt: null,
            consecutiveErrors: 0,
            totalRequests: 10,
            errorRate: 0,
            uptimePercentage: 100,
            details: {},
          }),
    getMetrics: () => ({
      providerId: id,
      totalRequests: 10,
      successfulRequests: 10,
      failedRequests: 0,
      cachedRequests: 0,
      averageLatencyMs: 50,
      p50LatencyMs: 45,
      p95LatencyMs: 80,
      p99LatencyMs: 120,
      errorRate: 0,
      cacheHitRate: 0,
      rateLimitHits: 0,
      lastRequestAt: now,
      lastErrorAt: null,
      uptimeSince: now,
      periodStart: now,
    }),
    getConfig: () => ({
      providerId: id,
      providerName: name,
      sandboxBaseUrl: '',
      productionBaseUrl: '',
      sandboxAuthUrl: '',
      productionAuthUrl: '',
      sandboxTokenUrl: '',
      productionTokenUrl: '',
      sandbox: true,
      timeout: 30000,
      maxRetries: 3,
      retryBaseDelay: 1000,
      retryMaxDelay: 30000,
      rateLimitMax: 5000,
      rateLimitWindowSeconds: 86400,
      cacheEnabled: false,
      cacheTtlSeconds: 300,
    }),
    resetMetrics: () => {},
    request: () => {
      throw new Error('Not implemented in mock');
    },
    destroy: () => Promise.resolve(),
  };
}