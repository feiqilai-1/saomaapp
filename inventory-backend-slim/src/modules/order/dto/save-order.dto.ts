import { IsString, IsNumber, IsArray, IsOptional, IsObject, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class SaveOrderProductDto {
  @IsString()
  productId: string;

  @IsString()
  productName: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsString()
  @IsOptional()
  matchedSku?: string;

  @IsString()
  @IsOptional()
  matchedName?: string;

  @IsNumber()
  deductionStatus: number; // 1-成功, 0-失败

  @IsString()
  @IsOptional()
  errorMessage?: string;
}

export class SaveOrderDto {
  @IsString()
  orderId: string;

  @IsNumber()
  shopIndex: number;

  @IsString()
  @IsOptional()
  shopName?: string;

  @IsNumber()
  daySeq: number;

  @IsNumber()
  orderTime: number;

  @IsNumber()
  customerPay: number;

  @IsNumber()
  platformCommission: number;

  @IsNumber()
  actualAmount: number;

  @IsNumber()
  orderStatus: number;

  @IsObject()
  @IsOptional()
  orderData?: any;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveOrderProductDto)
  products: SaveOrderProductDto[];
}