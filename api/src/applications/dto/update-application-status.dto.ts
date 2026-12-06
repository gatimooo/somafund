import { ApplicationStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateApplicationStatusDto {
  @IsEnum(ApplicationStatus)
  status!: ApplicationStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  amountAwarded?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
