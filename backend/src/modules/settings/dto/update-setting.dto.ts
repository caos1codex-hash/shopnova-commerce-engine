import { IsString, IsOptional, IsEnum, IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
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

export class SettingItemDto {
  @ApiProperty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsString()
  value: string;
}

export class BulkUpdateSettingDto {
  @ApiProperty({ type: [SettingItemDto], example: [{ key: 'store_name', value: 'My Store' }] })
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => SettingItemDto)
  settings: SettingItemDto[];
}