import { Injectable, Logger } from '@nestjs/common';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class StockProcessorStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(StockProcessorStep.name);
  readonly name: PipelineStepName = 'stock_processor';

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    const stock = Math.max(0, Number(input.stockQuantity) || 0);
    const status = stock === 0 ? 'OUT_OF_STOCK' : undefined;

    this.logger.log(`Stock processed for [${input.externalId}]: qty=${stock}${status ? ` → ${status}` : ''}`);

    return {
      ...input,
      stockQuantity: stock,
      metadata: {
        ...input.metadata,
        stockOriginal: input.stockQuantity,
        stockAfterProcessing: stock,
      },
    };
  }
}