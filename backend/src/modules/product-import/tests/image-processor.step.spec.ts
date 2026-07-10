import { ImageProcessorStep } from '../steps/image-processor.step';
import { validContext, makeValidatedProduct } from './helpers/test-fixtures';

describe('ImageProcessorStep', () => {
  let step: ImageProcessorStep;

  beforeEach(() => {
    step = new ImageProcessorStep();
  });

  // ── Filter invalid URLs ────────────────────────────────────────
  describe('filtering invalid URLs', () => {
    it('keeps valid https image URLs', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/img.jpg', alt: 'test' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(1);
      expect(result.images[0].url).toBe('https://example.com/img.jpg');
    });

    it('keeps valid http image URLs', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'http://cdn.example.com/photo.png', alt: 'http' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(1);
    });

    it('filters out URLs without protocol', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'example.com/image.jpg', alt: 'no protocol' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(0);
    });

    it('filters out empty URLs', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: '', alt: 'empty' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(0);
    });

    it('filters mixed valid and invalid URLs', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/valid.jpg', alt: 'valid' },
          { url: 'not-a-url', alt: 'invalid' },
          { url: 'https://example.com/also-valid.png', alt: 'valid2' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(2);
    });
  });

  // ── Primary image assignment ───────────────────────────────────
  describe('primary image assignment', () => {
    it('sets first image as primary when none is marked', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/a.jpg', alt: 'a', isPrimary: false },
          { url: 'https://example.com/b.jpg', alt: 'b', isPrimary: false },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images[0].isPrimary).toBe(true);
      expect(result.images[1].isPrimary).toBe(false);
    });

    it('preserves existing primary image', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/a.jpg', alt: 'a', isPrimary: false },
          { url: 'https://example.com/b.jpg', alt: 'b', isPrimary: true },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images[0].isPrimary).toBe(true);
      expect(result.images[0].url).toContain('b.jpg');
    });

    it('does not set primary when images are empty', async () => {
      const input = makeValidatedProduct({ images: [] });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(0);
    });
  });

  // ── Sorting ────────────────────────────────────────────────────
  describe('sorting', () => {
    it('sorts primary image first', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/a.jpg', alt: 'a', isPrimary: false },
          { url: 'https://example.com/b.jpg', alt: 'b', isPrimary: true },
          { url: 'https://example.com/c.jpg', alt: 'c', isPrimary: false },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images[0].isPrimary).toBe(true);
      expect(result.images[0].url).toContain('b.jpg');
    });

    it('maintains order for non-primary images', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/first.jpg', alt: 'first', isPrimary: true },
          { url: 'https://example.com/second.jpg', alt: 'second', isPrimary: false },
          { url: 'https://example.com/third.jpg', alt: 'third', isPrimary: false },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.images[1].url).toContain('second.jpg');
      expect(result.images[2].url).toContain('third.jpg');
    });
  });

  // ── Format counting in metadata ────────────────────────────────
  describe('format counting', () => {
    it('counts different image formats', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/a.jpg', alt: 'a' },
          { url: 'https://example.com/b.jpg', alt: 'b' },
          { url: 'https://example.com/c.png', alt: 'c' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.metadata.imageFormats).toEqual({
        JPG: 2,
        PNG: 1,
      });
    });

    it('records image count in metadata', async () => {
      const input = makeValidatedProduct({
        images: [
          { url: 'https://example.com/a.jpg', alt: 'a' },
          { url: 'https://example.com/b.png', alt: 'b' },
        ],
      });
      const result = await step.process(input, validContext);
      expect(result.metadata.imageCount).toBe(2);
    });

    it('handles JPEG extension', async () => {
      const input = makeValidatedProduct({
        images: [{ url: 'https://example.com/photo.jpeg', alt: 'jpeg' }],
      });
      const result = await step.process(input, validContext);
      expect(result.metadata.imageFormats).toEqual({ JPEG: 1 });
    });

    it('handles WEBP extension', async () => {
      const input = makeValidatedProduct({
        images: [{ url: 'https://example.com/photo.webp', alt: 'webp' }],
      });
      const result = await step.process(input, validContext);
      expect(result.metadata.imageFormats).toEqual({ WEBP: 1 });
    });

    it('counts UNKNOWN format for URLs without recognized extension', async () => {
      const input = makeValidatedProduct({
        images: [{ url: 'https://example.com/photo?format=jpg', alt: 'no-ext' }],
      });
      const result = await step.process(input, validContext);
      expect(result.metadata.imageFormats).toEqual({ UNKNOWN: 1 });
    });
  });

  // ── Empty images array ─────────────────────────────────────────
  describe('empty images', () => {
    it('handles empty images array gracefully', async () => {
      const input = makeValidatedProduct({ images: [] });
      const result = await step.process(input, validContext);
      expect(result.images).toHaveLength(0);
      expect(result.metadata.imageCount).toBe(0);
      expect(result.metadata.imageProcessingNote).toBe('No images provided');
    });
  });

  // ── URL normalization ──────────────────────────────────────────
  describe('URL normalization', () => {
    it('removes query parameters from image URLs', async () => {
      const input = makeValidatedProduct({
        images: [{ url: 'https://example.com/img.jpg?width=200&height=200', alt: 'tracked' }],
      });
      const result = await step.process(input, validContext);
      expect(result.images[0].url).toBe('https://example.com/img.jpg');
    });
  });

  // ── Alt text fallback ──────────────────────────────────────────
  describe('alt text fallback', () => {
    it('uses product name as alt when alt is empty', async () => {
      const input = makeValidatedProduct({
        name: 'Cool Product',
        images: [{ url: 'https://example.com/img.jpg', alt: '' }],
      });
      const result = await step.process(input, validContext);
      expect(result.images[0].alt).toBe('Cool Product');
    });
  });

  // ── Step name ──────────────────────────────────────────────────
  it('has the correct step name', () => {
    expect(step.name).toBe('image_processor');
  });
});