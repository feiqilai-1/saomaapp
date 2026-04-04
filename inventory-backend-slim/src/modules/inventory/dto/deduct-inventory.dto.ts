// src/modules/inventory/dto/deduct-inventory.dto.ts

import { IsNumber, IsArray, IsString, IsOptional, ValidateNested, Min, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 扣减商品DTO
 */
export class DeductProductDto {
  @IsString()
  id: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsString()
  @IsOptional()
  name?: string;  // 商品名称（可选，用于记录）
}

/**
 * 扣减订单DTO（增强版）
 */
export class DeductOrderDto {
  // ========== 基础订单信息 ==========
  @IsString()
  orderId: string;

  @IsNumber()
  status: number;  // 订单状态（8=已完成）

  // ========== 店铺信息 ==========
  @IsNumber()
  shopIndex: number;  // 店铺索引(0,1,2...)

  @IsString()
  @IsOptional()
  shopName?: string;  // 店铺名称

  // ========== 订单编号信息 ==========
  @IsNumber()
  @IsOptional()
  daySeq?: number;  // 当天订单编号

  // ========== 时间信息 ==========
  @IsNumber()
  @IsOptional()
  orderTime?: number;  // 订单发起时间戳（秒）

  // ========== 金额信息 ==========
  @IsNumber()
  @IsOptional()
  customerPay?: number;  // 顾客实际支付

  @IsNumber()
  @IsOptional()
  platformCommission?: number;  // 平台佣金

  @IsNumber()
  @IsOptional()
  actualAmount?: number;  // 实际到账金额

  // ========== 原始数据 ==========
  @IsObject()
  @IsOptional()
  rawData?: any;  // 原始订单JSON数据

  // ========== 商品列表 ==========
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DeductProductDto)
  products: DeductProductDto[];
}

/**
 * 批量扣减库存DTO
 */
export class DeductInventoryDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DeductOrderDto)
  orders: DeductOrderDto[];
}