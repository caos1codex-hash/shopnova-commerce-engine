import { Injectable, Logger } from '@nestjs/common';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

const VALID_CURRENCIES = new Set([
  'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL', 'ARS',
  'PYG', 'CLP', 'COP', 'PEN', 'UYU', 'KRW', 'SGD', 'HKD', 'NOK', 'SEK', 'DKK', 'NZD',
  'ZAR', 'RUB', 'TRY', 'PLN', 'THB', 'IDR', 'MYR', 'PHP', 'VND', 'TWD', 'AED', 'SAR',
]);

@Injectable()
export class CurrencyMapperStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(CurrencyMapperStep.name);
  readonly name: PipelineStepName = 'currency_mapper';

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    const current = (input.currency || '').toUpperCase();
    const configured = (context.config.defaultCurrency || '').toUpperCase();

    let targetCurrency = current;

    if (!VALID_CURRENCIES.has(current)) {
      this.logger.warn(`Invalid currency "${current}" for [${input.externalId}], falling back`);
      if (VALID_CURRENCIES.has(configured)) {
        targetCurrency = configured;
      } else {
        targetCurrency = 'USD';
      }
    }

    if (targetCurrency !== current) {
      this.logger.log(`Currency changed: ${current} → ${targetCurrency} for [${input.externalId}]`);
    }

    return { ...input, currency: targetCurrency };
  }
}