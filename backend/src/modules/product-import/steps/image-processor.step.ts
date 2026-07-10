import { Injectable, Logger } from '@nestjs/common';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

const URL_REGEX = /^https?:\/\/.+\..+/i;
const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|webp|avif|gif|svg|bmp)(\?.*)?$/i;

@Injectable()
export class ImageProcessorStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(ImageProcessorStep.name);
  readonly name: PipelineStepName = 'image_processor';

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    if (!input.images || input.images.length === 0) {
      return {
        ...input,
        metadata: { ...input.metadata, imageCount: 0, imageProcessingNote: 'No images provided' },
      };
    }

    const processedImages = input.images
      .filter(img => {
        if (!img.url || !URL_REGEX.test(img.url)) {
          this.logger.warn(`Invalid image URL filtered: ${img.url}`);
          return false;
        }
        return true;
      })
      .map((img, index) => ({
        url: this.normalizeImageUrl(img.url),
        alt: img.alt || input.name || '',
        isPrimary: img.isPrimary || false,
        sortOrder: index,
      }));

    // Ensure at least one primary image
    if (processedImages.length > 0 && !processedImages.some(img => img.isPrimary)) {
      processedImages[0].isPrimary = true;
    }

    // Sort: primary first, then by order
    processedImages.sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    });

    const formatCounts: Record<string, number> = {};
    for (const img of processedImages) {
      const match = img.url.match(IMAGE_EXTENSIONS);
      const ext = match ? match[1].toUpperCase() : 'UNKNOWN';
      formatCounts[ext] = (formatCounts[ext] || 0) + 1;
    }

    this.logger.log(
      `Processed ${processedImages.length} images for [${input.externalId}] (formats: ${JSON.stringify(formatCounts)})`,
    );

    return {
      ...input,
      images: processedImages,
      metadata: {
        ...input.metadata,
        imageCount: processedImages.length,
        imageFormats: formatCounts,
        imagesDownloaded: !context.config.downloadImages ? false : undefined,
      },
    };
  }

  private normalizeImageUrl(url: string): string {
    // Remove tracking parameters that break images
    try {
      const parsed = new URL(url);
      // Keep the URL clean but preserve format
      return url.split('?')[0] || url;
    } catch {
      return url;
    }
  }
}