import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePermissionDto {
  @ApiProperty({ example: 'products.publish' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Publish products to store' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'products' })
  @IsString()
  module: string;
}
