import { Injectable, Logger } from '@nestjs/common';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class PricingEngineStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(PricingEngineStep.name);
  readonly name: PipelineStepName = 'pricing';

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    const margin = context.config.marginPercent ?? 20;
    const marginMultiplier = 1 + margin / 100;
    const originalPrice = input.basePrice;
    const newPrice = Math.round(originalPrice * marginMultiplier * 100) / 100;

    const updatedMetadata = {
      ...input.metadata,
      pricingOriginalPrice: originalPrice,
      pricingMarginApplied: margin,
      pricingCalculatedAt: new Date().toISOString(),
    };

    let salePrice = input.salePrice;
    let costPrice = input.costPrice;

    // Ensure salePrice is lower than basePrice
    if (salePrice !== undefined && salePrice >= newPrice) {
      this.logger.debug(`Sale price ${salePrice} >= base ${newPrice}, clearing sale price`);
      salePrice = undefined;
    }

    // Ensure costPrice is lower than basePrice
    if (costPrice !== undefined && costPrice >= newPrice) {
      this.logger.debug(`Cost price ${costPrice} >= base ${newPrice}, capping cost`);
      costPrice = Math.round(newPrice * 0.9 * 100) / 100;
    }

    this.logger.log(
      `Pricing [${input.externalId}]: ${originalPrice} × ${marginMultiplier} = ${newPrice} ${input.currency}`,
    );

    return {
      ...input,
      basePrice: newPrice,
      salePrice,
      costPrice,
      metadata: updatedMetadata,
    };
  }
}