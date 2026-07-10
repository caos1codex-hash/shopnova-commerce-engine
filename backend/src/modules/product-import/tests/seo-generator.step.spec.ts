import { SeoGeneratorStep } from '../steps/seo-generator.step';
import { validContext, makeValidatedProduct } from './helpers/test-fixtures';

interface SeoData {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string[];
}

function seo(result: { metadata: Record<string, unknown> }): SeoData {
  return result.metadata.seo as SeoData;
}

describe('SeoGeneratorStep', () => {
  let step: SeoGeneratorStep;

  beforeEach(() => {
    step = new SeoGeneratorStep();
  });

  // ── Meta title generation ──────────────────────────────────────
  describe('meta title', () => {
    it('returns name as-is when under 60 chars', async () => {
      const input = makeValidatedProduct({ name: 'Short Title' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaTitle).toBe('Short Title');
    });

    it('returns name as-is when exactly 60 chars', async () => {
      const title60 = 'A'.repeat(60);
      const input = makeValidatedProduct({ name: title60 });
      const result = await step.process(input, validContext);
      expect(seo(result).metaTitle).toBe(title60);
    });

    it('truncates to 57 chars + "..." when name exceeds 60 chars', async () => {
      const title80 = 'A'.repeat(80);
      const input = makeValidatedProduct({ name: title80 });
      const result = await step.process(input, validContext);
      expect(seo(result).metaTitle).toBe('A'.repeat(57) + '...');
      expect(seo(result).metaTitle.length).toBe(60);
    });

    it('trims whitespace before truncating', async () => {
      const input = makeValidatedProduct({ name: '  Hello World  ' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaTitle).toBe('Hello World');
    });
  });

  // ── Meta description generation ────────────────────────────────
  describe('meta description', () => {
    it('uses description when under 160 chars', async () => {
      const input = makeValidatedProduct({ description: 'A short product description.' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaDescription).toBe('A short product description.');
    });

    it('truncates description to 157 chars + "..." when exceeding 160', async () => {
      const longDesc = 'A'.repeat(200);
      const input = makeValidatedProduct({ description: longDesc });
      const result = await step.process(input, validContext);
      expect(seo(result).metaDescription).toBe('A'.repeat(157) + '...');
      expect(seo(result).metaDescription.length).toBe(160);
    });

    it('falls back to shortDescription when description is empty', async () => {
      const input = makeValidatedProduct({
        description: '',
        shortDescription: 'Fallback short description',
      });
      const result = await step.process(input, validContext);
      expect(seo(result).metaDescription).toBe('Fallback short description');
    });

    it('falls back to product name when both description and shortDescription are empty', async () => {
      const input = makeValidatedProduct({
        name: 'Product Name',
        description: '',
        shortDescription: '',
      });
      const result = await step.process(input, validContext);
      expect(seo(result).metaDescription).toBe('Product Name');
    });

    it('collapses multiple whitespace in description', async () => {
      const input = makeValidatedProduct({ description: 'hello    world' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaDescription).toBe('hello world');
    });
  });

  // ── Keyword extraction ─────────────────────────────────────────
  describe('keyword extraction', () => {
    it('extracts keywords from name', async () => {
      const input = makeValidatedProduct({ name: 'Sony Wireless Headphones', brand: undefined, condition: undefined });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('sony');
      expect(seo(result).metaKeywords).toContain('wireless');
      expect(seo(result).metaKeywords).toContain('headphones');
    });

    it('extracts keywords from brand', async () => {
      const input = makeValidatedProduct({ name: 'Headphones', brand: 'Sony', condition: undefined });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('sony');
    });

    it('extracts keywords from condition', async () => {
      const input = makeValidatedProduct({ name: 'Headphones', brand: undefined, condition: 'New' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('new');
    });

    it('filters out words shorter than 3 characters', async () => {
      const input = makeValidatedProduct({ name: 'A An The Product' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).not.toContain('a');
      expect(seo(result).metaKeywords).not.toContain('an');
      expect(seo(result).metaKeywords).toContain('the');
      expect(seo(result).metaKeywords).toContain('product');
    });

    it('includes EAN as a keyword', async () => {
      const input = makeValidatedProduct({ ean: '1234567890123', name: 'Product' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('1234567890123');
    });

    it('includes UPC as a keyword', async () => {
      const input = makeValidatedProduct({ upc: '123456789012', name: 'Product' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('123456789012');
    });

    it('includes ISBN as a keyword', async () => {
      const input = makeValidatedProduct({ isbn: '1234567890', name: 'Product' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('1234567890');
    });

    it('includes SKU as a keyword', async () => {
      const input = makeValidatedProduct({ sku: 'SKU-001', name: 'Product' });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords).toContain('SKU-001');
    });

    it('limits keywords to 15', async () => {
      // 16 unique long words
      const words = Array.from({ length: 16 }, (_, i) => `keyword${i}`);
      const input = makeValidatedProduct({ name: words.join(' ') });
      const result = await step.process(input, validContext);
      expect(seo(result).metaKeywords.length).toBeLessThanOrEqual(15);
    });

    it('deduplicates keywords', async () => {
      const input = makeValidatedProduct({ name: 'Product Product Product' });
      const result = await step.process(input, validContext);
      const productCount = seo(result).metaKeywords.filter((k: string) => k === 'product').length;
      expect(productCount).toBe(1);
    });
  });

  // ── Metadata structure ─────────────────────────────────────────
  describe('metadata structure', () => {
    it('stores SEO data under metadata.seo', async () => {
      const input = makeValidatedProduct({ metadata: {} });
      const result = await step.process(input, validContext);
      expect(seo(result).metaTitle).toBeDefined();
      expect(seo(result).metaDescription).toBeDefined();
      expect(seo(result).metaKeywords).toBeInstanceOf(Array);
    });

    it('preserves existing metadata keys', async () => {
      const input = makeValidatedProduct({ metadata: { existingKey: 'keep me' } });
      const result = await step.process(input, validContext);
      expect(result.metadata.existingKey).toBe('keep me');
    });
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('seo_generator');
  });
});