import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CancelOrderDto {
  @IsString()
  orderId: string;

  @IsNumber()
  shopIndex: number;

  @IsString()
  @IsOptional()
  remark?: string;
}