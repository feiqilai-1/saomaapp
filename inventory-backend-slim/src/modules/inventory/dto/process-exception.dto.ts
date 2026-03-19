import { IsOptional, IsString, IsNumber, IsEnum } from 'class-validator';

export enum ProcessAction {
  MATCH = 'match',     // 匹配替代商品
  IGNORE = 'ignore',   // 忽略
}

export class ProcessExceptionDto {
  @IsEnum(ProcessAction)
  action: ProcessAction;

  @IsNumber()
  @IsOptional()
  matchedInventoryId?: number;  // 匹配的商品ID

  @IsString()
  @IsOptional()
  remark?: string;
}