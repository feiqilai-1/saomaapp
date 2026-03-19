/**
 * 批量扣减库存DTO
 * 用于接收来自美团/饿了么等平台的订单数据，自动扣减库存
 */

import { IsNumber, IsArray, ValidateNested, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class DeductProductDto {
  @IsString({ message: '商品ID必须是字符串' })
  id: string;

  @IsNumber({}, { message: '商品数量必须是数字' })
  @Min(1, { message: '商品数量不能小于1' })
  quantity: number;
}

export class DeductOrderDto {
  @IsString({ message: '订单号必须是字符串' })
  orderId: string;

  @IsNumber({}, { message: '订单状态必须是数字' })
  status: number;

  /**
   * 店铺索引
   * 0 = 第一个店铺
   * 1 = 第二个店铺
   * 2 = 第三个店铺
   */
  @IsNumber({}, { message: '店铺索引必须是数字' })
  shopIndex: number;

  @IsArray({ message: '商品列表必须是数组' })
  @ValidateNested({ each: true })
  @Type(() => DeductProductDto)
  products: DeductProductDto[];
}

export class DeductInventoryDto {

  @IsArray({ message: '订单列表必须是数组' })
  @ValidateNested({ each: true })
  @Type(() => DeductOrderDto)
  orders: DeductOrderDto[];
}
