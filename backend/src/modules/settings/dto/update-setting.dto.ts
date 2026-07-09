import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SettingType } from '@prisma/client';

export class UpdateSettingDto {
  @ApiProperty()
  @IsString()
  value: string;

  @ApiPropertyOptional({ enum: SettingType })
  @IsOptional()
  @IsEnum(SettingType)
  type?: SettingType;
}

export class BulkUpdateSettingDto {
  @ApiProperty({ type: [Object], example: [{ key: 'store_name', value: 'My Store' }] })
  settings: { key: string; value: string }[];
}
