import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';

export class ClearLogsDto {
  @ApiPropertyOptional({ enum: LogType, description: 'Only clear logs of this level' })
  @IsOptional()
  @IsEnum(LogType)
  level?: LogType;

  @ApiProperty({ example: 30, description: 'Clear logs older than N days' })
  @IsOptional()
  olderThanDays?: number;
}
