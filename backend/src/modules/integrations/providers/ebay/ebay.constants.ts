/**
 * eBay SDK — Constants
 * All URLs and configuration defaults for eBay API.
 * ShopNova Commerce Engine — Sprint 2.1
 */

export const EBAY_CONSTANTS = {
  SANDBOX: {
    BASE_URL: 'https://api.sandbox.ebay.com',
    AUTH_URL: 'https://auth.ebay.com/oauth2/authorize',
    TOKEN_URL: 'https://api.sandbox.ebay.com/identity/v1/oauth2/token',
  },
  PRODUCTION: {
    BASE_URL: 'https://api.ebay.com',
    AUTH_URL: 'https://auth.ebay.com/oauth2/authorize',
    TOKEN_URL: 'https://api.ebay.com/identity/v1/oauth2/token',
  },
  DEFAULT_TIMEOUT_MS: 30000,
  DEFAULT_MAX_RETRIES: 3,
  DEFAULT_RETRY_BASE_DELAY_MS: 1000,
  DEFAULT_RETRY_MAX_DELAY_MS: 30000,
  DEFAULT_RATE_LIMIT_MAX: 5000,
  DEFAULT_RATE_LIMIT_WINDOW_SECONDS: 86400,
  DEFAULT_CACHE_TTL_SECONDS: 300,
  TOKEN_EXPIRY_BUFFER_SECONDS: 300,
  API_VERSIONS: {
    BROWSE: 'v1',
    BUY: 'v1',
    COMMERCE: 'v1',
    FEEDBACK: 'v1',
    FULFILLMENT: 'v3',
    INVENTORY: 'v3',
    MARKETPLACE: 'v1',
    MERCHANDISING: 'v1',
    POST_ORDER: 'v2',
    TRADING: 'v1',
  },
  SCOPES: {
    /** Read public item data */
    BROWSE: 'https://api.ebay.com/oauth/api_scope',
    /** Sell items */
    SELL_ITEM: 'https://api.ebay.com/oauth/api_scope/sell.item',
    /** Manage inventory */
    INVENTORY: 'https://api.ebay.com/oauth/api_scope/sell.inventory',
    /** Manage fulfillment */
    FULFILLMENT: 'https://api.ebay.com/oauth/api_scope/sell.fulfillment',
    /** Manage account */
    ACCOUNT: 'https://api.ebay.com/oauth/api_scope/sell.account',
    /** Read analytics */
    ANALYTICS: 'https://api.ebay.com/oauth/api_scope/sell.analytics',
  },
} as const;