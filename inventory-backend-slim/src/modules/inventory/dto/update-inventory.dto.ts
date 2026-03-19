/**
 * 更新商品DTO
 * 所有字段都是可选的，支持部分更新
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreateInventoryDto } from './create-inventory.dto';

export class UpdateInventoryDto extends PartialType(CreateInventoryDto) {}
