import { IsEnum, IsOptional, IsInt, Min, Max, ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';

@ValidatorConstraint({ name: 'atLeastOneFilter', async: false })
export class AtLeastOneFilterConstraint implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    const object = args.object as ClearLogsDto;
    return object.level !== undefined || object.olderThanDays !== undefined;
  }

  defaultMessage(args: ValidationArguments) {
    return 'At least one filter (level or olderThanDays) must be provided';
  }
}

export class ClearLogsDto {
  @ApiPropertyOptional({ enum: LogType, description: 'Only clear logs of this level' })
  @IsOptional()
  @IsEnum(LogType)
  level?: LogType;

  @ApiProperty({ example: 30, description: 'Clear logs older than N days' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  olderThanDays?: number;
}