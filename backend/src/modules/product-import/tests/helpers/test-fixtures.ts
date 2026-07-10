import { IRawProduct, IMappedProduct, IPipelineContext } from '../../interfaces';

export const validRawProduct: IRawProduct = {
  externalId: 'test-123',
  provider: 'EBAY',
  title: 'Test Product Name',
  description: '<p>A great <b>test</b> product description</p>',
  price: 99.99,
  currency: 'USD',
  stockQuantity: 10,
  sku: 'TEST-SKU-001',
  ean: '1234567890123',
  upc: '123456789012',
  brand: 'TestBrand',
  condition: 'New',
  images: [
    { url: 'https://example.com/image1.jpg', isPrimary: true, alt: 'Main image' },
    { url: 'https://example.com/image2.png', alt: 'Side view' },
  ],
  categoryExternalId: 'cat-100',
  categoryExternalName: 'Electronics',
};

export const validMappedProduct: IMappedProduct = {
  externalId: 'test-123',
  provider: 'EBAY',
  name: 'Test Product Name',
  slug: 'test-product-name',
  description: 'A great test product description',
  shortDescription: 'A great test product',
  sku: 'TEST-SKU-001',
  basePrice: 99.99,
  currency: 'USD',
  stockQuantity: 10,
  images: [
    { url: 'https://example.com/image1.jpg', isPrimary: true, alt: 'Main image' },
    { url: 'https://example.com/image2.png', alt: 'Side view' },
  ],
  ean: '1234567890123',
  upc: '123456789012',
  brand: 'TestBrand',
  condition: 'New',
  metadata: {},
  categoryExternalId: 'cat-100',
};

export const validContext: IPipelineContext = {
  jobId: 'job-uuid',
  provider: 'EBAY',
  userId: 'user-uuid',
  dryRun: false,
  startTime: Date.now(),
  config: {
    defaultCurrency: 'USD',
    marginPercent: 20,
    detectDuplicates: true,
    duplicateStrategy: 'skip',
    maxRetries: 3,
    batchSize: 50,
  },
};

/** Helper to build a validated product from a mapped product */
export function makeValidatedProduct(
  overrides: Partial<import('../../interfaces').IValidatedProduct> = {},
): import('../../interfaces').IValidatedProduct {
  return {
    ...validMappedProduct,
    validationErrors: [],
    validationWarnings: [],
    isValid: true,
    ...overrides,
  };
}