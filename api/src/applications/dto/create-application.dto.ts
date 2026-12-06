import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateApplicationDto {
  @IsInt()
  @Min(1)
  fundId!: number;

  // ignored for device-loan and lab funds, which carry no money
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  amountRequested?: number;

  @IsString()
  @MinLength(20, { message: 'Please explain your need in at least 20 characters' })
  @MaxLength(1000)
  reason!: string;
}
