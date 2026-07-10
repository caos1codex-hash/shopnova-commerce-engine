import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import {
  IValidatedProduct,
  IPipelineStep,
  IPipelineContext,
  PipelineStepName,
} from '../interfaces';

@Injectable()
export class CategoryMapperStep implements IPipelineStep<IValidatedProduct, IValidatedProduct & { categoryId: string }> {
  private readonly logger = new Logger(CategoryMapperStep.name);
  readonly name: PipelineStepName = 'category_mapper';

  constructor(private readonly prisma: PrismaService) {}

  async process(
    input: IValidatedProduct,
    context: IPipelineContext,
  ): Promise<IValidatedProduct & { categoryId: string }> {
    this.logger.log(`Mapping category for product [${input.externalId}]`);

    const externalName = (input.metadata?.categoryExternalName as string) || '';
    const externalId = input.categoryExternalId;

    // 1. Try explicit mapping from CategoryMapping table
    if (externalId) {
      const mapping = await this.prisma.categoryMapping.findFirst({
        where: {
          provider: context.provider,
          externalId: externalId,
          isActive: true,
        },
        orderBy: { priority: 'desc' },
      });

      if (mapping?.categoryId) {
        const category = await this.prisma.category.findUnique({
          where: { id: mapping.categoryId },
        });
        if (category && category.isActive) {
          this.logger.log(`Category mapped via rule: "${mapping.externalName}" → "${category.name}"`);
          return { ...input, categoryId: category.id };
        }
      }
    }

    // 2. Try to match by category name
    if (externalName) {
      const category = await this.prisma.category.findFirst({
        where: {
          name: { equals: externalName, mode: 'insensitive' as const },
          isActive: true,
        },
      });
      if (category) {
        this.logger.log(`Category auto-matched by name: "${externalName}" → "${category.name}"`);
        if (externalId) {
          await this.prisma.categoryMapping.upsert({
            where: { provider_externalId: { provider: context.provider, externalId } },
            update: { categoryId: category.id, mappingType: 'auto' },
            create: {
              provider: context.provider,
              externalId,
              externalName,
              categoryId: category.id,
              mappingType: 'auto',
            },
          }).catch(() => {});
        }
        return { ...input, categoryId: category.id };
      }
    }

    // 3. Fall back to default category from config
    const defaultCategoryId = context.config.defaultCategoryId;
    if (defaultCategoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: defaultCategoryId },
      });
      if (category && category.isActive) {
        this.logger.log(`Using default category: "${category.name}"`);
        return { ...input, categoryId: category.id };
      }
    }

    // 4. Fall back to first active category in DB
    const firstCategory = await this.prisma.category.findFirst({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: 'asc' },
    });
    if (firstCategory) {
      this.logger.warn(`No mapping found, using first available category: "${firstCategory.name}"`);
      return { ...input, categoryId: firstCategory.id };
    }

    // 5. No categories exist — throw
    throw new BadRequestException(
      `No category available for product [${input.externalId}]. Create at least one category or configure a default category.`,
    );
  }
}