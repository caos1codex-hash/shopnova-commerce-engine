import { Injectable, Logger } from '@nestjs/common';
import {
  IRawProduct,
  IMappedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class ProductMapperStep implements IPipelineStep<IRawProduct, IMappedProduct> {
  private readonly logger = new Logger(ProductMapperStep.name);
  readonly name: PipelineStepName = 'mapper';

  private readonly htmlStripRegex = /<[^>]*>/g;
  private readonly slugRegex = /[^a-z0-9]+/g;
  private readonly trimSlugRegex = /^-|-$/g;
  private readonly providerMappers: Map<string, (raw: IRawProduct) => Partial<IMappedProduct>> = new Map();

  constructor() {
    this.registerProviderDefaults();
  }

  supportsProvider(provider: string): boolean {
    return true; // Universal mapper supports all providers
  }

  map(rawProduct: IRawProduct): IMappedProduct {
    const providerOverrides = this.providerMappers.get(rawProduct.provider.toUpperCase())?.(rawProduct) ?? {};

    const name = rawProduct.title?.trim() || 'Untitled Product';
    const slug = this.generateSlug(name);
    const description = this.cleanDescription(rawProduct.description || '');

    return {
      externalId: rawProduct.externalId,
      provider: rawProduct.provider,
      name,
      slug,
      description,
      shortDescription: rawProduct.shortDescription?.trim() || description.substring(0, 200),
      sku: rawProduct.sku?.trim(),
      basePrice: Number(rawProduct.price) || 0,
      salePrice: rawProduct.salePrice ? Number(rawProduct.salePrice) : undefined,
      costPrice: rawProduct.costPrice ? Number(rawProduct.costPrice) : undefined,
      currency: (rawProduct.currency || 'USD').toUpperCase().trim(),
      stockQuantity: Number(rawProduct.stockQuantity) || 0,
      weight: rawProduct.weight ? Number(rawProduct.weight) : undefined,
      dimensions: rawProduct.dimensions || undefined,
      categoryId: undefined,
      categoryExternalId: rawProduct.categoryExternalId,
      images: (rawProduct.images || []).map(img => ({
        url: img.url,
        alt: img.alt || '',
        isPrimary: img.isPrimary || false,
      })),
      ean: rawProduct.ean?.trim(),
      upc: rawProduct.upc?.trim(),
      isbn: rawProduct.isbn?.trim(),
      brand: rawProduct.brand?.trim(),
      condition: rawProduct.condition?.trim(),
      attributes: rawProduct.attributes || {},
      productUrl: rawProduct.productUrl,
      metadata: {
        brand: rawProduct.brand?.trim(),
        condition: rawProduct.condition?.trim(),
        originalPrice: rawProduct.price,
        originalCurrency: rawProduct.currency,
        productUrl: rawProduct.productUrl,
        ...providerOverrides,
      },
      rawData: rawProduct.rawData || {},
    };
  }

  async process(input: IRawProduct, context: IPipelineContext): Promise<IMappedProduct> {
    this.logger.log(`Mapping product [${input.externalId}] from ${input.provider}`);
    const mapped = this.map(input);
    this.logger.log(`Mapped [${input.externalId}] → "${mapped.name}" (${mapped.basePrice} ${mapped.currency})`);
    return mapped;
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(this.slugRegex, '-')
      .replace(this.trimSlugRegex, '')
      .substring(0, 200);
  }

  private cleanDescription(html: string): string {
    if (!html) return '';
    return html
      .replace(this.htmlStripRegex, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private registerProviderDefaults(): void {
    this.providerMappers.set('EBAY', (raw) => ({
      metadata: {
        ebayCondition: raw.condition,
        ebayItemId: raw.externalId,
      },
    }));

    this.providerMappers.set('AMAZON', (raw) => ({
      metadata: {
        asin: raw.externalId,
        amazonCondition: raw.condition,
      },
    }));

    this.providerMappers.set('ALIEXPRESS', (raw) => ({
      metadata: {
        aliProductId: raw.externalId,
      },
    }));

    this.providerMappers.set('MERCADO_LIBRE', (raw) => ({
      metadata: {
        mlItemId: raw.externalId,
      },
    }));

    this.providerMappers.set('WOOCOMMERCE', (raw) => ({
      metadata: {
        wooProductId: raw.externalId,
      },
    }));

    this.providerMappers.set('SHOPIFY', (raw) => ({
      metadata: {
        shopifyProductId: raw.externalId,
      },
    }));
  }
}