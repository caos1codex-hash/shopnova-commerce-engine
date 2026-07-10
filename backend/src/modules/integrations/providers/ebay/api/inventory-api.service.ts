/**
 * eBay SDK — Inventory API Module
 * https://developer.ebay.com/api-docs/static/inventory-v1.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse, PaginatedResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayInventoryItem {
  sku: string;
  availability: { shipToLocationAvailability: { quantity: number } };
  condition: string;
  product: {
    title: string;
    description?: string;
    aspects?: Record<string, string[]>;
    brand?: string;
    ePID?: string;
    imageUrls?: string[];
  };
  listing: {
    format: string;
    category_id?: string;
    title?: string;
    description?: string;
    startPrice?: { value: string; currency: string };
    bestOfferEnabled?: boolean;
  };
}

export interface EbayInventoryLocation {
  merchantLocationKey: string;
  location: {
    address: {
      addressLine1: string;
      addressLine2?: string;
      city: string;
      stateOrProvince: string;
      postalCode: string;
      countryCode: string;
    };
  };
  geoCoordinates?: {
    latitude: number;
    longitude: number;
  };
}

export interface EbayOffer {
  offerId: string;
  sku: string;
  marketplaceId: string;
  format: string;
  listingDescription?: string;
  availableQuantity: number;
  quantityLimitPerBuyer?: number;
  pricingSummary: {
    price: { value: string; currency: string };
  };
  listingPolicies: {
    fulfillmentPolicyId: string;
    paymentPolicyId: string;
    returnPolicyId: string;
  };
  categoryId?: string;
  title?: string;
  description?: string;
}

export class InventoryApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async getInventoryItem(sku: string): Promise<ProviderResponse<EbayInventoryItem>> {
    return this.httpClient.request<EbayInventoryItem>({
      method: 'GET',
      path: `/sell/inventory/v1/inventory_item/${encodeURIComponent(sku)}`,
    });
  }

  async createOrUpdateInventoryItem(
    sku: string,
    item: Omit<EbayInventoryItem, 'sku'>,
  ): Promise<ProviderResponse<{ sku: string; warnings: unknown[] }>> {
    return this.httpClient.request<{ sku: string; warnings: unknown[] }>({
      method: 'PUT',
      path: `/sell/inventory/v1/inventory_item/${encodeURIComponent(sku)}`,
      body: { sku, ...item },
    });
  }

  async deleteInventoryItem(sku: string): Promise<ProviderResponse<void>> {
    return this.httpClient.request<void>({
      method: 'DELETE',
      path: `/sell/inventory/v1/inventory_item/${encodeURIComponent(sku)}`,
    });
  }

  async getInventoryItems(
    limit = 50,
    offset = 0,
  ): Promise<ProviderResponse<PaginatedResponse<EbayInventoryItem>>> {
    const response = await this.httpClient.request<{
      total: number;
      limit: number;
      offset: number;
      inventoryItems: EbayInventoryItem[];
      href: string;
      next: string | null;
    }>({
      method: 'GET',
      path: '/sell/inventory/v1/inventory_item',
      params: { limit, offset },
    });

    const { inventoryItems, total, limit: l, offset: o } = response.data;
    return {
      ...response,
      data: {
        data: inventoryItems ?? [],
        total: total ?? 0,
        page: Math.floor(o / l) + 1,
        limit: l,
        hasNext: (o + l) < total,
        hasPrevious: o > 0,
      },
    };
  }

  async getOffers(
    limit = 50,
    offset = 0,
    marketplaceId = 'EBAY_US',
    sku?: string,
  ): Promise<ProviderResponse<PaginatedResponse<EbayOffer>>> {
    const params: Record<string, string | number> = { limit, offset, marketplace_id: marketplaceId };
    if (sku) params.sku = sku;

    const response = await this.httpClient.request<{
      total: number;
      limit: number;
      offset: number;
      offers: EbayOffer[];
      href: string;
      next: string | null;
    }>({
      method: 'GET',
      path: '/sell/inventory/v1/offer',
      params,
    });

    const { offers, total, limit: l, offset: o } = response.data;
    return {
      ...response,
      data: {
        data: offers ?? [],
        total: total ?? 0,
        page: Math.floor(o / l) + 1,
        limit: l,
        hasNext: (o + l) < total,
        hasPrevious: o > 0,
      },
    };
  }

  async getInventoryLocations(): Promise<ProviderResponse<EbayInventoryLocation[]>> {
    return this.httpClient.request<EbayInventoryLocation[]>({
      method: 'GET',
      path: '/sell/inventory/v1/location',
    });
  }

  async createInventoryLocation(
    key: string,
    location: Omit<EbayInventoryLocation, 'merchantLocationKey'>,
  ): Promise<ProviderResponse<EbayInventoryLocation>> {
    return this.httpClient.request<EbayInventoryLocation>({
      method: 'POST',
      path: '/sell/inventory/v1/location',
      body: { merchantLocationKey: key, ...location },
    });
  }
}