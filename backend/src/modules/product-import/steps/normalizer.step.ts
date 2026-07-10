import { Injectable, Logger } from '@nestjs/common';
import {
  IValidatedProduct,
  INormalizedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class NormalizerStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(NormalizerStep.name);
  readonly name: PipelineStepName = 'normalizer';

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    this.logger.log(`Normalizing product [${input.externalId}]`);

    const name = input.name.trim().substring(0, 500);
    const slug = this.regenerateSlug(name);
    const description = input.description?.trim() || name;
    const currency = (input.currency || context.config.defaultCurrency || 'USD').toUpperCase();
    const basePrice = Math.max(0, Number(input.basePrice) || 0);
    const stockQuantity = Math.max(0, Number(input.stockQuantity) || 0);
    const shortDescription = input.shortDescription?.trim() || description.substring(0, 200);

    const normalized: IValidatedProduct = {
      ...input,
      name,
      slug,
      description,
      shortDescription,
      currency,
      basePrice,
      stockQuantity,
      salePrice: input.salePrice !== undefined ? Math.max(0, input.salePrice) : undefined,
      costPrice: input.costPrice !== undefined ? Math.max(0, input.costPrice) : undefined,
      weight: input.weight !== undefined ? Math.max(0, input.weight) : undefined,
    };

    this.logger.log(`Normalized [${input.externalId}] → "${normalized.name}" (${normalized.basePrice} ${normalized.currency})`);
    return normalized;
  }

  private regenerateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 200);
  }
}