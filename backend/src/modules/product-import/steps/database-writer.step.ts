import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ProductStatus, ImportAction } from '@prisma/client';
import {
  IValidatedProduct,
  INormalizedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class DatabaseWriterStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(DatabaseWriterStep.name);
  readonly name: PipelineStepName = 'database_writer';

  constructor(private readonly prisma: PrismaService) {}

  async write(
    product: INormalizedProduct,
    context: IPipelineContext,
  ): Promise<{ productId: string; action: ImportAction }> {
    if (context.dryRun) {
      this.logger.log(`[DRY RUN] Would create product: "${product.name}"`);
      return { productId: 'dry-run-id', action: ImportAction.CREATE };
    }

    const status: ProductStatus = context.config.autoApprove
      ? ProductStatus.ACTIVE
      : ProductStatus.DRAFT;

    const existingProductId = await this.findExistingProduct(product, context);

    if (existingProductId) {
      // Update existing product
      const updated = await this.prisma.product.update({
        where: { id: existingProductId },
        data: {
          name: product.name,
          slug: product.slug,
          description: product.description,
          shortDescription: product.shortDescription,
          basePrice: product.basePrice,
          salePrice: product.salePrice,
          costPrice: product.costPrice,
          currency: product.currency,
          stockQuantity: product.stockQuantity,
          weight: product.weight,
          categoryId: product.categoryId,
          metadata: {
            ...(typeof product.metadata === 'object' ? product.metadata : {}),
            externalId: product.externalId,
            provider: product.provider,
            lastImportedAt: new Date().toISOString(),
          },
        },
      });

      // Update images
      await this.syncImages(updated.id, product.images);

      this.logger.log(`Updated product: ${updated.id} → "${updated.name}"`);
      return { productId: updated.id, action: ImportAction.UPDATE };
    }

    // Create new product
    const created = await this.prisma.product.create({
      data: {
        name: product.name,
        slug: await this.ensureUniqueSlug(product.slug),
        description: product.description,
        shortDescription: product.shortDescription,
        sku: product.sku || null,
        status,
        basePrice: product.basePrice,
        salePrice: product.salePrice,
        costPrice: product.costPrice,
        currency: product.currency,
        stockQuantity: product.stockQuantity,
        weight: product.weight,
        categoryId: product.categoryId,
        isFeatured: false,
        metadata: {
          ...(typeof product.metadata === 'object' ? product.metadata : {}),
          externalId: product.externalId,
          provider: product.provider,
          importedAt: new Date().toISOString(),
          importJobId: context.jobId,
        },
        images: {
          create: product.images.slice(0, 10).map((img, i) => ({
            url: img.url,
            alt: img.alt || product.name,
            sortOrder: i,
            isPrimary: img.isPrimary || i === 0,
          })),
        },
      },
    });

    this.logger.log(`Created product: ${created.id} → "${created.name}"`);
    return { productId: created.id, action: ImportAction.CREATE };
  }

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    // The actual writing is orchestrated by the service, not directly by this step
    // This step is called as part of the pipeline but the write happens in the service
    return input;
  }

  private async findExistingProduct(
    product: IValidatedProduct,
    context: IPipelineContext,
  ): Promise<string | null> {
    // Check by metadata.externalId
    if (product.externalId) {
      const existing = await this.prisma.product.findFirst({
        where: {
          metadata: {
            path: ['externalId'],
            equals: product.externalId,
          },
          categoryId: product.categoryId,
        },
        select: { id: true },
      });
      if (existing) return existing.id;
    }

    // Check by SKU
    if (product.sku) {
      const existing = await this.prisma.product.findUnique({
        where: { sku: product.sku },
        select: { id: true },
      });
      if (existing) return existing.id;
    }

    return null;
  }

  private async ensureUniqueSlug(slug: string): Promise<string> {
    let candidate = slug;
    let suffix = 1;

    while (true) {
      const exists = await this.prisma.product.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
      candidate = `${slug}-${suffix++}`;
    }
  }

  private async syncImages(
    productId: string,
    images: Array<{ url: string; alt?: string; isPrimary?: boolean }>,
  ): Promise<void> {
    // Delete existing images
    await this.prisma.productImage.deleteMany({
      where: { productId },
    });

    // Create new images
    if (images.length > 0) {
      await this.prisma.productImage.createMany({
        data: images.slice(0, 10).map((img, i) => ({
          url: img.url,
          alt: img.alt || '',
          sortOrder: i,
          isPrimary: img.isPrimary || i === 0,
          productId,
        })),
      });
    }
  }
}