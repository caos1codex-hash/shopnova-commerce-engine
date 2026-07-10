import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsNumber,
  IsObject,
  IsArray,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ImportJobConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultCategoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultCurrency?: string;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(500)
  marginPercent?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  autoApprove?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  downloadImages?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  generateThumbnails?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  detectDuplicates?: boolean;

  @ApiPropertyOptional({ enum: ['skip', 'update', 'error'], default: 'skip' })
  @IsOptional()
  @IsString()
  duplicateStrategy?: 'skip' | 'update' | 'error';

  @ApiPropertyOptional({ default: 3 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  maxRetries?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(500)
  batchSize?: number;
}

export class CreateImportJobDto {
  @ApiProperty({ description: 'Job name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Provider identifier (e.g. EBAY, AMAZON)' })
  @IsString()
  provider: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  integrationId?: string;

  @ApiPropertyOptional({ type: ImportJobConfigDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ImportJobConfigDto)
  config?: ImportJobConfigDto;

  @ApiPropertyOptional({ enum: ['FULL', 'INCREMENTAL'], default: 'INCREMENTAL' })
  @IsOptional()
  @IsEnum({ FULL: 'FULL', INCREMENTAL: 'INCREMENTAL' } as any)
  syncType?: 'FULL' | 'INCREMENTAL';

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;

  @ApiPropertyOptional({ description: 'Specific external product IDs to import' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  productIds?: string[];
}

export class DryRunDto {
  @ApiProperty({ description: 'Integration ID to simulate from' })
  @IsString()
  integrationId: string;

  @ApiPropertyOptional({ type: ImportJobConfigDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ImportJobConfigDto)
  config?: ImportJobConfigDto;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(500)
  limit?: number;
}

export class CreateCategoryMappingDto {
  @ApiProperty()
  @IsString()
  provider: string;

  @ApiProperty()
  @IsString()
  externalId: string;

  @ApiProperty()
  @IsString()
  externalName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ default: 'manual' })
  @IsOptional()
  @IsString()
  mappingType?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  priority?: number;
}

export class UpdateCategoryMappingDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  externalName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mappingType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  priority?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ImportJobStatus, ImportItemStatus, ImportAction } from '@prisma/client';

export class QueryImportJobDto extends PaginationDto {
  @ApiPropertyOptional({ enum: ImportJobStatus })
  @IsOptional()
  @IsEnum(ImportJobStatus)
  status?: ImportJobStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  provider?: string;
}

export class QueryImportItemDto extends PaginationDto {
  @ApiPropertyOptional({ enum: ImportItemStatus })
  @IsOptional()
  @IsEnum(ImportItemStatus)
  status?: ImportItemStatus;

  @ApiPropertyOptional({ enum: ImportAction })
  @IsOptional()
  @IsEnum(ImportAction)
  action?: ImportAction;
}

export class RetryFailedDto {
  @ApiPropertyOptional({ default: 3 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  maxRetries?: number;
}