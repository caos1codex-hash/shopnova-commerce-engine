import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ImportJobStatus, ImportItemStatus, ImportAction, LogType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SystemLogsService } from '../system-logs/system-logs.service';
import {
  IRawProduct,
  IMappedProduct,
  IValidatedProduct,
  INormalizedProduct,
  IPipelineContext,
  IPipelineResult,
  IDryRunResult,
  ImportJobConfig,
} from './interfaces';
import {
  ProductMapperStep,
  ProductValidatorStep,
  NormalizerStep,
  CategoryMapperStep,
  CurrencyMapperStep,
  PricingEngineStep,
  ImageProcessorStep,
  DuplicateDetectorStep,
  StockProcessorStep,
  SeoGeneratorStep,
  DatabaseWriterStep,
} from './steps';
import {
  CreateImportJobDto,
  DryRunDto,
  QueryImportJobDto,
  QueryImportItemDto,
  CreateCategoryMappingDto,
  UpdateCategoryMappingDto,
} from './dto';

@Injectable()
export class ProductImportService {
  private readonly logger = new Logger(ProductImportService.name);
  private readonly activeJobs: Map<string, boolean> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly systemLogs: SystemLogsService,
    private readonly mapperStep: ProductMapperStep,
    private readonly validatorStep: ProductValidatorStep,
    private readonly normalizerStep: NormalizerStep,
    private readonly categoryMapperStep: CategoryMapperStep,
    private readonly currencyMapperStep: CurrencyMapperStep,
    private readonly pricingStep: PricingEngineStep,
    private readonly imageProcessorStep: ImageProcessorStep,
    private readonly duplicateDetectorStep: DuplicateDetectorStep,
    private readonly stockProcessorStep: StockProcessorStep,
    private readonly seoGeneratorStep: SeoGeneratorStep,
    private readonly databaseWriterStep: DatabaseWriterStep,
  ) {}

  // ============================================================
  // JOB MANAGEMENT
  // ============================================================

  async createJob(userId: string, dto: CreateImportJobDto) {
    const jobConfig: ImportJobConfig = {
      defaultCategoryId: dto.config?.defaultCategoryId,
      defaultCurrency: dto.config?.defaultCurrency || 'USD',
      marginPercent: dto.config?.marginPercent ?? 20,
      autoApprove: dto.config?.autoApprove ?? false,
      downloadImages: dto.config?.downloadImages ?? false,
      generateThumbnails: dto.config?.generateThumbnails ?? true,
      detectDuplicates: dto.config?.detectDuplicates ?? true,
      duplicateStrategy: dto.config?.duplicateStrategy || 'skip',
      maxRetries: dto.config?.maxRetries ?? 3,
      batchSize: dto.config?.batchSize ?? 50,
      syncType: dto.syncType?.toLowerCase() as any || 'incremental',
    };

    const job = await this.prisma.importJob.create({
      data: {
        name: dto.name,
        provider: dto.provider.toUpperCase(),
        integrationId: dto.integrationId,
        syncType: dto.syncType?.toUpperCase() as any || 'INCREMENTAL',
        dryRun: dto.dryRun ?? false,
        config: jobConfig as any,
        userId,
      },
    });

    this.systemLogs.log(LogType.INFO, `Import job created: ${job.name} (${job.id})`, 'import', {
      jobId: job.id,
      provider: job.provider,
    }, userId);

    return job;
  }

  async startJob(jobId: string) {
    const job = await this.prisma.importJob.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);
    if (job.status === 'PROCESSING') throw new BadRequestException('Job is already processing');
    if (job.status === 'CANCELLED') throw new BadRequestException('Job is cancelled');
    if (job.status === 'COMPLETED') throw new BadRequestException('Job already completed');

    // Mark as processing
    await this.prisma.importJob.update({
      where: { id: jobId },
      data: { status: 'PROCESSING', startedAt: new Date() },
    });

    this.activeJobs.set(jobId, true);

    // Run pipeline async (fire-and-forget with error tracking)
    this.executePipeline(job).catch(async (error) => {
      this.logger.error(`Pipeline execution failed for job ${jobId}: ${error.message}`, error.stack);
      await this.prisma.importJob.update({
        where: { id: jobId },
        data: {
          status: 'FAILED',
          completedAt: new Date(),
          errors: [{ message: error.message, stack: error.stack }],
        },
      });
      this.activeJobs.delete(jobId);
    });

    return { message: 'Job started', jobId };
  }

  async cancelJob(jobId: string) {
    const job = await this.prisma.importJob.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);

    this.activeJobs.set(jobId, false);

    const updated = await this.prisma.importJob.update({
      where: { id: jobId },
      data: { status: 'CANCELLED', completedAt: new Date() },
    });

    // Cancel pending items
    await this.prisma.importJobItem.updateMany({
      where: { jobId, status: 'PENDING' },
      data: { status: 'SKIPPED' },
    });

    this.systemLogs.log(LogType.WARNING, `Import job cancelled: ${job.name} (${jobId})`, 'import', { jobId }, job.userId);

    return updated;
  }

  async getJob(jobId: string) {
    const job = await this.prisma.importJob.findUnique({
      where: { id: jobId },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        _count: { select: { items: true, logs: true } },
      },
    });
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);
    return job;
  }

  async getJobs(query: QueryImportJobDto) {
    const { page, limit, skip, sortBy, sortOrder, search, status, provider } = query;

    const where: any = {};
    if (status) where.status = status;
    if (provider) where.provider = provider.toUpperCase();
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { provider: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.importJob.findMany({
        where,
        skip,
        take: limit,
        orderBy: sortBy ? { [sortBy]: sortOrder } : { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.importJob.count({ where }),
    ]);

    return {
      items,
      meta: { total, page, limit: limit!, totalPages: Math.ceil(total / limit!) },
    };
  }

  async getJobItems(jobId: string, query: QueryImportItemDto) {
    const job = await this.prisma.importJob.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);

    const { page, limit, skip, sortBy, sortOrder, status, action } = query;

    const where: any = { jobId };
    if (status) where.status = status;
    if (action) where.action = action;

    const [items, total] = await Promise.all([
      this.prisma.importJobItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: sortBy ? { [sortBy]: sortOrder } : { createdAt: 'asc' },
      }),
      this.prisma.importJobItem.count({ where }),
    ]);

    return {
      items,
      meta: { total, page, limit: limit!, totalPages: Math.ceil(total / limit!) },
    };
  }

  async retryFailedItems(jobId: string) {
    const job = await this.prisma.importJob.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);

    const failedItems = await this.prisma.importJobItem.updateMany({
      where: { jobId, status: 'FAILED' },
      data: { status: 'RETRY', retryCount: { increment: 1 } },
    });

    this.systemLogs.log(LogType.INFO, `Retrying ${failedItems.count} failed items for job ${jobId}`, 'import', { jobId }, job.userId);

    return { retried: failedItems.count, jobId };
  }

  async deleteJob(jobId: string) {
    const job = await this.prisma.importJob.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException(`Import job ${jobId} not found`);

    await this.prisma.importLog.deleteMany({ where: { jobId } });
    await this.prisma.importJobItem.deleteMany({ where: { jobId } });
    await this.prisma.importJob.delete({ where: { id: jobId } });

    return { deleted: true };
  }

  // ============================================================
  // DRY RUN
  // ============================================================

  async dryRun(userId: string, dto: DryRunDto): Promise<IDryRunResult> {
    const rawProducts = await this.fetchRawProducts(dto.integrationId, dto.limit);
    const config: ImportJobConfig = {
      defaultCategoryId: dto.config?.defaultCategoryId,
      defaultCurrency: dto.config?.defaultCurrency || 'USD',
      marginPercent: dto.config?.marginPercent ?? 20,
      detectDuplicates: dto.config?.detectDuplicates ?? true,
      duplicateStrategy: dto.config?.duplicateStrategy || 'skip',
    };

    const result: IDryRunResult = {
      total: rawProducts.length,
      wouldCreate: 0,
      wouldUpdate: 0,
      wouldSkip: 0,
      wouldFail: 0,
      products: [],
    };

    for (const raw of rawProducts) {
      try {
        const mapped = this.mapperStep.map(raw);
        const validated = this.validatorStep.validate(mapped);

        if (!validated.isValid) {
          result.wouldFail++;
          result.products.push({
            externalId: raw.externalId,
            name: raw.title,
            action: ImportAction.ERROR,
            errors: validated.validationErrors.map((e: { field: string; message: string }) => `${e.field}: ${e.message}`),
          });
          continue;
        }

        const duplicateAction = await this.duplicateDetectorStep.detect(validated);

        if (duplicateAction === ImportAction.UPDATE) {
          result.wouldUpdate++;
          result.products.push({
            externalId: raw.externalId,
            name: mapped.name,
            action: ImportAction.UPDATE,
            reason: 'Existing product found by provider ID',
          });
        } else if (duplicateAction === ImportAction.SKIP) {
          result.wouldSkip++;
          result.products.push({
            externalId: raw.externalId,
            name: mapped.name,
            action: ImportAction.SKIP,
            reason: 'Duplicate detected (SKU/EAN/UPC)',
          });
        } else {
          result.wouldCreate++;
          result.products.push({
            externalId: raw.externalId,
            name: mapped.name,
            action: ImportAction.CREATE,
          });
        }
      } catch (error) {
        result.wouldFail++;
        result.products.push({
          externalId: raw.externalId,
          name: raw.title,
          action: ImportAction.ERROR,
          errors: [error.message],
        });
      }
    }

    this.systemLogs.log(LogType.INFO, `Dry run completed: ${result.total} products analyzed`, 'import', { result: { ...result, products: undefined } }, userId);

    return result;
  }

  // ============================================================
  // STATISTICS
  // ============================================================

  async getImportStats() {
    const [total, byStatus, recentJobs, todayJobs] = await Promise.all([
      this.prisma.importJob.count(),
      this.prisma.importJob.groupBy({ by: ['status'], _count: true }),
      this.prisma.importJob.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, status: true, provider: true, totalItems: true, successCount: true, failedCount: true, createdAt: true },
      }),
      this.prisma.importJob.count({
        where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
    ]);

    const statusMap: Record<string, number> = {};
    for (const s of byStatus) {
      statusMap[s.status] = s._count;
    }

    return {
      totalJobs: total,
      todayJobs,
      byStatus: statusMap,
      recentJobs,
    };
  }

  // ============================================================
  // CATEGORY MAPPINGS
  // ============================================================

  async getCategoryMappings(provider?: string) {
    const where: any = {};
    if (provider) where.provider = provider.toUpperCase();

    return this.prisma.categoryMapping.findMany({
      where,
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ provider: 'asc' }, { priority: 'desc' }],
    });
  }

  async createCategoryMapping(dto: CreateCategoryMappingDto) {
    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({ where: { id: dto.categoryId } });
      if (!category) throw new NotFoundException(`Category ${dto.categoryId} not found`);
    }

    return this.prisma.categoryMapping.create({
      data: {
        provider: dto.provider.toUpperCase(),
        externalId: dto.externalId,
        externalName: dto.externalName,
        categoryId: dto.categoryId,
        mappingType: dto.mappingType || 'manual',
        priority: dto.priority ?? 0,
      },
    });
  }

  async updateCategoryMapping(id: string, dto: UpdateCategoryMappingDto) {
    const mapping = await this.prisma.categoryMapping.findUnique({ where: { id } });
    if (!mapping) throw new NotFoundException(`Category mapping ${id} not found`);

    return this.prisma.categoryMapping.update({
      where: { id },
      data: {
        ...(dto.externalName !== undefined && { externalName: dto.externalName }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.mappingType !== undefined && { mappingType: dto.mappingType }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.metadata !== undefined && { metadata: dto.metadata as any }),
      },
    });
  }

  async deleteCategoryMapping(id: string) {
    const mapping = await this.prisma.categoryMapping.findUnique({ where: { id } });
    if (!mapping) throw new NotFoundException(`Category mapping ${id} not found`);

    await this.prisma.categoryMapping.delete({ where: { id } });
    return { deleted: true };
  }

  // ============================================================
  // QUEUE STATUS
  // ============================================================

  async getQueueStatus() {
    const [pending, processing, retry] = await Promise.all([
      this.prisma.importJob.count({ where: { status: 'PENDING' } }),
      this.prisma.importJob.count({ where: { status: 'PROCESSING' } }),
      this.prisma.importJobItem.count({ where: { status: 'RETRY' } }),
    ]);

    const pendingItems = await this.prisma.importJobItem.groupBy({
      by: ['status'],
      where: { status: { in: ['PENDING', 'RETRY', 'PROCESSING'] } },
      _count: true,
    });

    const itemStatusMap: Record<string, number> = {};
    for (const s of pendingItems) {
      itemStatusMap[s.status] = s._count;
    }

    return {
      jobs: { pending, processing, active: this.activeJobs.size },
      items: itemStatusMap,
      retryItems: retry,
    };
  }

  // ============================================================
  // PIPELINE EXECUTION
  // ============================================================

  private async executePipeline(job: any): Promise<IPipelineResult> {
    const config: ImportJobConfig = (job.config as ImportJobConfig) || {};
    const context: IPipelineContext = {
      jobId: job.id,
      provider: job.provider,
      integrationId: job.integrationId || undefined,
      userId: job.userId,
      dryRun: job.dryRun,
      config: {
        defaultCategoryId: config.defaultCategoryId,
        defaultCurrency: config.defaultCurrency || 'USD',
        marginPercent: config.marginPercent ?? 20,
        autoApprove: config.autoApprove ?? false,
        downloadImages: config.downloadImages ?? false,
        generateThumbnails: config.generateThumbnails ?? true,
        detectDuplicates: config.detectDuplicates ?? true,
        duplicateStrategy: config.duplicateStrategy || 'skip',
        maxRetries: config.maxRetries ?? 3,
        batchSize: config.batchSize ?? 50,
        syncType: config.syncType || 'incremental',
      },
      startTime: Date.now(),
    };

    const result: IPipelineResult = {
      successCount: 0,
      failedCount: 0,
      skippedCount: 0,
      updateCount: 0,
      totalProcessingTimeMs: 0,
      errors: [],
    };

    // Fetch raw products
    const rawProducts = await this.fetchRawProducts(job.integrationId);

    // Create job items
    await this.prisma.importJob.update({
      where: { id: job.id },
      data: { totalItems: rawProducts.length },
    });

    const jobItems = await this.prisma.importJobItem.createMany({
      data: rawProducts.map(raw => ({
        jobId: job.id,
        externalId: raw.externalId,
        productName: raw.title?.substring(0, 255),
        productSku: raw.sku?.substring(0, 100),
        rawData: raw as any,
        status: 'PENDING',
        maxRetries: context.config.maxRetries ?? 3,
      })),
    });

    // Process each item through the pipeline
    for (let i = 0; i < rawProducts.length; i++) {
      if (!this.activeJobs.get(job.id)) {
        this.logger.log(`Job ${job.id} cancelled, stopping pipeline`);
        break;
      }

      const raw = rawProducts[i];
      const itemStart = Date.now();

      try {
        await this.processItem(raw, i, context, job);
        result.successCount++;
      } catch (error) {
        result.failedCount++;
        result.errors.push({
          itemId: `item-${i}`,
          externalId: raw.externalId,
          error: error.message,
        });
        this.logger.error(`Failed to process item ${i} [${raw.externalId}]: ${error.message}`);
      }

      const itemTime = Date.now() - itemStart;
      result.totalProcessingTimeMs += itemTime;

      // Update progress
      const processed = i + 1;
      await this.prisma.importJob.update({
        where: { id: job.id },
        data: {
          processedItems: processed,
          successCount: result.successCount,
          failedCount: result.failedCount,
          estimatedEndAt: this.estimateEndTime(context.startTime, processed, rawProducts.length, result.totalProcessingTimeMs),
        },
      });
    }

    // Finalize job
    const finalStatus = result.failedCount === 0
      ? 'COMPLETED'
      : result.successCount > 0
        ? 'PARTIAL'
        : 'FAILED';

    await this.prisma.importJob.update({
      where: { id: job.id },
      data: {
        status: finalStatus,
        completedAt: new Date(),
        stats: {
          totalProcessingTimeMs: result.totalProcessingTimeMs,
          avgTimePerProduct: rawProducts.length > 0 ? Math.round(result.totalProcessingTimeMs / rawProducts.length) : 0,
        },
      },
    });

    this.activeJobs.delete(job.id);

    this.systemLogs.log(
      result.failedCount === 0 ? LogType.INFO : LogType.WARNING,
      `Import job ${finalStatus}: ${result.successCount} success, ${result.failedCount} failed, ${result.skippedCount} skipped`,
      'import',
      { jobId: job.id, ...result },
      job.userId,
    );

    return result;
  }

  private async processItem(raw: IRawProduct, index: number, context: IPipelineContext, job: any): Promise<void> {
    const itemRecord = await this.prisma.importJobItem.findFirst({
      where: { jobId: job.id, externalId: raw.externalId },
    });

    if (!itemRecord) return;

    await this.prisma.importJobItem.update({
      where: { id: itemRecord.id },
      data: { status: 'PROCESSING', startedAt: new Date(), step: 'mapper' },
    });

    // Step 1: Mapper
    const mapped = await this.mapperStep.process(raw, context);
    await this.updateItemStep(itemRecord.id, 'validator');

    // Step 2: Validator
    const validated = await this.validatorStep.process(mapped, context);
    await this.prisma.importJobItem.update({
      where: { id: itemRecord.id },
      data: { validationResult: { errors: validated.validationErrors, warnings: validated.validationWarnings, isValid: validated.isValid } as any },
    });

    if (!validated.isValid) {
      await this.prisma.importJobItem.update({
        where: { id: itemRecord.id },
        data: {
          status: 'FAILED',
          action: 'ERROR',
          completedAt: new Date(),
          step: 'validator',
          errors: validated.validationErrors,
          processingTimeMs: Date.now() - (itemRecord.startedAt?.getTime() || Date.now()),
        },
      });
      throw new Error(`Validation failed: ${validated.validationErrors.map((e: { message: string }) => e.message).join('; ')}`);
    }

    // Step 3: Normalizer
    await this.updateItemStep(itemRecord.id, 'normalizer');
    const normalized = await this.normalizerStep.process(validated, context);

    // Step 4: Currency Mapper
    await this.updateItemStep(itemRecord.id, 'currency_mapper');
    const currencyMapped = await this.currencyMapperStep.process(normalized, context);

    // Step 5: Category Mapper
    await this.updateItemStep(itemRecord.id, 'category_mapper');
    const categoryMapped = await this.categoryMapperStep.process(currencyMapped, context);

    // Step 6: Pricing Engine
    await this.updateItemStep(itemRecord.id, 'pricing');
    const priced = await this.pricingStep.process(categoryMapped, context);

    // Step 7: Image Processor
    await this.updateItemStep(itemRecord.id, 'image_processor');
    const imageProcessed = await this.imageProcessorStep.process(priced, context);

    // Step 8: Duplicate Detector
    await this.updateItemStep(itemRecord.id, 'duplicate_detector');
    const duplicateChecked = await this.duplicateDetectorStep.process(imageProcessed, context);

    const duplicateAction = duplicateChecked.metadata?.duplicateCheckResult as ImportAction | undefined;
    if (duplicateAction === ImportAction.SKIP) {
      await this.prisma.importJobItem.update({
        where: { id: itemRecord.id },
        data: {
          status: 'SKIPPED',
          action: 'SKIP',
          completedAt: new Date(),
          step: 'duplicate_detector',
          processingTimeMs: Date.now() - (itemRecord.startedAt?.getTime() || Date.now()),
        },
      });
      return;
    }

    // Step 9: Stock Processor
    await this.updateItemStep(itemRecord.id, 'stock_processor');
    const stockProcessed = await this.stockProcessorStep.process(duplicateChecked, context);

    // Step 10: SEO Generator
    await this.updateItemStep(itemRecord.id, 'seo_generator');
    const seoProcessed = await this.seoGeneratorStep.process(stockProcessed, context);

    // Step 11: Database Writer
    await this.updateItemStep(itemRecord.id, 'database_writer');
    const finalProduct = seoProcessed as any as INormalizedProduct;
    const writeResult = await this.databaseWriterStep.write(finalProduct, context);

    await this.prisma.importJobItem.update({
      where: { id: itemRecord.id },
      data: {
        status: 'COMPLETED',
        action: writeResult.action,
        productId: context.dryRun ? null : writeResult.productId,
        productName: finalProduct.name?.substring(0, 255),
        productSku: finalProduct.sku?.substring(0, 100),
        completedAt: new Date(),
        step: 'completed',
        processingTimeMs: Date.now() - (itemRecord.startedAt?.getTime() || Date.now()),
      },
    });
  }

  // ============================================================
  // HELPERS
  // ============================================================

  private async fetchRawProducts(integrationId?: string, limit?: number): Promise<IRawProduct[]> {
    if (!integrationId) return [];

    const externalProducts = await this.prisma.externalProduct.findMany({
      where: { integrationId },
      take: limit || 500,
      orderBy: { createdAt: 'desc' },
    });

    return externalProducts.map(ep => ({
      externalId: ep.externalId,
      provider: '',
      title: ep.name,
      description: ep.description || '',
      price: Number(ep.price),
      currency: ep.currency,
      productUrl: ep.productUrl || undefined,
      images: ep.imageUrl ? [{ url: ep.imageUrl, isPrimary: true }] : [],
      rawData: (ep.rawData as Record<string, unknown>) || {},
    }));
  }

  private async updateItemStep(itemId: string, step: string): Promise<void> {
    await this.prisma.importJobItem.update({
      where: { id: itemId },
      data: { step },
    });
  }

  private estimateEndTime(startTime: number, processed: number, total: number, elapsed: number): Date {
    if (processed === 0) return new Date();
    const avgPerItem = elapsed / processed;
    const remaining = (total - processed) * avgPerItem;
    return new Date(Date.now() + remaining);
  }
}