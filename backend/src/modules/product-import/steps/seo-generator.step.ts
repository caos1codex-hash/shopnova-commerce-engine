import { Injectable, Logger } from '@nestjs/common';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class SeoGeneratorStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(SeoGeneratorStep.name);
  readonly name: PipelineStepName = 'seo_generator';

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    const metaTitle = this.generateMetaTitle(input.name);
    const metaDescription = this.generateMetaDescription(input);

    const seoMetadata = {
      metaTitle,
      metaDescription,
      metaKeywords: this.extractKeywords(input),
    };

    this.logger.log(`SEO generated for [${input.externalId}]: "${metaTitle}"`);

    return {
      ...input,
      metadata: {
        ...input.metadata,
        seo: seoMetadata,
      },
    };
  }

  private generateMetaTitle(name: string): string {
    const title = name.trim();
    if (title.length <= 60) return title;
    return title.substring(0, 57).trim() + '...';
  }

  private generateMetaDescription(product: IValidatedProduct): string {
    const desc = product.description?.trim() || product.shortDescription?.trim() || '';
    if (!desc) return product.name;

    // Clean and truncate
    const clean = desc.replace(/\s+/g, ' ').trim();
    if (clean.length <= 160) return clean;
    return clean.substring(0, 157).trim() + '...';
  }

  private extractKeywords(product: IValidatedProduct): string[] {
    const words: Set<string> = new Set();
    const sources = [product.name, product.brand, product.condition].filter(Boolean).join(' ');

    for (const word of sources.toLowerCase().split(/\s+/)) {
      if (word.length > 2) words.add(word);
    }

    // Add identifier codes as keywords
    if (product.ean) words.add(product.ean);
    if (product.upc) words.add(product.upc);
    if (product.isbn) words.add(product.isbn);
    if (product.sku) words.add(product.sku);

    return Array.from(words).slice(0, 15);
  }
}