import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';
import { ImportAction } from '@prisma/client';

@Injectable()
export class DuplicateDetectorStep implements IPipelineStep<IValidatedProduct, IValidatedProduct> {
  private readonly logger = new Logger(DuplicateDetectorStep.name);
  readonly name: PipelineStepName = 'duplicate_detector';

  constructor(private readonly prisma: PrismaService) {}

  async detect(product: IValidatedProduct): Promise<ImportAction> {
    // 1. Check by provider ID via ExternalProduct
    if (product.externalId) {
      const existing = await this.findExistingByProviderId(product.externalId, product.provider);
      if (existing) {
        return ImportAction.UPDATE;
      }
    }

    // 2. Check by SKU
    if (product.sku) {
      const existing = await this.findExistingBySku(product.sku);
      if (existing) {
        this.logger.warn(`Duplicate SKU detected: ${product.sku} → existing product ${existing}`);
        return ImportAction.SKIP;
      }
    }

    // 3. Check by EAN
    if (product.ean) {
      const existing = await this.findExistingByEan(product.ean);
      if (existing) {
        this.logger.warn(`Duplicate EAN detected: ${product.ean} → existing product ${existing}`);
        return ImportAction.SKIP;
      }
    }

    // 4. Check by UPC
    if (product.upc) {
      const existing = await this.prisma.product.findFirst({
        where: { metadata: { path: ['upc'], equals: product.upc } },
        select: { id: true },
      });
      if (existing) {
        this.logger.warn(`Duplicate UPC detected: ${product.upc}`);
        return ImportAction.SKIP;
      }
    }

    // 5. Check by ISBN
    if (product.isbn) {
      const existing = await this.prisma.product.findFirst({
        where: { metadata: { path: ['isbn'], equals: product.isbn } },
        select: { id: true },
      });
      if (existing) {
        this.logger.warn(`Duplicate ISBN detected: ${product.isbn}`);
        return ImportAction.SKIP;
      }
    }

    // 6. Check similar title
    const similar = await this.findSimilarByTitle(product.name, 0.9);
    if (similar.length > 0) {
      this.logger.warn(`Similar title found: "${product.name}" ≈ product ${similar[0].id} (${similar[0].similarity})`);
    }

    return ImportAction.CREATE;
  }

  async findExistingByProviderId(externalId: string, provider: string): Promise<string | null> {
    const external = await this.prisma.externalProduct.findFirst({
      where: { externalId },
      select: { id: true, integrationId: true },
    });

    if (!external) return null;

    // Check if this external product is already linked to a ShopNova product
    const integration = await this.prisma.integration.findUnique({
      where: { id: external.integrationId },
      select: { provider: true },
    });

    if (integration?.provider.toUpperCase() === provider.toUpperCase()) {
      // Look for a product with metadata linking to this external product
      const product = await this.prisma.product.findFirst({
        where: {
          metadata: {
            path: ['externalProductId'],
            equals: external.id,
          },
        },
        select: { id: true },
      });
      return product?.id || null;
    }

    return null;
  }

  async findExistingBySku(sku: string): Promise<string | null> {
    const product = await this.prisma.product.findUnique({
      where: { sku },
      select: { id: true },
    });
    return product?.id || null;
  }

  async findExistingByEan(ean: string): Promise<string | null> {
    const product = await this.prisma.product.findFirst({
      where: { metadata: { path: ['ean'], equals: ean } },
      select: { id: true },
    });
    return product?.id || null;
  }

  async findSimilarByTitle(
    title: string,
    threshold: number = 0.85,
  ): Promise<Array<{ id: string; similarity: number }>> {
    const normalizedTitle = title.toLowerCase().trim();

    const candidates = await this.prisma.product.findMany({
      where: {
        name: {
          contains: normalizedTitle.split(' ').slice(0, 3).join(' '),
          mode: 'insensitive',
        },
      },
      select: { id: true, name: true },
      take: 10,
    });

    return candidates
      .map(p => ({
        id: p.id,
        similarity: this.calculateSimilarity(normalizedTitle, p.name.toLowerCase()),
      }))
      .filter(r => r.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity);
  }

  private calculateSimilarity(a: string, b: string): number {
    if (a === b) return 1;
    if (!a.length || !b.length) return 0;

    const aWords = new Set(a.split(/\s+/));
    const bWords = new Set(b.split(/\s+/));
    let intersection = 0;
    for (const w of aWords) {
      if (bWords.has(w)) intersection++;
    }
    const union = aWords.size + bWords.size - intersection;
    return union === 0 ? 0 : intersection / union;
  }

  async process(input: IValidatedProduct, context: IPipelineContext): Promise<IValidatedProduct> {
    if (!context.config.detectDuplicates) {
      return { ...input, metadata: { ...input.metadata, duplicateCheck: 'disabled' } };
    }

    const action = await this.detect(input);

    return {
      ...input,
      metadata: {
        ...input.metadata,
        duplicateCheckResult: action,
      },
    };
  }
}