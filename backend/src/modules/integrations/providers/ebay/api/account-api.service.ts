/**
 * eBay SDK — Account API Module
 * https://developer.ebay.com/api-docs/static/account-v1.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayFulfillmentPolicy {
  fulfillmentPolicyId: string;
  name: string;
  description?: string;
  marketplaceId: string;
  categoryTypes: { name: string; default: boolean }[];
  shippingOptions: Array<{
    shippingServiceCode: string;
    sortOrderId: number;
    shippingCost: { value: string; currency: string };
    additionalShippingCost?: { value: string; currency: string };
    freeShipping: boolean;
    shippingTime: { max: number; unit: string };
  }>;
  freightShipping: boolean;
  localPickup: boolean;
  globalShipping: boolean;
  pickupDropOff: boolean;
}

export interface EbayPaymentPolicy {
  paymentPolicyId: string;
  name: string;
  description?: string;
  marketplaceId: string;
  categoryTypes: { name: string; default: boolean }[];
  paymentMethods: Array<{
    paymentMethodType: string;
    brands?: string[];
  }>;
  immediatePay: boolean;
  deposit: { amount: { value: string; currency: string }; depositType: string } | null;
}

export interface EbayReturnPolicy {
  returnPolicyId: string;
  name: string;
  description?: string;
  marketplaceId: string;
  categoryTypes: { name: string; default: boolean }[];
  returnInstructions?: string;
  returnsAccepted: boolean;
  returnPeriod: { unit: string; value: number };
  refundMethod: string;
  shippingCostPaidBy: string;
}

export class AccountApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async getFulfillmentPolicies(): Promise<ProviderResponse<EbayFulfillmentPolicy[]>> {
    const response = await this.httpClient.request<{ fulfillmentPolicies: EbayFulfillmentPolicy[] }>({
      method: 'GET',
      path: '/sell/account/v1/fulfillment_policy',
    });
    return { ...response, data: response.data.fulfillmentPolicies ?? [] };
  }

  async getPaymentPolicies(): Promise<ProviderResponse<EbayPaymentPolicy[]>> {
    const response = await this.httpClient.request<{ paymentPolicies: EbayPaymentPolicy[] }>({
      method: 'GET',
      path: '/sell/account/v1/payment_policy',
    });
    return { ...response, data: response.data.paymentPolicies ?? [] };
  }

  async getReturnPolicies(): Promise<ProviderResponse<EbayReturnPolicy[]>> {
    const response = await this.httpClient.request<{ returnPolicies: EbayReturnPolicy[] }>({
      method: 'GET',
      path: '/sell/account/v1/return_policy',
    });
    return { ...response, data: response.data.returnPolicies ?? [] };
  }

  async getSubscription(): Promise<ProviderResponse<unknown>> {
    return this.httpClient.request<unknown>({
      method: 'GET',
      path: '/sell/account/v1/subscription',
    });
  }
}