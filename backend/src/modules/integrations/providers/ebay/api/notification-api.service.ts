/**
 * eBay SDK — Notification API Module
 * https://developer.ebay.com/api-docs/static/notification-public.html
 * ShopNova Commerce Engine — Sprint 2.1
 */

import { ProviderResponse } from '../../framework/types';
import { EbayHttpClient } from '../http';

export interface EbayNotificationDestination {
  destinationId: string;
  name: string;
  deliveryUrl: string;
  status: string;
  createdDate: string;
  configType: string;
}

export interface EbayNotificationSubscription {
  subscriptionName: string;
  topicName: string;
  destinationName: string;
  status: string;
}

export class NotificationApiService {
  constructor(private readonly httpClient: EbayHttpClient) {}

  async getDestinations(): Promise<ProviderResponse<EbayNotificationDestination[]>> {
    const response = await this.httpClient.request<{ destinations: EbayNotificationDestination[] }>({
      method: 'GET',
      path: '/notification-public/v1/destination',
    });
    return { ...response, data: response.data.destinations ?? [] };
  }

  async createDestination(config: {
    name: string;
    deliveryUrl: string;
    configType: string;
  }): Promise<ProviderResponse<EbayNotificationDestination>> {
    return this.httpClient.request<EbayNotificationDestination>({
      method: 'POST',
      path: '/notification-public/v1/destination',
      body: config,
    });
  }

  async getSubscriptions(): Promise<ProviderResponse<EbayNotificationSubscription[]>> {
    const response = await this.httpClient.request<{ subscriptions: EbayNotificationSubscription[] }>({
      method: 'GET',
      path: '/notification-public/v1/subscription',
    });
    return { ...response, data: response.data.subscriptions ?? [] };
  }

  async createSubscription(config: {
    subscriptionName: string;
    topicName: string;
    destinationName: string;
  }): Promise<ProviderResponse<EbayNotificationSubscription>> {
    return this.httpClient.request<EbayNotificationSubscription>({
      method: 'POST',
      path: '/notification-public/v1/subscription',
      body: config,
    });
  }

  async deleteSubscription(subscriptionName: string): Promise<ProviderResponse<void>> {
    return this.httpClient.request<void>({
      method: 'DELETE',
      path: `/notification-public/v1/subscription/${subscriptionName}`,
    });
  }

  async getTopics(): Promise<ProviderResponse<string[]>> {
    const response = await this.httpClient.request<{ topics: string[] }>({
      method: 'GET',
      path: '/notification-public/v1/topic',
    });
    return { ...response, data: response.data.topics ?? [] };
  }
}