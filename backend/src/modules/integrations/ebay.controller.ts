/**
 * eBay SDK — Controller
 * REST endpoints for eBay operations and SDK Playground.
 * ShopNova Commerce Engine — Sprint 2.1
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/common/guards/permissions.guard';
import { RequirePermissions } from '@/common/decorators/permissions.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { EbayService } from './providers/ebay/ebay.service';
import { ProviderRegistryService } from './providers/framework/provider-registry.service';

@ApiTags('eBay SDK')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('integrations/ebay')
export class EbayController {
  constructor(
    private readonly ebay: EbayService,
    private readonly registry: ProviderRegistryService,
  ) {}

  // ─── Configuration & Status ─────────────────────────────────────────

  @Get('status')
  @ApiOperation({ summary: 'Get eBay SDK status and configuration' })
  @RequirePermissions('integrations.view')
  async getStatus() {
    const configured = this.ebay.isConfigured();
    const config = configured ? this.ebay.getConfig() : null;
    const metrics = this.ebay.getMetrics();
    const health = configured ? await this.ebay.healthCheck() : null;
    const rateLimit = this.ebay.getRateLimitInfo();

    return {
      configured,
      mode: config?.sandbox ? 'SANDBOX' : 'PRODUCTION',
      config,
      health,
      metrics: {
        totalRequests: metrics.totalRequests,
        successfulRequests: metrics.successfulRequests,
        failedRequests: metrics.failedRequests,
        cachedRequests: metrics.cachedRequests,
        averageLatencyMs: metrics.averageLatencyMs,
        errorRate: metrics.errorRate,
        cacheHitRate: metrics.cacheHitRate,
      },
      rateLimit,
    };
  }

  @Get('health')
  @ApiOperation({ summary: 'Perform eBay health check' })
  @RequirePermissions('integrations.view')
  async healthCheck() {
    return this.ebay.healthCheck();
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Get eBay SDK metrics' })
  @RequirePermissions('integrations.view')
  async getMetrics() {
    return this.ebay.getMetrics();
  }

  @Get('rate-limit')
  @ApiOperation({ summary: 'Get eBay rate limit status' })
  @RequirePermissions('integrations.view')
  async getRateLimit() {
    return this.ebay.getRateLimitInfo();
  }

  // ─── OAuth ──────────────────────────────────────────────────────────

  @Get('oauth/authorize-url')
  @ApiOperation({ summary: 'Get eBay OAuth authorization URL' })
  @RequirePermissions('integrations.manage')
  getAuthorizationUrl(@Query('state') state: string) {
    const oauth = this.ebay.getOAuthService();
    return {
      authorizationUrl: oauth.getAuthorizationUrl(state ?? 'shopnova-state'),
    };
  }

  @Post('oauth/callback')
  @ApiOperation({ summary: 'Handle eBay OAuth callback (exchange code)' })
  @RequirePermissions('integrations.manage')
  async oauthCallback(@Body() body: { code: string }) {
    const oauth = this.ebay.getOAuthService();
    const token = await oauth.exchangeAuthorizationCode(body.code);
    return { success: true, tokenObtained: true, expiresIn: token.expiresAt };
  }

  // ─── Browse API ────────────────────────────────────────────────────

  @Get('browse/search')
  @ApiOperation({ summary: 'Search eBay items (Browse API)' })
  @RequirePermissions('integrations.view')
  async searchItems(
    @Query('q') query?: string,
    @Query('category_ids') categoryIds?: string,
    @Query('filter') filter?: string,
    @Query('sort') sort?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const result = await this.ebay.browse.search({
      query,
      category_ids: categoryIds,
      filter,
      sort,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
    return result.data;
  }

  @Get('browse/item/:itemId')
  @ApiOperation({ summary: 'Get eBay item details' })
  @RequirePermissions('integrations.view')
  async getItem(@Param('itemId') itemId: string) {
    const result = await this.ebay.browse.getItem(itemId);
    return result.data;
  }

  @Get('browse/categories')
  @ApiOperation({ summary: 'Get eBay category tree' })
  @RequirePermissions('integrations.view')
  async getCategories() {
    const result = await this.ebay.browse.getCategories();
    return result.data;
  }

  @Get('browse/categories/:categoryId')
  @ApiOperation({ summary: 'Get eBay category children' })
  @RequirePermissions('integrations.view')
  async getCategoryChildren(@Param('categoryId') categoryId: string) {
    const result = await this.ebay.browse.getCategoryChildren(categoryId);
    return result.data;
  }

  // ─── Catalog API ───────────────────────────────────────────────────

  @Get('catalog/search')
  @ApiOperation({ summary: 'Search eBay catalog products' })
  @RequirePermissions('integrations.view')
  async searchCatalog(
    @Query('q') query?: string,
    @Query('category_ids') categoryIds?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const result = await this.ebay.catalog.searchProducts({
      q: query,
      category_ids: categoryIds,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
    return result.data;
  }

  @Get('catalog/product/:epid')
  @ApiOperation({ summary: 'Get eBay catalog product by ePID' })
  @RequirePermissions('integrations.view')
  async getCatalogProduct(@Param('epid') epid: string) {
    const result = await this.ebay.catalog.getProduct(epid);
    return result.data;
  }

  // ─── Inventory API ─────────────────────────────────────────────────

  @Get('inventory/items')
  @ApiOperation({ summary: 'Get eBay inventory items' })
  @RequirePermissions('integrations.manage')
  async getInventoryItems(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const result = await this.ebay.inventory.getInventoryItems(
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
    );
    return result.data;
  }

  @Get('inventory/items/:sku')
  @ApiOperation({ summary: 'Get eBay inventory item by SKU' })
  @RequirePermissions('integrations.manage')
  async getInventoryItem(@Param('sku') sku: string) {
    const result = await this.ebay.inventory.getInventoryItem(sku);
    return result.data;
  }

  // ─── Account API ───────────────────────────────────────────────────

  @Get('account/fulfillment-policies')
  @ApiOperation({ summary: 'Get eBay fulfillment policies' })
  @RequirePermissions('integrations.manage')
  async getFulfillmentPolicies() {
    const result = await this.ebay.account.getFulfillmentPolicies();
    return result.data;
  }

  @Get('account/payment-policies')
  @ApiOperation({ summary: 'Get eBay payment policies' })
  @RequirePermissions('integrations.manage')
  async getPaymentPolicies() {
    const result = await this.ebay.account.getPaymentPolicies();
    return result.data;
  }

  @Get('account/return-policies')
  @ApiOperation({ summary: 'Get eBay return policies' })
  @RequirePermissions('integrations.manage')
  async getReturnPolicies() {
    const result = await this.ebay.account.getReturnPolicies();
    return result.data;
  }

  // ─── Fulfillment API ───────────────────────────────────────────────

  @Get('fulfillment/orders')
  @ApiOperation({ summary: 'Get eBay orders' })
  @RequirePermissions('integrations.manage')
  async getOrders(
    @Query('filter') filter?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const result = await this.ebay.fulfillment.getOrders(
      filter,
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
    );
    return result.data;
  }

  @Get('fulfillment/orders/:orderId')
  @ApiOperation({ summary: 'Get eBay order details' })
  @RequirePermissions('integrations.manage')
  async getOrder(@Param('orderId') orderId: string) {
    const result = await this.ebay.fulfillment.getOrder(orderId);
    return result.data;
  }

  // ─── Analytics API ─────────────────────────────────────────────────

  @Get('analytics/seller-metrics')
  @ApiOperation({ summary: 'Get eBay seller metrics' })
  @RequirePermissions('integrations.view')
  async getSellerMetrics() {
    const result = await this.ebay.analytics.getSellerMetrics();
    return result.data;
  }

  // ─── Identity API ──────────────────────────────────────────────────

  @Get('identity/user')
  @ApiOperation({ summary: 'Get current eBay user identity' })
  @RequirePermissions('integrations.view')
  async getIdentity() {
    const result = await this.ebay.identity.getUser();
    return result.data;
  }

  // ─── Notification API ──────────────────────────────────────────────

  @Get('notification/topics')
  @ApiOperation({ summary: 'Get available eBay notification topics' })
  @RequirePermissions('integrations.manage')
  async getNotificationTopics() {
    const result = await this.ebay.notification.getTopics();
    return result.data;
  }

  // ─── Monitor ───────────────────────────────────────────────────────

  @Get('monitor/snapshot')
  @ApiOperation({ summary: 'Get full eBay monitor snapshot' })
  @RequirePermissions('integrations.view')
  async getMonitorSnapshot() {
    const monitor = this.ebay.getMonitor();
    return monitor.getSnapshot();
  }

  // ─── Cache ─────────────────────────────────────────────────────────

  @Post('cache/invalidate')
  @ApiOperation({ summary: 'Invalidate eBay cache by pattern' })
  @RequirePermissions('system.manage')
  async invalidateCache(@Body() body: { pattern: string }) {
    const count = await this.ebay.getCache().invalidatePattern(body.pattern);
    return { invalidated: count, pattern: body.pattern };
  }

  // ─── Provider Registry ─────────────────────────────────────────────

  @Get('registry')
  @ApiOperation({ summary: 'List all registered providers' })
  @RequirePermissions('integrations.view')
  async listProviders() {
    return {
      providers: this.registry.listProviderIds(),
      count: this.registry.listProviderIds().length,
    };
  }

  @Get('registry/health')
  @ApiOperation({ summary: 'Get health status of all providers' })
  @RequirePermissions('integrations.view')
  async getAllHealth() {
    return this.registry.getAllHealthStatuses();
  }

  // ─── Playground (Raw Request) ─────────────────────────────────────

  @Post('playground/request')
  @ApiOperation({ summary: 'Execute a raw API request via the eBay SDK (Playground)' })
  @RequirePermissions('integrations.manage')
  async playgroundRequest(
    @Body() body: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
      path: string;
      body?: unknown;
      headers?: Record<string, string>;
      params?: Record<string, string | number | boolean>;
      timeout?: number;
    },
    @CurrentUser() user: any,
  ) {
    const result = await this.ebay.request<unknown>({
      method: body.method,
      path: body.path,
      body: body.body,
      headers: body.headers,
      params: body.params,
      timeout: body.timeout,
    });

    return {
      statusCode: result.statusCode,
      headers: result.headers,
      requestId: result.requestId,
      timestamp: result.timestamp,
      latencyMs: result.latencyMs,
      fromCache: result.fromCache,
      data: result.data,
    };
  }
}