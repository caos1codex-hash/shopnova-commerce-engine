import { Injectable, Logger } from '@nestjs/common';
import {
  IMappedProduct,
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

const VALID_CURRENCY_CODES = new Set([
  'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL', 'ARS',
  'PYG', 'CLP', 'COP', 'PEN', 'UYU', 'KRW', 'SGD', 'HKD', 'NOK', 'SEK', 'DKK', 'NZD',
  'ZAR', 'RUB', 'TRY', 'PLN', 'THB', 'IDR', 'MYR', 'PHP', 'VND', 'TWD', 'AED', 'SAR',
]);

const EAN_REGEX = /^\d{13}$/;
const UPC_REGEX = /^\d{12}$/;
const ISBN_REGEX = /^(?:\d{10}|\d{13})$/;
const SKU_REGEX = /^[a-zA-Z0-9\-_.]+$/;
const URL_REGEX = /^https?:\/\/.+\..+/i;

@Injectable()
export class ProductValidatorStep implements IPipelineStep<IMappedProduct, IValidatedProduct> {
  private readonly logger = new Logger(ProductValidatorStep.name);
  readonly name: PipelineStepName = 'validator';

  validate(product: IMappedProduct): IValidatedProduct {
    const errors: IValidatedProduct['validationErrors'] = [];
    const warnings: IValidatedProduct['validationWarnings'] = [];

    // Title validation
    if (!product.name || product.name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Product title is required', code: 'EMPTY_TITLE' });
    } else if (product.name.trim().length < 2) {
      errors.push({ field: 'name', message: 'Product title must be at least 2 characters', code: 'SHORT_TITLE' });
    } else if (product.name.trim().length > 500) {
      warnings.push({ field: 'name', message: 'Product title exceeds 500 characters, will be truncated', code: 'LONG_TITLE' });
    }

    // Description validation
    if (!product.description || product.description.trim().length === 0) {
      errors.push({ field: 'description', message: 'Product description is required', code: 'EMPTY_DESCRIPTION' });
    }

    // Price validation
    if (product.basePrice === undefined || product.basePrice === null || product.basePrice < 0) {
      errors.push({ field: 'basePrice', message: 'Valid price is required', code: 'INVALID_PRICE' });
    } else if (product.basePrice === 0) {
      warnings.push({ field: 'basePrice', message: 'Price is zero', code: 'ZERO_PRICE' });
    }

    // Currency validation
    if (!product.currency || !VALID_CURRENCY_CODES.has(product.currency.toUpperCase())) {
      errors.push({ field: 'currency', message: `Invalid currency code: ${product.currency}`, code: 'INVALID_CURRENCY' });
    }

    // SKU validation
    if (product.sku && !SKU_REGEX.test(product.sku)) {
      warnings.push({ field: 'sku', message: `SKU format may be invalid: ${product.sku}`, code: 'INVALID_SKU_FORMAT' });
    }

    // EAN validation
    if (product.ean && !EAN_REGEX.test(product.ean)) {
      errors.push({ field: 'ean', message: `Invalid EAN format: ${product.ean}`, code: 'INVALID_EAN' });
    }

    // UPC validation
    if (product.upc && !UPC_REGEX.test(product.upc)) {
      errors.push({ field: 'upc', message: `Invalid UPC format: ${product.upc}`, code: 'INVALID_UPC' });
    }

    // ISBN validation
    if (product.isbn && !ISBN_REGEX.test(product.isbn)) {
      errors.push({ field: 'isbn', message: `Invalid ISBN format: ${product.isbn}`, code: 'INVALID_ISBN' });
    }

    // Image validation
    if (product.images.length === 0) {
      warnings.push({ field: 'images', message: 'Product has no images', code: 'NO_IMAGES' });
    } else {
      for (const img of product.images) {
        if (!img.url || !URL_REGEX.test(img.url)) {
          errors.push({ field: 'images', message: `Invalid image URL: ${img.url}`, code: 'INVALID_IMAGE_URL' });
          break;
        }
      }
    }

    // Stock validation
    if (product.stockQuantity < 0) {
      errors.push({ field: 'stockQuantity', message: 'Stock quantity cannot be negative', code: 'NEGATIVE_STOCK' });
    }

    // Sale price vs base price
    if (product.salePrice !== undefined && product.salePrice > product.basePrice) {
      warnings.push({ field: 'salePrice', message: 'Sale price is higher than base price', code: 'SALE_PRICE_HIGHER' });
    }

    // Weight validation
    if (product.weight !== undefined && product.weight < 0) {
      errors.push({ field: 'weight', message: 'Weight cannot be negative', code: 'NEGATIVE_WEIGHT' });
    }

    return {
      ...product,
      validationErrors: errors,
      validationWarnings: warnings,
      isValid: errors.length === 0,
    };
  }

  async process(input: IMappedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    const result = this.validate(input);

    if (result.isValid) {
      this.logger.log(`Product [${input.externalId}] passed validation`);
    } else {
      this.logger.warn(
        `Product [${input.externalId}] failed validation: ${result.validationErrors.map(e => e.code).join(', ')}`,
      );
    }

    if (result.validationWarnings.length > 0) {
      this.logger.debug(
        `Product [${input.externalId}] warnings: ${result.validationWarnings.map(w => w.code).join(', ')}`,
      );
    }

    return result;
  }
}