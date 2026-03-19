/**
 * 更新分类DTO
 * 用于验证更新分类时的请求数据
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
