import { IsString, IsOptional, IsArray, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'EDITOR', description: 'Unique role name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Content editor role' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isSystem?: boolean;

  @ApiPropertyOptional({ example: ['products.view', 'products.update'], description: 'Permission names to assign' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}
