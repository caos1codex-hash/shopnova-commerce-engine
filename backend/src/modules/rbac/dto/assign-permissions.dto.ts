import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignPermissionsDto {
  @ApiProperty({ example: ['products.create', 'products.delete'], description: 'Permission names to assign' })
  @IsArray()
  @IsString({ each: true })
  permissionNames: string[];
}
