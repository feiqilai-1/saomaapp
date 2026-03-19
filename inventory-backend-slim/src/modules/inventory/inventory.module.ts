/**
 * 库存模块
 * 组织商品库存相关的控制器、服务、实体
 */


import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { Inventory } from './entities/inventory.entity';
import { ProcessedOrder } from './entities/processed-order.entity';
import { OrderException } from './entities/order-exception.entity';
import { DeductionLog } from './entities/deduction-log.entity';
import { LogCleanupTask } from './tasks/log-cleanup.task';
import { CategoryModule } from '../category/category.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([
      Inventory,
      ProcessedOrder,
      OrderException,
      DeductionLog,
    ]),
    CategoryModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, LogCleanupTask],
  exports: [InventoryService],
})
export class InventoryModule {}
