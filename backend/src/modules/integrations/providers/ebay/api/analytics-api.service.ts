/**
 * eBay SDK — Analytics API Module
 * https://developer.ebay.com/api-docs/static/sell-analytics.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayTrafficReport {
  dimension: string;
  metricKeys: string[];
  dateRange: { from: string; to: string };
  data: Array<{
    date: string;
    metrics: Record<string, number>;
  }>;
}

export interface EbaySellerMetrics {
  ratings?: { rating: number; count: number };
  sellerProfile?: {
    sellerLevel: string;
    feedbackScore: number;
    positiveFeedbackPercent: number;
  };
}

export class AnalyticsApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async getTrafficReport(
    dimension: string,
    metricKeys: string[],
    dateRange?: { from: string; to: string },
  ): Promise<ProviderResponse<EbayTrafficReport>> {
    const body: Record<string, unknown> = { dimension, metricKeys };
    if (dateRange) body.dateRange = dateRange;

    return this.httpClient.request<EbayTrafficReport>({
      method: 'POST',
      path: '/sell/analytics/v1/traffic_report',
      body,
    });
  }

  async getSellerMetrics(): Promise<ProviderResponse<EbaySellerMetrics>> {
    return this.httpClient.request<EbaySellerMetrics>({
      method: 'GET',
      path: '/sell/analytics/v1/seller_metrics',
    });
  }

  async getListingPerformanceReport(
    listingIds?: string[],
    dimension = 'LISTING',
  ): Promise<ProviderResponse<unknown>> {
    return this.httpClient.request<unknown>({
      method: 'POST',
      path: '/sell/analytics/v1/listing_performance_report',
      body: { dimension, listingIds },
    });
  }
}