import { ProductMapperStep } from '../steps/product-mapper.step';
import { validRawProduct, validContext } from './helpers/test-fixtures';
import type { IRawProduct } from '../interfaces';

describe('ProductMapperStep', () => {
  let step: ProductMapperStep;

  beforeEach(() => {
    step = new ProductMapperStep();
  });

  // ── supportsProvider ──────────────────────────────────────────
  describe('supportsProvider', () => {
    it('returns true for EBAY', () => {
      expect(step.supportsProvider('EBAY')).toBe(true);
    });

    it('returns true for AMAZON', () => {
      expect(step.supportsProvider('AMAZON')).toBe(true);
    });

    it('returns true for any arbitrary string', () => {
      expect(step.supportsProvider('UNKNOWN_PROVIDER')).toBe(true);
    });

    it('returns true for empty string', () => {
      expect(step.supportsProvider('')).toBe(true);
    });
  });

  // ── map (core mapping) ────────────────────────────────────────
  describe('map', () => {
    it('maps all basic fields from a valid raw product', () => {
      const result = step.map(validRawProduct);

      expect(result.externalId).toBe('test-123');
      expect(result.provider).toBe('EBAY');
      expect(result.name).toBe('Test Product Name');
      expect(result.basePrice).toBe(99.99);
      expect(result.currency).toBe('USD');
      expect(result.stockQuantity).toBe(10);
      expect(result.sku).toBe('TEST-SKU-001');
    });

    it('strips HTML from description', () => {
      const result = step.map(validRawProduct);
      expect(result.description).toBe('A great test product description');
    });

    it('generates slug from title', () => {
      const result = step.map(validRawProduct);
      expect(result.slug).toBe('test-product-name');
    });

    it('maps images with correct alt and isPrimary flags', () => {
      const result = step.map(validRawProduct);

      expect(result.images).toHaveLength(2);
      expect(result.images[0].url).toBe('https://example.com/image1.jpg');
      expect(result.images[0].isPrimary).toBe(true);
      expect(result.images[0].alt).toBe('Main image');
      expect(result.images[1].isPrimary).toBe(false);
    });

    it('stores brand and condition in metadata', () => {
      const result = step.map(validRawProduct);
      expect(result.metadata.brand).toBe('TestBrand');
      expect(result.metadata.condition).toBe('New');
      expect(result.metadata.originalPrice).toBe(99.99);
      expect(result.metadata.originalCurrency).toBe('USD');
    });

    it('sets default name when title is empty', () => {
      const raw: IRawProduct = { ...validRawProduct, title: '' };
      const result = step.map(raw);
      expect(result.name).toBe('Untitled Product');
    });

    it('sets default currency to USD when missing', () => {
      const raw: IRawProduct = { ...validRawProduct, currency: '' };
      const result = step.map(raw);
      expect(result.currency).toBe('USD');
    });

    it('defaults stock to 0 when missing', () => {
      const raw: IRawProduct = { ...validRawProduct, stockQuantity: undefined };
      const result = step.map(raw);
      expect(result.stockQuantity).toBe(0);
    });

    it('defaults images to empty array when missing', () => {
      const raw: IRawProduct = { ...validRawProduct, images: undefined };
      const result = step.map(raw);
      expect(result.images).toEqual([]);
    });

    it('defaults basePrice to 0 when price is 0', () => {
      const raw: IRawProduct = { ...validRawProduct, price: 0 };
      const result = step.map(raw);
      expect(result.basePrice).toBe(0);
    });

    it('uppercases currency code', () => {
      const raw: IRawProduct = { ...validRawProduct, currency: 'eur' };
      const result = step.map(raw);
      expect(result.currency).toBe('EUR');
    });
  });

  // ── eBay provider metadata ─────────────────────────────────────
  describe('eBay provider overrides', () => {
    it('adds eBay-specific metadata nested under metadata key', () => {
      const result = step.map(validRawProduct);
      // Provider overrides are spread into metadata, so they nest under .metadata
      expect((result.metadata.metadata as Record<string, unknown>)?.ebayCondition).toBe('New');
      expect((result.metadata.metadata as Record<string, unknown>)?.ebayItemId).toBe('test-123');
    });
  });

  // ── Amazon provider metadata ───────────────────────────────────
  describe('Amazon provider overrides', () => {
    it('adds Amazon-specific metadata nested under metadata key', () => {
      const raw: IRawProduct = { ...validRawProduct, provider: 'AMAZON' };
      const result = step.map(raw);
      // Provider overrides are spread into metadata, so they nest under .metadata
      expect((result.metadata.metadata as Record<string, unknown>)?.asin).toBe('test-123');
      expect((result.metadata.metadata as Record<string, unknown>)?.amazonCondition).toBe('New');
    });
  });

  // ── Slug generation ────────────────────────────────────────────
  describe('slug generation', () => {
    it('handles special characters in title', () => {
      const raw: IRawProduct = { ...validRawProduct, title: 'Product @#$%^&*() Name!' };
      const result = step.map(raw);
      expect(result.slug).toBe('product-name');
    });

    it('handles unicode / accented characters', () => {
      const raw: IRawProduct = { ...validRawProduct, title: 'Café Résumé Ñoño' };
      const result = step.map(raw);
      expect(result.slug).toBe('cafe-resume-nono');
    });

    it('truncates long names to 200 characters', () => {
      const longTitle = 'A'.repeat(300);
      const raw: IRawProduct = { ...validRawProduct, title: longTitle };
      const result = step.map(raw);
      expect(result.slug.length).toBeLessThanOrEqual(200);
    });

    it('removes leading and trailing dashes', () => {
      const raw: IRawProduct = { ...validRawProduct, title: '---Hello World---' };
      const result = step.map(raw);
      expect(result.slug).not.toMatch(/^-|-$/);
    });

    it('converts spaces to hyphens', () => {
      const raw: IRawProduct = { ...validRawProduct, title: 'hello world foo' };
      const result = step.map(raw);
      expect(result.slug).toBe('hello-world-foo');
    });
  });

  // ── HTML stripping ─────────────────────────────────────────────
  describe('HTML stripping in descriptions', () => {
    it('removes all HTML tags', () => {
      const raw: IRawProduct = {
        ...validRawProduct,
        description: '<div><span>hello</span></div>',
      };
      const result = step.map(raw);
      expect(result.description).toBe('hello');
    });

    it('replaces tags with single space', () => {
      const raw: IRawProduct = {
        ...validRawProduct,
        description: '<p>word1</p><p>word2</p>',
      };
      const result = step.map(raw);
      expect(result.description).toBe('word1 word2');
    });

    it('handles empty description', () => {
      const raw: IRawProduct = { ...validRawProduct, description: '' };
      const result = step.map(raw);
      expect(result.description).toBe('');
    });

    it('handles missing description', () => {
      const raw: IRawProduct = { ...validRawProduct, description: undefined };
      const result = step.map(raw);
      expect(result.description).toBe('');
    });

    it('collapses multiple spaces', () => {
      const raw: IRawProduct = {
        ...validRawProduct,
        description: '<p>A</p>   <p>B</p>',
      };
      const result = step.map(raw);
      expect(result.description).toBe('A B');
    });
  });

  // ── Default values ─────────────────────────────────────────────
  describe('default values', () => {
    it('uses provided shortDescription when available', () => {
      const raw: IRawProduct = {
        ...validRawProduct,
        shortDescription: 'Custom short',
      };
      const result = step.map(raw);
      expect(result.shortDescription).toBe('Custom short');
    });

    it('falls back to first 200 chars of description when shortDescription missing', () => {
      const raw: IRawProduct = { ...validRawProduct, shortDescription: undefined };
      const result = step.map(raw);
      expect(result.shortDescription).toBe('A great test product description');
    });

    it('maps salePrice and costPrice when present', () => {
      const raw: IRawProduct = {
        ...validRawProduct,
        salePrice: 79.99,
        costPrice: 50.00,
      };
      const result = step.map(raw);
      expect(result.salePrice).toBe(79.99);
      expect(result.costPrice).toBe(50.00);
    });

    it('omits salePrice and costPrice when not present', () => {
      const result = step.map(validRawProduct);
      expect(result.salePrice).toBeUndefined();
      expect(result.costPrice).toBeUndefined();
    });
  });

  // ── process (async wrapper) ────────────────────────────────────
  describe('process', () => {
    it('returns the same result as map()', async () => {
      const mapped = step.map(validRawProduct);
      const processed = await step.process(validRawProduct, validContext);
      expect(processed).toEqual(mapped);
    });
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('mapper');
  });
});