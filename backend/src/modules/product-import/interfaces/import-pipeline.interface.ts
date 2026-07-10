import { ImportAction } from '@prisma/client';

// ============================================================
// PRODUCT IMPORT ENGINE — Core Interfaces
// Sprint 2.2 — Enterprise Edition
// ============================================================

export interface IRawProduct {
  externalId: string;
  provider: string;
  title: string;
  description?: string;
  shortDescription?: string;
  sku?: string;
  price: number;
  salePrice?: number;
  costPrice?: number;
  currency: string;
  stockQuantity?: number;
  weight?: number;
  dimensions?: Record<string, unknown>;
  categoryExternalId?: string;
  categoryExternalName?: string;
  images?: Array<{
    url: string;
    alt?: string;
    isPrimary?: boolean;
  }>;
  ean?: string;
  upc?: string;
  isbn?: string;
  brand?: string;
  condition?: string;
  attributes?: Record<string, unknown>;
  productUrl?: string;
  rawData?: Record<string, unknown>;
}

export interface IMappedProduct {
  externalId: string;
  provider: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  sku?: string;
  basePrice: number;
  salePrice?: number;
  costPrice?: number;
  currency: string;
  stockQuantity: number;
  weight?: number;
  dimensions?: Record<string, unknown>;
  categoryId?: string;
  categoryExternalId?: string;
  images: Array<{
    url: string;
    alt?: string;
    isPrimary?: boolean;
  }>;
  ean?: string;
  upc?: string;
  isbn?: string;
  brand?: string;
  condition?: string;
  attributes?: Record<string, unknown>;
  productUrl?: string;
  metadata: Record<string, unknown>;
  rawData?: Record<string, unknown>;
}

export interface IValidatedProduct extends IMappedProduct {
  validationErrors: Array<{ field: string; message: string; code: string }>;
  validationWarnings: Array<{ field: string; message: string; code: string }>;
  isValid: boolean;
}

export interface INormalizedProduct extends IValidatedProduct {
  categoryId: string;
  currency: string;
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  stockQuantity: number;
}

export interface ImportJobConfig {
  defaultCategoryId?: string;
  defaultCurrency?: string;
  marginPercent?: number;
  autoApprove?: boolean;
  downloadImages?: boolean;
  generateThumbnails?: boolean;
  detectDuplicates?: boolean;
  duplicateStrategy?: 'skip' | 'update' | 'error';
  maxRetries?: number;
  batchSize?: number;
  syncType?: 'full' | 'incremental';
}

export interface IPipelineContext {
  jobId: string;
  provider: string;
  integrationId?: string;
  userId: string;
  dryRun: boolean;
  config: ImportJobConfig;
  startTime: number;
}

export type PipelineStepName =
  | 'mapper'
  | 'validator'
  | 'normalizer'
  | 'category_mapper'
  | 'currency_mapper'
  | 'pricing'
  | 'image_processor'
  | 'duplicate_detector'
  | 'stock_processor'
  | 'seo_generator'
  | 'database_writer';

export interface IPipelineStep<TInput, TOutput> {
  readonly name: PipelineStepName;
  process(input: TInput, context: IPipelineContext): Promise<TOutput>;
}

export interface IProductMapper {
  map(rawProduct: IRawProduct): IMappedProduct;
  supportsProvider(provider: string): boolean;
}

export interface IProductValidator {
  validate(product: IMappedProduct): IValidatedProduct;
}

export interface ICategoryMapper {
  map(
    product: IValidatedProduct,
    context: IPipelineContext,
  ): Promise<IValidatedProduct & { categoryId: string }>;
}

export interface ICurrencyMapper {
  map(
    product: IValidatedProduct,
    context: IPipelineContext,
  ): IValidatedProduct & { currency: string };
}

export interface IPricingEngine {
  apply(product: IValidatedProduct, context: IPipelineContext): IValidatedProduct;
}

export interface IImageProcessor {
  process(product: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct>;
}

export interface IDuplicateDetector {
  detect(product: IValidatedProduct): Promise<ImportAction>;
  findExistingByProviderId(
    externalId: string,
    provider: string,
  ): Promise<string | null>;
  findExistingBySku(sku: string): Promise<string | null>;
  findExistingByEan(ean: string): Promise<string | null>;
  findSimilarByTitle(
    title: string,
    threshold?: number,
  ): Promise<Array<{ id: string; similarity: number }>>;
}

export interface IStockProcessor {
  process(product: IValidatedProduct): IValidatedProduct;
}

export interface ISeoGenerator {
  generate(
    product: IValidatedProduct,
  ): IValidatedProduct & { slug: string; description: string; metadata: Record<string, unknown> };
}

export interface IDatabaseWriter {
  write(
    product: INormalizedProduct,
    context: IPipelineContext,
  ): Promise<{ productId: string; action: ImportAction }>;
}

export interface IDryRunResult {
  total: number;
  wouldCreate: number;
  wouldUpdate: number;
  wouldSkip: number;
  wouldFail: number;
  products: Array<{
    externalId: string;
    name: string;
    action: ImportAction;
    reason?: string;
    errors?: string[];
  }>;
}

export interface IPipelineResult {
  successCount: number;
  failedCount: number;
  skippedCount: number;
  updateCount: number;
  totalProcessingTimeMs: number;
  errors: Array<{ itemId: string; externalId?: string; error: string }>;
}