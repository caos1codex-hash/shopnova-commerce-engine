import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';

export class CreateSystemLogDto {
  @ApiProperty({ enum: LogType, example: 'ERROR' })
  @IsEnum(LogType)
  level: LogType;

  @ApiProperty({ example: 'Connection to database failed' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ example: 'database' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: any;
}
