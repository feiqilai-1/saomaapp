/**
 * 创建商品DTO
 * 用于验证创建商品时的请求数据
 */

import { IsString, IsNumber, IsOptional, Min, MaxLength, IsArray } from 'class-validator';

export class CreateInventoryDto {
  @IsString({ message: 'SKU必须是字符串' })
  @MaxLength(50, { message: 'SKU不能超过50个字符' })
  sku: string;

  @IsString({ message: '商品名称必须是字符串' })
  @MaxLength(200, { message: '商品名称不能超过200个字符' })
  name: string;

  @IsNumber({}, { message: '库存数量必须是数字' })
  @Min(0, { message: '库存数量不能小于0' })
  @IsOptional()
  quantity?: number;

  @IsNumber({}, { message: '安全库存必须是数字' })
  @Min(0, { message: '安全库存不能小于0' })
  @IsOptional()
  safeStock?: number;

  @IsNumber({}, { message: '成本价必须是数字' })
  @Min(0, { message: '成本价不能小于0' })
  @IsOptional()
  costPrice?: number;

  @IsNumber({}, { message: '分类ID必须是数字' })
  @IsOptional()
  categoryId?: number;

  @IsArray({ message: '店铺ID必须是数组' })
  @IsOptional()
  shopIds?: string[];

  @IsString({ message: '图片URL必须是字符串' })
  @IsOptional()
  @MaxLength(500, { message: '图片URL不能超过500个字符' })
  imageUrl?: string;

    /**
   * 货架码
   */
  @IsString({ message: '货架码必须是字符串' })
  @MaxLength(255, { message: '货架码不能超过50个字符' })
  @IsOptional()
  locatorCode?: string;
}
