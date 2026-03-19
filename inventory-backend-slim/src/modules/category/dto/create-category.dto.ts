/**
 * 创建分类DTO
 * 用于验证创建分类时的请求数据
 */

import { IsString, MaxLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString({ message: '分类名称必须是字符串' })
  @MaxLength(50, { message: '分类名称不能超过50个字符' })
  name: string;
}
