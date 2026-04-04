import { IsOptional, IsNumber, IsDateString, IsBoolean, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class OrderQueryDto {
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  shopIndex?: number;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isCancelled?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  limit?: number = 20;
}