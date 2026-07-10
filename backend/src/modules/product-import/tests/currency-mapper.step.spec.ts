import { CurrencyMapperStep } from '../steps/currency-mapper.step';
import { validContext, makeValidatedProduct } from './helpers/test-fixtures';

describe('CurrencyMapperStep', () => {
  let step: CurrencyMapperStep;

  beforeEach(() => {
    step = new CurrencyMapperStep();
  });

  // ── Valid currency passes through ──────────────────────────────
  describe('valid currency', () => {
    it('keeps USD when it is valid', async () => {
      const input = makeValidatedProduct({ currency: 'USD' });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe('USD');
    });

    it('keeps EUR when it is valid', async () => {
      const input = makeValidatedProduct({ currency: 'EUR' });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe('EUR');
    });

    it('keeps BRL when it is valid', async () => {
      const input = makeValidatedProduct({ currency: 'BRL' });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe('BRL');
    });

    it('uppercases valid currency', async () => {
      const input = makeValidatedProduct({ currency: 'gbp' });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe('GBP');
    });
  });

  // ── Invalid currency → context default ─────────────────────────
  describe('invalid currency fallback to context default', () => {
    it('falls back to context defaultCurrency when product currency is invalid', async () => {
      const input = makeValidatedProduct({ currency: 'XYZ' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: 'EUR' } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('EUR');
    });

    it('falls back to context defaultCurrency when product currency is empty', async () => {
      const input = makeValidatedProduct({ currency: '' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: 'GBP' } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('GBP');
    });

    it('handles case-insensitive defaultCurrency from context', async () => {
      const input = makeValidatedProduct({ currency: 'INVALID' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: 'jpy' } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('JPY');
    });
  });

  // ── Invalid currency with no default → USD ─────────────────────
  describe('invalid currency fallback to USD', () => {
    it('falls back to USD when both product currency and context default are invalid', async () => {
      const input = makeValidatedProduct({ currency: 'FAKE' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: 'ALSOFAKE' } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('USD');
    });

    it('falls back to USD when context defaultCurrency is empty', async () => {
      const input = makeValidatedProduct({ currency: 'BAD' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: '' } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('USD');
    });

    it('falls back to USD when context defaultCurrency is undefined', async () => {
      const input = makeValidatedProduct({ currency: 'BAD' });
      const ctx = { ...validContext, config: { ...validContext.config, defaultCurrency: undefined } };
      const result = await step.process(input, ctx);
      expect(result.currency).toBe('USD');
    });
  });

  // ── All supported currencies ───────────────────────────────────
  describe('supported currencies list', () => {
    const supported = [
      'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'MXN',
      'BRL', 'ARS', 'PYG', 'CLP', 'COP', 'PEN', 'UYU', 'KRW', 'SGD', 'HKD',
      'NOK', 'SEK', 'DKK', 'NZD', 'ZAR', 'RUB', 'TRY', 'PLN', 'THB', 'IDR',
      'MYR', 'PHP', 'VND', 'TWD', 'AED', 'SAR',
    ];

    it.each(supported)('accepts %s as a valid currency', async (code) => {
      const input = makeValidatedProduct({ currency: code });
      const result = await step.process(input, validContext);
      expect(result.currency).toBe(code);
    });
  });

  // ── Immutability ───────────────────────────────────────────────
  describe('immutability', () => {
    it('does not mutate the input product', async () => {
      const input = makeValidatedProduct({ currency: 'EUR' });
      const originalCurrency = input.currency;
      await step.process(input, validContext);
      expect(input.currency).toBe(originalCurrency);
    });

    it('returns a new object reference', async () => {
      const input = makeValidatedProduct({ currency: 'USD' });
      const result = await step.process(input, validContext);
      expect(result).not.toBe(input);
    });
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('currency_mapper');
  });
});