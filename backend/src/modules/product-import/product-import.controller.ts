import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/interfaces';
import { ProductImportService } from './product-import.service';
import {
  CreateImportJobDto,
  DryRunDto,
  QueryImportJobDto,
  QueryImportItemDto,
  CreateCategoryMappingDto,
  UpdateCategoryMappingDto,
} from './dto';

@ApiTags('Product Import')
@ApiBearerAuth()
@Controller('product-import')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductImportController {
  constructor(private readonly importService: ProductImportService) {}

  // ============================================================
  // JOBS
  // ============================================================

  @Post()
  @RequirePermissions('import.create')
  @ApiOperation({ summary: 'Create a new import job' })
  async createJob(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateImportJobDto,
  ) {
    return this.importService.createJob(user.id, dto);
  }

  @Get()
  @RequirePermissions('import.view')
  @ApiOperation({ summary: 'List all import jobs' })
  async getJobs(@Query() query: QueryImportJobDto) {
    return this.importService.getJobs(query);
  }

  @Get('stats')
  @RequirePermissions('import.view')
  @ApiOperation({ summary: 'Get import statistics' })
  async getStats() {
    return this.importService.getImportStats();
  }

  @Get('queue')
  @RequirePermissions('import.view')
  @ApiOperation({ summary: 'Get current queue status' })
  async getQueueStatus() {
    return this.importService.getQueueStatus();
  }

  @Get('jobs/:jobId')
  @RequirePermissions('import.view')
  @ApiOperation({ summary: 'Get import job details' })
  async getJob(@Param('jobId') jobId: string) {
    return this.importService.getJob(jobId);
  }

  @Get('jobs/:jobId/items')
  @RequirePermissions('import.view')
  @ApiOperation({ summary: 'Get import job items' })
  async getJobItems(
    @Param('jobId') jobId: string,
    @Query() query: QueryImportItemDto,
  ) {
    return this.importService.getJobItems(jobId, query);
  }

  @Post('jobs/:jobId/cancel')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'Cancel an import job' })
  async cancelJob(@Param('jobId') jobId: string) {
    return this.importService.cancelJob(jobId);
  }

  @Post('jobs/:jobId/retry')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'Retry failed items in a job' })
  async retryFailed(@Param('jobId') jobId: string) {
    return this.importService.retryFailedItems(jobId);
  }

  @Delete('jobs/:jobId')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'Delete an import job' })
  async deleteJob(@Param('jobId') jobId: string) {
    return this.importService.deleteJob(jobId);
  }

  @Post('jobs/:jobId/start')
  @RequirePermissions('import.create')
  @ApiOperation({ summary: 'Start processing an import job' })
  async startJob(@Param('jobId') jobId: string) {
    return this.importService.startJob(jobId);
  }

  // ============================================================
  // DRY RUN
  // ============================================================

  @Post('dry-run')
  @RequirePermissions('import.create')
  @ApiOperation({ summary: 'Simulate import without writing to database' })
  async dryRun(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DryRunDto,
  ) {
    return this.importService.dryRun(user.id, dto);
  }

  // ============================================================
  // CATEGORY MAPPINGS
  // ============================================================

  @Get('mappings')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'List category mappings' })
  async getCategoryMappings(@Query('provider') provider?: string) {
    return this.importService.getCategoryMappings(provider);
  }

  @Post('mappings')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'Create a category mapping' })
  async createCategoryMapping(@Body() dto: CreateCategoryMappingDto) {
    return this.importService.createCategoryMapping(dto);
  }

  @Patch('mappings/:id')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'Update a category mapping' })
  async updateCategoryMapping(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryMappingDto,
  ) {
    return this.importService.updateCategoryMapping(id, dto);
  }

  @Delete('mappings/:id')
  @RequirePermissions('import.manage')
  @ApiOperation({ summary: 'Delete a category mapping' })
  async deleteCategoryMapping(@Param('id') id: string) {
    return this.importService.deleteCategoryMapping(id);
  }
}