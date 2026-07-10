/**
 * eBay SDK — Fulfillment API Module
 * https://developer.ebay.com/api-docs/static/fulfillment-v3.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse, PaginatedResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayOrder {
  orderId: string;
  legacyOrderId: string;
  orderFulfillmentStatus: string;
  orderPaymentStatus: string;
  sellerId: string;
  creationDate: string;
  lastModifiedDate: string;
  lineItems: Array<{
    lineItemId: string;
  title: string;
    quantity: number;
  unitPrice: { value: string; currency: string };
  total: { value: string; currency: string };
  sku?: string;
  inventoryDetails?: { sku?: string };
  }>;
  pricingSummary: {
    priceSubtotal: { value: string; currency: string };
    deliveryCost: { value: string; currency: string };
  tax: { value: string; currency: string };
  total: { value: string; currency: string };
  };
  shippingDetails: {
    shipTo: {
      fullName: string;
      contactAddress: {
        addressLine1: string;
        addressLine2?: string;
        city: string;
        stateOrProvince: string;
        postalCode: string;
        countryCode: string;
      };
    };
    shippingService: { shippingServiceCode: string; carrierCode?: string };
  };
  buyer: {
    username: string;
    taxAddress?: { postalCode?: string; countryCode?: string };
  };
  paymentSummary: {
    payments: Array<{
      paymentMethod: string;
      paymentStatus: string;
      amount: { value: string; currency: string };
      paymentDate: string;
    }>;
    total: { value: string; currency: string };
  };
}

export class FulfillmentApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async getOrders(
    filter?: string,
    limit = 50,
    offset = 0,
  ): Promise<ProviderResponse<PaginatedResponse<EbayOrder>>> {
    const params: Record<string, string | number> = { limit, offset };
    if (filter) params.filter = filter;

    const response = await this.httpClient.request<{
      total: number;
      limit: number;
      offset: number;
      orders: EbayOrder[];
      href: string;
      next: string | null;
    }>({
      method: 'GET',
      path: '/sell/fulfillment/v3/order',
      params,
    });

    const { orders, total, limit: l, offset: o } = response.data;
    return {
      ...response,
      data: {
        data: orders ?? [],
        total: total ?? 0,
        page: Math.floor(o / l) + 1,
        limit: l,
        hasNext: (o + l) < total,
        hasPrevious: o > 0,
      },
    };
  }

  async getOrder(orderId: string): Promise<ProviderResponse<EbayOrder>> {
    return this.httpClient.request<EbayOrder>({
      method: 'GET',
      path: `/sell/fulfillment/v3/order/${orderId}`,
    });
  }

  async shipOrder(
    orderId: string,
    lineItems: Array<{
      lineItemId: string;
      quantity: number;
    }>,
    trackingInfo?: {
      carrierCode: string;
      trackingNumber: string;
    },
  ): Promise<ProviderResponse<unknown>> {
    return this.httpClient.request<unknown>({
      method: 'POST',
      path: `/sell/fulfillment/v3/order/${orderId}/ship`,
      body: { lineItems, trackingInfo },
    });
  }
}