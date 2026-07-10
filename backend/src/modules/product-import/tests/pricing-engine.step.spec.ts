import { PricingEngineStep } from '../steps/pricing-engine.step';
import { validContext, makeValidatedProduct } from './helpers/test-fixtures';

describe('PricingEngineStep', () => {
  let step: PricingEngineStep;

  beforeEach(() => {
    step = new PricingEngineStep();
  });

  // ── Margin application ─────────────────────────────────────────
  describe('margin application', () => {
    it('applies 20% margin to base price (100 → 120)', async () => {
      const input = makeValidatedProduct({ basePrice: 100 });
      const result = await step.process(input, validContext);
      expect(result.basePrice).toBe(120);
    });

    it('applies default 20% margin when context config has no marginPercent', async () => {
      const input = makeValidatedProduct({ basePrice: 50 });
      const ctx = { ...validContext, config: { ...validContext.config, marginPercent: undefined } };
      const result = await step.process(input, ctx);
      expect(result.basePrice).toBe(60);
    });

    it('applies custom margin from context', async () => {
      const input = makeValidatedProduct({ basePrice: 100 });
      const ctx = { ...validContext, config: { ...validContext.config, marginPercent: 50 } };
      const result = await step.process(input, ctx);
      expect(result.basePrice).toBe(150);
    });

    it('rounds to 2 decimal places', async () => {
      const input = makeValidatedProduct({ basePrice: 33.33 });
      const result = await step.process(input, validContext);
      // 33.33 * 1.2 = 39.996 → rounded to 40.00
      expect(result.basePrice).toBe(40);
    });

    it('handles small fractional prices', async () => {
      const input = makeValidatedProduct({ basePrice: 0.99 });
      const result = await step.process(input, validContext);
      // 0.99 * 1.2 = 1.188 → 1.19
      expect(result.basePrice).toBe(1.19);
    });
  });

  // ── Zero margin ────────────────────────────────────────────────
  describe('zero margin', () => {
    it('keeps price unchanged when margin is 0%', async () => {
      const input = makeValidatedProduct({ basePrice: 99.99 });
      const ctx = { ...validContext, config: { ...validContext.config, marginPercent: 0 } };
      const result = await step.process(input, ctx);
      expect(result.basePrice).toBe(99.99);
    });
  });

  // ── Original price in metadata ─────────────────────────────────
  describe('metadata', () => {
    it('stores original price in metadata', async () => {
      const input = makeValidatedProduct({ basePrice: 100, metadata: { key: 'value' } });
      const result = await step.process(input, validContext);
      expect(result.metadata.pricingOriginalPrice).toBe(100);
    });

    it('stores applied margin percent in metadata', async () => {
      const ctx = { ...validContext, config: { ...validContext.config, marginPercent: 30 } };
      const input = makeValidatedProduct({ basePrice: 100 });
      const result = await step.process(input, ctx);
      expect(result.metadata.pricingMarginApplied).toBe(30);
    });

    it('stores pricing timestamp in metadata', async () => {
      const input = makeValidatedProduct({ basePrice: 100 });
      const before = new Date().toISOString();
      const result = await step.process(input, validContext);
      const after = new Date().toISOString();
      expect(typeof result.metadata.pricingCalculatedAt).toBe('string');
      expect((result.metadata.pricingCalculatedAt as string) >= before).toBe(true);
      expect((result.metadata.pricingCalculatedAt as string) <= after).toBe(true);
    });

    it('preserves existing metadata keys', async () => {
      const input = makeValidatedProduct({ basePrice: 100, metadata: { existingKey: 'keep me' } });
      const result = await step.process(input, validContext);
      expect(result.metadata.existingKey).toBe('keep me');
    });
  });

  // ── Sale price clearing ────────────────────────────────────────
  describe('sale price clearing', () => {
    it('clears salePrice when it is >= basePrice after margin', async () => {
      const input = makeValidatedProduct({ basePrice: 100, salePrice: 130 });
      const result = await step.process(input, validContext);
      // After 20% margin: 120. salePrice 130 >= 120 → cleared
      expect(result.salePrice).toBeUndefined();
    });

    it('clears salePrice when it equals the new basePrice', async () => {
      const input = makeValidatedProduct({ basePrice: 100, salePrice: 120 });
      const result = await step.process(input, validContext);
      expect(result.salePrice).toBeUndefined();
    });

    it('keeps salePrice when it is lower than basePrice after margin', async () => {
      const input = makeValidatedProduct({ basePrice: 100, salePrice: 90 });
      const result = await step.process(input, validContext);
      // After 20% margin: 120. salePrice 90 < 120 → kept
      expect(result.salePrice).toBe(90);
    });

    it('keeps salePrice undefined when it was originally undefined', async () => {
      const input = makeValidatedProduct({ basePrice: 100, salePrice: undefined });
      const result = await step.process(input, validContext);
      expect(result.salePrice).toBeUndefined();
    });
  });

  // ── Cost price capping ─────────────────────────────────────────
  describe('cost price capping', () => {
    it('caps costPrice to 90% of new basePrice when it exceeds it', async () => {
      const input = makeValidatedProduct({ basePrice: 100, costPrice: 200 });
      const result = await step.process(input, validContext);
      // new basePrice = 120, 90% = 108
      expect(result.costPrice).toBe(108);
    });

    it('keeps costPrice when it is lower than basePrice', async () => {
      const input = makeValidatedProduct({ basePrice: 100, costPrice: 50 });
      const result = await step.process(input, validContext);
      expect(result.costPrice).toBe(50);
    });

    it('leaves costPrice undefined when originally undefined', async () => {
      const input = makeValidatedProduct({ basePrice: 100, costPrice: undefined });
      const result = await step.process(input, validContext);
      expect(result.costPrice).toBeUndefined();
    });
  });

  // ── Immutability ───────────────────────────────────────────────
  it('does not mutate the input product', async () => {
    const input = makeValidatedProduct({ basePrice: 100 });
    const originalPrice = input.basePrice;
    await step.process(input, validContext);
    expect(input.basePrice).toBe(originalPrice);
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('pricing');
  });
});