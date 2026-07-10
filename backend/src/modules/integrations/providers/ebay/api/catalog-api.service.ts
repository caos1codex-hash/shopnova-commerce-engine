/**
 * eBay SDK — Catalog API Module
 * https://developer.ebay.com/api-docs/static/catalog.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayCatalogProduct {
  ePID: string;
  title: string;
  description?: string;
  image?: { imageUrl: string };
  aspects?: Record<string, string[]>;
  primaryCategoryId?: string;
  gtins?: string[];
  brand?: string;
}

export interface EbayCatalogSearchParams {
  q?: string;
  category_ids?: string;
  aspect_filter?: string;
  limit?: number;
  offset?: number;
}

export class CatalogApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async searchProducts(
    params: EbayCatalogSearchParams,
  ): Promise<ProviderResponse<{ total: number; products: EbayCatalogProduct[] }>> {
    const queryParams: Record<string, string | number> = {
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
    };
    if (params.q) queryParams.q = params.q;
    if (params.category_ids) queryParams.category_ids = params.category_ids;
    if (params.aspect_filter) queryParams.aspect_filter = params.aspect_filter;

    return this.httpClient.request<{ total: number; products: EbayCatalogProduct[] }>({
      method: 'GET',
      path: '/commerce/catalog/v1_beta/product',
      params: queryParams,
    });
  }

  async getProduct(epid: string): Promise<ProviderResponse<EbayCatalogProduct>> {
    return this.httpClient.request<EbayCatalogProduct>({
      method: 'GET',
      path: `/commerce/catalog/v1_beta/product/${epid}`,
    });
  }

  async getProductCompatibility(epid: string): Promise<ProviderResponse<unknown>> {
    return this.httpClient.request<unknown>({
      method: 'GET',
      path: `/commerce/catalog/v1_beta/product/${epid}/get_compatibility`,
    });
  }
}