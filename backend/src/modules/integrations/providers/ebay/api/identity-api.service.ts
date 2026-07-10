/**
 * eBay SDK — Identity API Module
 * https://developer.ebay.com/api-docs/static/identity-v1.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayUser {
  username: string;
  userId?: string;
  email?: string;
  registrationDate?: string;
  feedbackRatingStar?: string;
  feedbackScore?: number;
  feedbackPercentage?: number;
  subscriptionLevel?: string;
  storeName?: string;
  storeUrl?: string;
  topRatedSeller?: boolean;
  sellerAccountType?: string;
  businessAccount?: boolean;
}

export class IdentityApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async getUser(): Promise<ProviderResponse<EbayUser>> {
    return this.httpClient.request<EbayUser>({
      method: 'GET',
      path: '/identity/v1/user',
    });
  }

  async getUserByUsername(username: string): Promise<ProviderResponse<EbayUser>> {
    return this.httpClient.request<EbayUser>({
      method: 'GET',
      path: `/identity/v1/user/${username}`,
    });
  }

  async getAddress(): Promise<ProviderResponse<unknown>> {
    return this.httpClient.request<unknown>({
      method: 'GET',
      path: '/identity/v1/user/address',
    });
  }
}