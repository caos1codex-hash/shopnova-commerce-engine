/**
 * eBay SDK — Browse API Module
 * https://developer.ebay.com/api-docs/static/browse-shopping.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse, PaginationOptions, PaginatedResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbaySearchParams {
  query?: string;
  category_ids?: string;
  categories?: string;
  aspect_filter?: string;
  filter?: string;
  sort?: string;
  limit?: number;
  offset?: number;
  fieldgroups?: string;
}

export interface EbaySearchResult {
  itemId: string;
  title: string;
  subtitle?: string;
  price: { value: string; currency: string };
  shippingOptions?: Array<{ shippingCost: { value: string; currency: string } }>;
  itemWebUrl: string;
  image?: { imageUrl: string };
  condition: string;
  buyingOptions: string[];
  seller?: { username: string; feedbackScore: number; feedbackRatingStar: string };
}

export interface EbayCategoryTree {
  categoryId: string;
  categoryName: string;
  categoryParentId?: string;
  categoryLevel: number;
}

export interface EbayItemDetails {
  itemId: string;
  title: string;
  description?: string;
  price: { value: string; currency: string };
  condition: string;
  conditionDescription?: string;
  itemWebUrl: string;
  image?: { imageUrl: string };
  additionalImages?: Array<{ imageUrl: string }>;
  seller?: { username: string; feedbackScore: number };
  shippingOptions?: Array<{ shippingCost: { value: string; currency: string }; shippingMethod: string }>;
  returnPolicy?: { returnsAccepted: boolean; refundMethod: string; returnPeriod: { unit: string; value: number } };
  aspect?: Array<{ name: string; value: string }>;
}

export class BrowseApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async search(params: EbaySearchParams): Promise<ProviderResponse<PaginatedResponse<EbaySearchResult>>> {
    const queryParams: Record<string, string | number> = {
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
    };
    if (params.query) queryParams.q = params.query;
    if (params.category_ids) queryParams.category_ids = params.category_ids;
    if (params.filter) queryParams.filter = params.filter;
    if (params.sort) queryParams.sort = params.sort;

    const response = await this.httpClient.request<{
      total: number;
      limit: number;
      offset: number;
      itemSummaries: EbaySearchResult[];
      href: string;
      next: string | null;
    }>({
      method: 'GET',
      path: '/buy/browse/v1/item_summary/search',
      params: queryParams,
    });

    const { itemSummaries, total, limit, offset } = response.data;
    return {
      ...response,
      data: {
        data: itemSummaries ?? [],
        total: total ?? 0,
        page: Math.floor(offset / limit) + 1,
        limit,
        hasNext: (offset + limit) < total,
        hasPrevious: offset > 0,
      },
    };
  }

  async getItem(itemId: string): Promise<ProviderResponse<EbayItemDetails>> {
    return this.httpClient.request<EbayItemDetails>({
      method: 'GET',
      path: `/buy/browse/v1/item/${itemId}`,
    });
  }

  async getCategories(): Promise<ProviderResponse<EbayCategoryTree[]>> {
    const response = await this.httpClient.request<{ categoryTree: Array<{ category: EbayCategoryTree[] }> }>({
      method: 'GET',
      path: '/commerce/taxonomy/v1/category_tree/0',
    });
    return {
      ...response,
      data: response.data.categoryTree?.[0]?.category ?? [],
    };
  }

  async getCategoryChildren(categoryId: string): Promise<ProviderResponse<EbayCategoryTree[]>> {
    const response = await this.httpClient.request<{ categoryTree: Array<{ category: EbayCategoryTree[] }> }>({
      method: 'GET',
      path: `/commerce/taxonomy/v1/category_tree/${categoryId}`,
    });
    return {
      ...response,
      data: response.data.categoryTree?.[0]?.category ?? [],
    };
  }
}