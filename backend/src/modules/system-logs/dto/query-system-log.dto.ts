import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QuerySystemLogDto extends PaginationDto {
  @ApiPropertyOptional({ enum: LogType, example: 'ERROR' })
  @IsOptional()
  @IsEnum(LogType)
  level?: LogType;

  @ApiPropertyOptional({ example: 'auth' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({ example: '2025-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  declare search?: string;
}
