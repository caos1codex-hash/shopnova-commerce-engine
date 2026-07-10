import { StockProcessorStep } from '../steps/stock-processor.step';
import { validContext, makeValidatedProduct } from './helpers/test-fixtures';

describe('StockProcessorStep', () => {
  let step: StockProcessorStep;

  beforeEach(() => {
    step = new StockProcessorStep();
  });

  // ── Positive stock ─────────────────────────────────────────────
  describe('positive stock', () => {
    it('preserves positive stock quantity', async () => {
      const input = makeValidatedProduct({ stockQuantity: 42 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(42);
    });

    it('preserves zero stock', async () => {
      const input = makeValidatedProduct({ stockQuantity: 0 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });
  });

  // ── Negative stock clamping ────────────────────────────────────
  describe('negative stock clamping', () => {
    it('clamps negative stock to 0', async () => {
      const input = makeValidatedProduct({ stockQuantity: -10 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });

    it('clamps very large negative stock to 0', async () => {
      const input = makeValidatedProduct({ stockQuantity: -999999 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });

    it('converts NaN to 0', async () => {
      const input = makeValidatedProduct({ stockQuantity: NaN });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });

    it('converts undefined-equivalent (0 from Number()) to 0', async () => {
      const input = makeValidatedProduct({ stockQuantity: 0 });
      const result = await step.process(input, validContext);
      expect(result.stockQuantity).toBe(0);
    });
  });

  // ── Metadata recording ─────────────────────────────────────────
  describe('metadata recording', () => {
    it('records original stock in metadata', async () => {
      const input = makeValidatedProduct({ stockQuantity: 25, metadata: {} });
      const result = await step.process(input, validContext);
      expect(result.metadata.stockOriginal).toBe(25);
    });

    it('records processed stock in metadata', async () => {
      const input = makeValidatedProduct({ stockQuantity: 25, metadata: {} });
      const result = await step.process(input, validContext);
      expect(result.metadata.stockAfterProcessing).toBe(25);
    });

    it('records original negative stock in metadata before clamping', async () => {
      const input = makeValidatedProduct({ stockQuantity: -5, metadata: {} });
      const result = await step.process(input, validContext);
      expect(result.metadata.stockOriginal).toBe(-5);
      expect(result.metadata.stockAfterProcessing).toBe(0);
    });

    it('preserves existing metadata keys', async () => {
      const input = makeValidatedProduct({
        stockQuantity: 10,
        metadata: { existingKey: 'keep me' },
      });
      const result = await step.process(input, validContext);
      expect(result.metadata.existingKey).toBe('keep me');
    });
  });

  // ── Immutability ───────────────────────────────────────────────
  it('does not mutate the input product', async () => {
    const input = makeValidatedProduct({ stockQuantity: -5 });
    const originalStock = input.stockQuantity;
    await step.process(input, validContext);
    expect(input.stockQuantity).toBe(originalStock);
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('stock_processor');
  });
});