import { ProductValidatorStep } from '../steps/product-validator.step';
import { validMappedProduct, validContext } from './helpers/test-fixtures';
import type { IMappedProduct } from '../interfaces';

describe('ProductValidatorStep', () => {
  let step: ProductValidatorStep;

  beforeEach(() => {
    step = new ProductValidatorStep();
  });

  // ── Valid product ──────────────────────────────────────────────
  describe('valid product', () => {
    it('passes a fully valid product with no errors or warnings', () => {
      const result = step.validate(validMappedProduct);
      expect(result.isValid).toBe(true);
      expect(result.validationErrors).toHaveLength(0);
      expect(result.validationWarnings).toHaveLength(0);
    });

    it('preserves all original product fields', () => {
      const result = step.validate(validMappedProduct);
      expect(result.externalId).toBe('test-123');
      expect(result.name).toBe('Test Product Name');
      expect(result.basePrice).toBe(99.99);
    });
  });

  // ── Title validation ────────────────────────────────────────────
  describe('title validation', () => {
    it('adds error for empty title', () => {
      const product: IMappedProduct = { ...validMappedProduct, name: '' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'EMPTY_TITLE', field: 'name' }),
        ]),
      );
    });

    it('adds error for whitespace-only title', () => {
      const product: IMappedProduct = { ...validMappedProduct, name: '   ' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'EMPTY_TITLE', field: 'name' }),
        ]),
      );
    });

    it('adds error for title shorter than 2 characters', () => {
      const product: IMappedProduct = { ...validMappedProduct, name: 'A' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'SHORT_TITLE', field: 'name' }),
        ]),
      );
    });

    it('adds warning for title exceeding 500 characters', () => {
      const product: IMappedProduct = { ...validMappedProduct, name: 'X'.repeat(501) };
      const result = step.validate(product);
      expect(result.isValid).toBe(true); // still valid, just a warning
      expect(result.validationWarnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'LONG_TITLE', field: 'name' }),
        ]),
      );
    });
  });

  // ── Description validation ──────────────────────────────────────
  describe('description validation', () => {
    it('adds error for empty description', () => {
      const product: IMappedProduct = { ...validMappedProduct, description: '' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'EMPTY_DESCRIPTION', field: 'description' }),
        ]),
      );
    });

    it('adds error for whitespace-only description', () => {
      const product: IMappedProduct = { ...validMappedProduct, description: '   ' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'EMPTY_DESCRIPTION', field: 'description' }),
        ]),
      );
    });
  });

  // ── Price validation ────────────────────────────────────────────
  describe('price validation', () => {
    it('adds error for negative price', () => {
      const product: IMappedProduct = { ...validMappedProduct, basePrice: -10 };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_PRICE', field: 'basePrice' }),
        ]),
      );
    });

    it('adds warning (not error) for zero price', () => {
      const product: IMappedProduct = { ...validMappedProduct, basePrice: 0 };
      const result = step.validate(product);
      expect(result.isValid).toBe(true);
      expect(result.validationWarnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'ZERO_PRICE', field: 'basePrice' }),
        ]),
      );
    });
  });

  // ── Currency validation ─────────────────────────────────────────
  describe('currency validation', () => {
    it('adds error for invalid currency code', () => {
      const product: IMappedProduct = { ...validMappedProduct, currency: 'XYZ' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_CURRENCY', field: 'currency' }),
        ]),
      );
    });

    it('accepts valid currency codes', () => {
      for (const code of ['USD', 'EUR', 'GBP', 'JPY', 'BRL']) {
        const product: IMappedProduct = { ...validMappedProduct, currency: code };
        const result = step.validate(product);
        expect(result.validationErrors.find(e => e.code === 'INVALID_CURRENCY')).toBeUndefined();
      }
    });

    it('handles empty currency', () => {
      const product: IMappedProduct = { ...validMappedProduct, currency: '' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_CURRENCY' }),
        ]),
      );
    });
  });

  // ── EAN / UPC / ISBN validation ────────────────────────────────
  describe('identifier validation', () => {
    it('adds error for invalid EAN (wrong length)', () => {
      const product: IMappedProduct = { ...validMappedProduct, ean: '123' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_EAN', field: 'ean' }),
        ]),
      );
    });

    it('accepts valid 13-digit EAN', () => {
      const product: IMappedProduct = { ...validMappedProduct, ean: '1234567890123' };
      const result = step.validate(product);
      expect(result.validationErrors.find(e => e.code === 'INVALID_EAN')).toBeUndefined();
    });

    it('adds error for invalid UPC (wrong length)', () => {
      const product: IMappedProduct = { ...validMappedProduct, upc: '12345' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_UPC', field: 'upc' }),
        ]),
      );
    });

    it('accepts valid 12-digit UPC', () => {
      const product: IMappedProduct = { ...validMappedProduct, upc: '123456789012' };
      const result = step.validate(product);
      expect(result.validationErrors.find(e => e.code === 'INVALID_UPC')).toBeUndefined();
    });

    it('adds error for invalid ISBN', () => {
      const product: IMappedProduct = { ...validMappedProduct, isbn: 'abc' };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_ISBN', field: 'isbn' }),
        ]),
      );
    });

    it('accepts valid 10-digit and 13-digit ISBN', () => {
      for (const isbn of ['1234567890', '1234567890123']) {
        const product: IMappedProduct = { ...validMappedProduct, isbn };
        const result = step.validate(product);
        expect(result.validationErrors.find(e => e.code === 'INVALID_ISBN')).toBeUndefined();
      }
    });
  });

  // ── Image validation ────────────────────────────────────────────
  describe('image validation', () => {
    it('adds warning when no images', () => {
      const product: IMappedProduct = { ...validMappedProduct, images: [] };
      const result = step.validate(product);
      expect(result.isValid).toBe(true);
      expect(result.validationWarnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'NO_IMAGES', field: 'images' }),
        ]),
      );
    });

    it('adds error for invalid image URL', () => {
      const product: IMappedProduct = {
        ...validMappedProduct,
        images: [{ url: 'not-a-url', alt: 'bad' }],
      };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_IMAGE_URL', field: 'images' }),
        ]),
      );
    });

    it('accepts valid http and https image URLs', () => {
      const product: IMappedProduct = {
        ...validMappedProduct,
        images: [
          { url: 'http://example.com/img.jpg', alt: 'http' },
          { url: 'https://example.com/img.png', alt: 'https' },
        ],
      };
      const result = step.validate(product);
      expect(result.validationErrors.find(e => e.code === 'INVALID_IMAGE_URL')).toBeUndefined();
    });
  });

  // ── Stock validation ────────────────────────────────────────────
  describe('stock validation', () => {
    it('adds error for negative stock', () => {
      const product: IMappedProduct = { ...validMappedProduct, stockQuantity: -5 };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'NEGATIVE_STOCK', field: 'stockQuantity' }),
        ]),
      );
    });

    it('accepts zero stock', () => {
      const product: IMappedProduct = { ...validMappedProduct, stockQuantity: 0 };
      const result = step.validate(product);
      expect(result.validationErrors.find(e => e.code === 'NEGATIVE_STOCK')).toBeUndefined();
    });
  });

  // ── Sale price vs base price ────────────────────────────────────
  describe('sale price validation', () => {
    it('adds warning when sale price is higher than base price', () => {
      const product: IMappedProduct = {
        ...validMappedProduct,
        basePrice: 50,
        salePrice: 100,
      };
      const result = step.validate(product);
      expect(result.isValid).toBe(true);
      expect(result.validationWarnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'SALE_PRICE_HIGHER', field: 'salePrice' }),
        ]),
      );
    });

    it('no warning when sale price equals base price', () => {
      const product: IMappedProduct = {
        ...validMappedProduct,
        basePrice: 50,
        salePrice: 50,
      };
      const result = step.validate(product);
      expect(result.validationWarnings.find(w => w.code === 'SALE_PRICE_HIGHER')).toBeUndefined();
    });

    it('no warning when sale price is lower than base price', () => {
      const product: IMappedProduct = {
        ...validMappedProduct,
        basePrice: 100,
        salePrice: 80,
      };
      const result = step.validate(product);
      expect(result.validationWarnings.find(w => w.code === 'SALE_PRICE_HIGHER')).toBeUndefined();
    });
  });

  // ── Weight validation ───────────────────────────────────────────
  describe('weight validation', () => {
    it('adds error for negative weight', () => {
      const product: IMappedProduct = { ...validMappedProduct, weight: -1.5 };
      const result = step.validate(product);
      expect(result.isValid).toBe(false);
      expect(result.validationErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'NEGATIVE_WEIGHT', field: 'weight' }),
        ]),
      );
    });
  });

  // ── SKU validation ──────────────────────────────────────────────
  describe('SKU validation', () => {
    it('adds warning for SKU with special characters', () => {
      const product: IMappedProduct = { ...validMappedProduct, sku: 'SKU WITH SPACES!' };
      const result = step.validate(product);
      expect(result.validationWarnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'INVALID_SKU_FORMAT', field: 'sku' }),
        ]),
      );
    });

    it('accepts valid SKU format', () => {
      const product: IMappedProduct = { ...validMappedProduct, sku: 'SKU-001_v2.3' };
      const result = step.validate(product);
      expect(result.validationWarnings.find(w => w.code === 'INVALID_SKU_FORMAT')).toBeUndefined();
    });
  });

  // ── process (async wrapper) ────────────────────────────────────
  describe('process', () => {
    it('returns the same result as validate()', async () => {
      const validated = step.validate(validMappedProduct);
      const processed = await step.process(validMappedProduct, validContext);
      expect(processed).toEqual(validated);
    });
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('validator');
  });
});