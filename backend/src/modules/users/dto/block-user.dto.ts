import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class BlockUserDto {
  @ApiPropertyOptional({ example: 'Violation of terms' })
  @IsOptional()
  @IsString()
  reason?: string;
}
