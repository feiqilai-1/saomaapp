/**
 * 库存服务
 * 处理商品库存相关的业务逻辑
 */

import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Like } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { DeductOrderDto } from './dto/deduct-inventory.dto';

// ==================== 新增导入 ====================
import { ProcessedOrder } from './entities/processed-order.entity';
import { OrderException, ExceptionStatus, ErrorType } from './entities/order-exception.entity';
import { DeductionLog } from './entities/deduction-log.entity';
import { ExceptionQueryDto } from './dto/exception-query.dto';
import { ProcessExceptionDto, ProcessAction } from './dto/process-exception.dto';
import { DeductionLogQueryDto } from './dto/deduction-log-query.dto';
// ==================== 新增导入结束 ====================

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    @InjectRepository(Inventory)
    private inventoryRepository: Repository<Inventory>,
    
    // ==================== 新增Repository ====================
    @InjectRepository(ProcessedOrder)
    private processedOrderRepository: Repository<ProcessedOrder>,
    
    @InjectRepository(OrderException)
    private exceptionRepository: Repository<OrderException>,
    
    @InjectRepository(DeductionLog)
    private deductionLogRepository: Repository<DeductionLog>,
    // ==================== 新增Repository结束 ====================
    
    private dataSource: DataSource,
  ) {}

  /**
   * 获取库存列表（支持模糊搜索和分类筛选）
   * @param name 商品名称模糊搜索
   * @param categoryId 分类ID筛选
   * @param skip 跳过记录数
   * @param limit 返回数量
   * @returns 商品列表
   */
  async findAll(
    name?: string,
    categoryId?: number,
    skip = 0,
    limit = 100,
  ): Promise<Inventory[]> {
    const where: any = {};
    
    if (name) {
      where.name = Like(`%${name}%`);
    }
    
    if (categoryId) {
      where.categoryId = categoryId;
    }

    return this.inventoryRepository.find({
      where,
      relations: ['category'],
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
  }

  /**
   * 获取低库存商品（库存 <= 安全库存）
   * @param categoryId 分类ID筛选（可选）
   * @returns 低库存商品列表
   */
  async getLowStockItems(categoryId?: number): Promise<Inventory[]> {
    const query = this.inventoryRepository
      .createQueryBuilder('inventory')
      .leftJoinAndSelect('inventory.category', 'category')
      .where('inventory.quantity <= inventory.safeStock');
    
    if (categoryId) {
      query.andWhere('inventory.categoryId = :categoryId', { categoryId });
    }

    return query.orderBy('inventory.quantity', 'ASC').getMany();
  }

  /**
   * 根据ID查询商品
   * @param id 商品ID
   * @returns 商品信息
   */
  async findById(id: number): Promise<Inventory> {
    const inventory = await this.inventoryRepository.findOne({
      where: { id },
      relations: ['category'],
    });
    
    if (!inventory) {
      throw new NotFoundException(`商品ID ${id} 不存在`);
    }
    
    return inventory;
  }

  /**
   * 根据SKU查询商品
   * @param sku 商品SKU
   * @returns 商品信息
   */
  async findBySku(sku: string): Promise<Inventory | null> {
    return this.inventoryRepository.findOne({ where: { sku } });
  }

  /**
   * 根据店铺ID查询商品（通过数组索引）
   * @param shopIndex 店铺索引（0,1,2...）
   * @param shopId 店铺商品ID
   * @returns 匹配的商品
   */
  async findByShopId(shopIndex: number, shopId: string): Promise<Inventory | null> {
    // 使用JSON_EXTRACT查询数组中指定索引的值
    const inventories = await this.inventoryRepository
      .createQueryBuilder('inventory')
      .where(`JSON_EXTRACT(inventory.shopIds, '$[${shopIndex}]') = :shopId`, { shopId })
      .getMany();

    if (inventories.length === 0) {
      return null;
    }

    if (inventories.length > 1) {
      this.logger.warn(`店铺索引 ${shopIndex} 的ID ${shopId} 匹配到多个商品，将使用第一个`);
    }

    return inventories[0];
  }

  /**
   * 创建商品
   * @param createDto 创建商品的数据
   * @returns 创建的商品
   */
  async create(createDto: CreateInventoryDto): Promise<Inventory> {
    const { sku } = createDto;

    // 检查SKU是否已存在
    const existing = await this.findBySku(sku);
    if (existing) {
      throw new BadRequestException('SKU已存在');
    }

    const inventory = this.inventoryRepository.create({
      ...createDto,
      costPrice: createDto.costPrice || 0,
    });

    return this.inventoryRepository.save(inventory);
  }

  /**
   * 更新商品
   * @param id 商品ID
   * @param updateDto 更新的数据
   * @returns 更新后的商品
   */
  async update(id: number, updateDto: UpdateInventoryDto): Promise<Inventory> {
    const inventory = await this.findById(id);

    // 如果修改SKU，检查新SKU是否已存在
    if (updateDto.sku && updateDto.sku !== inventory.sku) {
      const existing = await this.findBySku(updateDto.sku);
      if (existing) {
        throw new BadRequestException('SKU已存在');
      }
    }

    Object.assign(inventory, updateDto);
    return this.inventoryRepository.save(inventory);
  }

  /**
   * 删除商品
   * @param id 商品ID
   */
  async remove(id: number): Promise<void> {
    const inventory = await this.findById(id);
    await this.inventoryRepository.remove(inventory);
  }

  /**
   * 调整库存（原子操作）
   * @param id 商品ID
   * @param change 调整数量（正数入库，负数出库）
   * @param source 来源（订单号或manual）
   * @param remark 备注
   * @returns 调整前后的库存信息
   */
  async adjustStock(
    id: number,
    change: number,
    source = 'manual',
    remark = '',
  ): Promise<{ id: number; before: number; after: number; change: number }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 使用行锁查询，防止并发修改
      const inventory = await queryRunner.manager
        .createQueryBuilder(Inventory, 'inventory')
        .where('inventory.id = :id', { id })
        .setLock('pessimistic_write')
        .getOne();

      if (!inventory) {
        throw new NotFoundException('商品不存在');
      }

      const before = inventory.quantity;
      const after = before + change;

      if (after < 0) {
        throw new BadRequestException('库存不足');
      }

      // 更新库存
      inventory.quantity = after;
      await queryRunner.manager.save(inventory);

      await queryRunner.commitTransaction();
      
      this.logger.log(`库存调整: ID=${id}, 变动=${change}, 调整前=${before}, 调整后=${after}, 来源=${source}`);
      
      return { id, before, after, change };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ==================== 新增功能开始 ====================

  /**
   * 检查订单是否已处理（幂等性）
   * @param orderId 订单号
   * @param shopIndex 店铺索引
   * @returns 是否已处理
   */
  async isOrderProcessed(orderId: string, shopIndex: number): Promise<boolean> {
    const count = await this.processedOrderRepository.count({
      where: { orderId, shopIndex },
    });
    return count > 0;
  }

  /**
   * 标记订单为已处理
   * @param orderId 订单号
   * @param shopIndex 店铺索引
   */
  async markOrderProcessed(orderId: string, shopIndex: number): Promise<void> {
    const processed = this.processedOrderRepository.create({
      orderId,
      shopIndex,
    });
    await this.processedOrderRepository.save(processed);
  }

  /**
   * 记录异常订单
   * @param orderId 订单号
   * @param shopIndex 店铺索引
   * @param product 商品信息
   * @param errorType 错误类型
   * @param errorMessage 错误信息
   * @returns 异常记录
   */
  async recordException(
    orderId: string,
    shopIndex: number,
    product: any,
    errorType: ErrorType,
    errorMessage: string,
  ): Promise<OrderException> {
    const exception = this.exceptionRepository.create({
      orderId,
      shopIndex,
      productId: product.id,
      productName: product.name,
      quantity: product.quantity,
      errorType,
      errorMessage,
      status: ExceptionStatus.PENDING,
    });
    return this.exceptionRepository.save(exception);
  }

  /**
   * 记录扣减日志
   * @param data 日志数据
   * @returns 日志记录
   */
  async recordDeductionLog(
    data: Partial<DeductionLog>,
  ): Promise<DeductionLog> {
    const log = this.deductionLogRepository.create(data);
    return this.deductionLogRepository.save(log);
  }

  /**
   * 批量扣减库存（根据店铺ID）- 增强版
   * @param deductDto 扣减数据
   * @returns 处理结果统计
   */
  async deductStock(deductDto: DeductOrderDto[]): Promise<any> {
    console.log(typeof deductDto, Object.prototype.toString.call(deductDto), deductDto)
    const orders = deductDto;
    const results = [];
    const errors = [];

    this.logger.log(`开始扣减库存: 订单数=${orders.length}`);

    for (const order of orders) {
      // 只处理已完成订单 (status=8)
      if (order.status !== 8) {
        this.logger.log(`订单 ${order.orderId} 状态为 ${order.status}，跳过`);
        results.push({
          orderId: order.orderId,
          status: 'skipped',
          reason: `订单状态不是已完成 (status=${order.status})`,
        });
        continue;
      }

      // 幂等性检查：是否已处理过此订单
      const isProcessed = await this.isOrderProcessed(order.orderId, order.shopIndex);
      if (isProcessed) {
        this.logger.log(`订单 ${order.orderId} 已处理过，跳过`);
        results.push({
          orderId: order.orderId,
          status: 'skipped',
          reason: '订单已处理过',
        });
        continue;
      }

      const orderResults = [];
      let hasError = false;

      for (const product of order.products) {
        const logData = {
          orderId: order.orderId,
          shopIndex: order.shopIndex,
          productId: product.id,
          quantity: product.quantity,
        };

        try {
          // 根据店铺索引和ID查找商品
          const inventory = await this.findByShopId(order.shopIndex, product.id);

          if (!inventory) {
            const errorMsg = `未找到匹配的商品: 店铺索引=${order.shopIndex}, 店铺ID=${product.id}`;
            this.logger.warn(errorMsg);
            
            // 记录异常
            await this.recordException(
              order.orderId,
              order.shopIndex,
              product,
              ErrorType.NOT_FOUND,
              errorMsg,
            );
            
            // 记录失败日志
            await this.recordDeductionLog({
              ...logData,
              status: 0,
              errorMessage: errorMsg,
            });
            
            errors.push({
              orderId: order.orderId,
              productId: product.id,
              error: errorMsg,
            });
            hasError = true;
            continue;
          }

          // 扣减前库存
          const beforeStock = inventory.quantity;

          // 检查库存是否足够
          if (inventory.quantity < product.quantity) {
            const errorMsg = `库存不足: SKU=${inventory.sku}, 当前库存=${inventory.quantity}, 需要=${product.quantity}`;
            this.logger.warn(errorMsg);
            
            // 记录异常
            await this.recordException(
              order.orderId,
              order.shopIndex,
              product,
              ErrorType.STOCK_ERROR,
              errorMsg,
            );
            
            // 记录失败日志
            await this.recordDeductionLog({
              ...logData,
              status: 0,
              errorMessage: errorMsg,
            });
            
            errors.push({
              orderId: order.orderId,
              productId: product.id,
              error: errorMsg,
            });
            hasError = true;
            continue;
          }

          // 扣减库存
          const adjustResult = await this.adjustStock(
            inventory.id,
            -product.quantity,
            order.orderId,
            `店铺${order.shopIndex}订单自动出库: ${order.orderId}`,
          );

          // 记录成功日志
          await this.recordDeductionLog({
            ...logData,
            matchedSku: inventory.sku,
            matchedName: inventory.name,
            beforeStock,
            afterStock: adjustResult.after,
            status: 1,
          });

          orderResults.push({
            productId: product.id,
            matchedSku: inventory.sku,
            matchedName: inventory.name,
            shopIndex: order.shopIndex,
            quantity: -product.quantity,
            beforeStock: adjustResult.before,
            afterStock: adjustResult.after,
            success: true,
          });

        } catch (error) {
          this.logger.error(`处理商品失败: ${error.message}`);
          
          // 记录异常
          await this.recordException(
            order.orderId,
            order.shopIndex,
            product,
            ErrorType.OTHER,
            error.message,
          );
          
          // 记录失败日志
          await this.recordDeductionLog({
            ...logData,
            status: 0,
            errorMessage: error.message,
          });
          
          errors.push({
            orderId: order.orderId,
            productId: product.id,
            error: error.message,
          });
          hasError = true;
        }
      }

      // 如果整个订单没有错误，标记为已处理
      if (!hasError) {
        await this.markOrderProcessed(order.orderId, order.shopIndex);
      }

      results.push({
        orderId: order.orderId,
        status: hasError ? 'partial' : 'success',
        processedCount: orderResults.length,
        results: orderResults,
      });
    }

    return {
      summary: {
        total: orders.length,
        processed: results.filter(r => r.status === 'success').length,
        partial: results.filter(r => r.status === 'partial').length,
        skipped: results.filter(r => r.status === 'skipped').length,
        failed: errors.length,
      },
      details: results,
      errors,
    };
  }

  /**
   * 查询异常列表
   * @param query 查询参数
   * @returns 异常列表和总数
   */
  async findExceptions(query: ExceptionQueryDto): Promise<[OrderException[], number]> {
    const { startDate, endDate, status, page = 1, limit = 20 } = query;
    const qb = this.exceptionRepository.createQueryBuilder('ex');

    if (startDate) {
      qb.andWhere('DATE(ex.created_at) >= :startDate', { startDate });
    }
    if (endDate) {
      qb.andWhere('DATE(ex.created_at) <= :endDate', { endDate });
    }
    if (status !== undefined) {
      qb.andWhere('ex.status = :status', { status });
    }

    qb.orderBy('ex.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    return qb.getManyAndCount();
  }

  /**
   * 根据ID查询异常详情
   * @param id 异常ID
   * @returns 异常记录
   */
  async findExceptionById(id: number): Promise<OrderException> {
    const exception = await this.exceptionRepository.findOne({ where: { id } });
    if (!exception) {
      throw new NotFoundException(`异常记录ID ${id} 不存在`);
    }
    return exception;
  }

  /**
   * 处理异常
   * @param id 异常ID
   * @param processDto 处理参数
   * @returns 更新后的异常记录
   */
  async processException(
    id: number,
    processDto: ProcessExceptionDto,
  ): Promise<OrderException> {
    const exception = await this.exceptionRepository.findOne({ where: { id } });
    if (!exception) {
      throw new NotFoundException('异常记录不存在');
    }

    if (exception.status !== ExceptionStatus.PENDING) {
      throw new BadRequestException('该异常已被处理');
    }

    if (processDto.action === ProcessAction.IGNORE) {
      // 忽略处理
      exception.status = ExceptionStatus.IGNORED;
      exception.remark = processDto.remark || '手动忽略';
      exception.processedAt = new Date();
      return this.exceptionRepository.save(exception);
    }

    if (processDto.action === ProcessAction.MATCH) {
      if (!processDto.matchedInventoryId) {
        throw new BadRequestException('请选择要匹配的商品');
      }

      // 查找匹配的商品
      const inventory = await this.inventoryRepository.findOne({
        where: { id: processDto.matchedInventoryId },
      });
      if (!inventory) {
        throw new NotFoundException('匹配的商品不存在');
      }

      // 扣减库存
      await this.adjustStock(
        inventory.id,
        -exception.quantity,
        exception.orderId,
        `异常处理匹配出库: ${exception.orderId}`,
      );

      // 更新异常记录
      exception.status = ExceptionStatus.PROCESSED;
      exception.matchedSku = inventory.sku;
      exception.matchedName = inventory.name;
      exception.remark = processDto.remark || `匹配商品: ${inventory.name}`;
      exception.processedAt = new Date();

      // 记录成功日志
      await this.recordDeductionLog({
        orderId: exception.orderId,
        shopIndex: exception.shopIndex,
        productId: exception.productId,
        matchedSku: inventory.sku,
        matchedName: inventory.name,
        quantity: exception.quantity,
        status: 1,
      });

      return this.exceptionRepository.save(exception);
    }
  }

  /**
   * 查询扣减日志
   * @param query 查询参数
   * @returns 日志列表和总数
   */
  async findDeductionLogs(query: DeductionLogQueryDto): Promise<[DeductionLog[], number]> {
    const { startDate, endDate, status, page = 1, limit = 50 } = query;
    const qb = this.deductionLogRepository.createQueryBuilder('log');

    if (startDate) {
      qb.andWhere('log.deduct_date >= :startDate', { startDate });
    }
    if (endDate) {
      qb.andWhere('log.deduct_date <= :endDate', { endDate });
    }
    if (status !== undefined) {
      qb.andWhere('log.status = :status', { status });
    }

    qb.orderBy('log.deduct_time', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    return qb.getManyAndCount();
  }

  /**
   * 获取扣减日志统计
   * @returns 统计信息
   */
  async getDeductionLogStats(): Promise<any> {
    const today = new Date().toISOString().split('T')[0];
    
    const [total, success, failed, todayCount] = await Promise.all([
      this.deductionLogRepository.count(),
      this.deductionLogRepository.count({ where: { status: 1 } }),
      this.deductionLogRepository.count({ where: { status: 0 } }),
      this.deductionLogRepository.count({ 
        where: { deductDate: today } 
      }),
    ]);

    return {
      total,
      success,
      failed,
      today: todayCount,
    };
  }

  // ==================== 新增功能结束 ====================
}