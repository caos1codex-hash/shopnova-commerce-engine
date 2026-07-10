import { NormalizerStep } from '../steps/normalizer.step';
import { validMappedProduct, validContext, makeValidatedProduct } from './helpers/test-fixtures';

describe('NormalizerStep', () => {
  let step: NormalizerStep;

  beforeEach(() => {
    step = new NormalizerStep();
  });

  // ── Name trimming ──────────────────────────────────────────────
  describe('name trimming', () => {
    it('trims whitespace from name', async () => {
      const input = makeValidatedProduct({ name: '  Hello World  ' });
      const result = await step.process(input, validContext);
      expect(result.name).toBe('Hello World');
    });

    it('truncates name to 500 characters', async () => {
      const longName = 'A'.repeat(600);
      const input = makeValidatedProduct({ name: longName });
      const result = await step.process(input, validContext);
      expect(result.name.length).toBe(500);
    });

    it('leaves name unchanged when under 500 chars', async () => {
      const input = makeValidatedProduct({ name: 'Short' });
      const result = await step.process(input, validContext);
      expect(result.name).toBe('Short');
    });
  });

  // ── Slug regeneration ──────────────────────────────────────────
  describe('slug regeneration', () => {
    it('regenerates slug from the normalized name', async () => {
      const input = makeValidatedProduct({
        name: 'Brand New Product',
        slug: 'old-slug',
      });
      const result = await step.process(input, validContext);
      expect(result.slug).toBe('brand-new-product');
    });

    it('produces a different slug when name changes', async () => {
      const input = makeValidatedProduct({
        name: 'Updated Title',
        slug: 'old-slug',
      });
      const result = await step.process(input, validContext);
      expect(result.slug).toBe('updated-title');
      expect(result.slug).not.toBe('old-slug');
    });

    it('handles unicode in name for slug', async () => {
      const input = makeValidatedProduct({ name: 'Café Résumé' });
      const result = await step.process(input, validContext);
      expect(result.slug).toBe('cafe-resume');
    });
  });

  // ── Currency normalization ─────────────────────────────────────
  describe('currency normalization', () => {
    it('uses existing currency when valid', async () => {
      const input = makeValidatedProduct({ currency: 'EUR' });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe('EUR');
    });

    it('falls back to context defaultCurrency when product currency is empty', async () => {
      const input = makeValidatedProduct({ currency: '' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: 'GBP' } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('GBP');
    });

    it('falls back to USD when both product currency and context default are missing', async () => {
      const input = makeValidatedProduct({ currency: '' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: undefined } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('USD');
    });

    it('uppercases currency', async () => {
      const input = makeValidatedProduct({ currency: 'eur' });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe('EUR');
    });
  });

  // ── Price clamping ─────────────────────────────────────────────
  describe('price clamping', () => {
    it('clamps negative basePrice to 0', async () => {
      const input = makeValidatedProduct({ basePrice: -10 });
      const result = await step.process(input, validContext);
      expect(result.basePrice).toBe(0);
    });

    it('clamps negative salePrice to 0', async () => {
      const input = makeValidatedProduct({ basePrice: 100, salePrice: -5 });
      const result = await step.process(input, validContext);
      expect(result.salePrice).toBe(0);
    });

    it('clamps negative costPrice to 0', async () => {
      const input = makeValidatedProduct({ basePrice: 100, costPrice: -1 });
      const result = await step.process(input, validContext);
      expect(result.costPrice).toBe(0);
    });

    it('preserves positive prices', async () => {
      const input = makeValidatedProduct({ basePrice: 50, salePrice: 40, costPrice: 30 });
      const result = await step.process(input, validContext);
      expect(result.basePrice).toBe(50);
      expect(result.salePrice).toBe(40);
      expect(result.costPrice).toBe(30);
    });

    it('leaves salePrice undefined when originally undefined', async () => {
      const input = makeValidatedProduct({ salePrice: undefined });
      const result = await step.process(input, validContext);
      expect(result.salePrice).toBeUndefined();
    });
  });

  // ── Stock clamping ─────────────────────────────────────────────
  describe('stock clamping', () => {
    it('clamps negative stock to 0', async () => {
      const input = makeValidatedProduct({ stockQuantity: -5 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });

    it('preserves positive stock', async () => {
      const input = makeValidatedProduct({ stockQuantity: 42 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(42);
    });

    it('converts NaN stock to 0', async () => {
      const input = makeValidatedProduct({ stockQuantity: NaN });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });
  });

  // ── Weight clamping ────────────────────────────────────────────
  describe('weight clamping', () => {
    it('clamps negative weight to 0', async () => {
      const input = makeValidatedProduct({ weight: -2.5 });
      const result = await step.process(input, validContext);
      expect(result.weight).toBe(0);
    });

    it('leaves weight undefined when originally undefined', async () => {
      const input = makeValidatedProduct({ weight: undefined });
      const result = await step.process(input, validContext);
      expect(result.weight).toBeUndefined();
    });
  });

  // ── Description handling ───────────────────────────────────────
  describe('description handling', () => {
    it('uses name when description is empty', async () => {
      const input = makeValidatedProduct({ description: '', name: 'Fallback Name' });
      const result = await step.process(input, validContext);
      expect(result.description).toBe('Fallback Name');
    });

    it('trims description', async () => {
      const input = makeValidatedProduct({ description: '  hello world  ' });
      const result = await step.process(input, validContext);
      expect(result.description).toBe('hello world');
    });
  });

  // ── Short description ─────────────────────────────────────────
  describe('short description', () => {
    it('uses existing shortDescription when set', async () => {
      const input = makeValidatedProduct({ shortDescription: 'Keep this' });
      const result = await step.process(input, validContext);
      expect(result.shortDescription).toBe('Keep this');
    });

    it('falls back to first 200 chars of description when shortDescription is empty', async () => {
      const longDesc = 'A'.repeat(300);
      const input = makeValidatedProduct({ description: longDesc, shortDescription: '' });
      const result = await step.process(input, validContext);
      expect(result.shortDescription).toBe('A'.repeat(200));
    });
  });

  // ── Validation state preservation ──────────────────────────────
  describe('validation state preservation', () => {
    it('preserves validationErrors and validationWarnings', async () => {
      const input = makeValidatedProduct({
        validationErrors: [{ field: 'test', message: 'err', code: 'TEST' }],
        validationWarnings: [{ field: 'test', message: 'warn', code: 'TEST_WARN' }],
        isValid: false,
      });
      const result = await step.process(input, validContext);
      expect(result.validationErrors).toHaveLength(1);
      expect(result.validationWarnings).toHaveLength(1);
      expect(result.isValid).toBe(false);
    });
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('normalizer');
  });
});