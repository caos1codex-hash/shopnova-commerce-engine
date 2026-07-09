import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAuditLogDto {
  @ApiProperty({ example: 'UPDATE_SETTING' })
  @IsString()
  action: string;

  @ApiProperty({ example: 'Setting' })
  @IsString()
  entity: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  oldValue?: any;

  @ApiPropertyOptional()
  @IsOptional()
  newValue?: any;

  @ApiPropertyOptional()
  @IsOptional()
  details?: any;
}
