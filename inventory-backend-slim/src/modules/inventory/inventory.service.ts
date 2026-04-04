/**
 * 库存服务
 * 处理商品库存相关的业务逻辑
 */

import { Injectable, NotFoundException, BadRequestException, Logger, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Like } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { DeductOrderDto, DeductInventoryDto, DeductProductDto } from './dto/deduct-inventory.dto';
import { ProcessedOrder } from './entities/processed-order.entity';
import { OrderException, ExceptionStatus, ErrorType } from './entities/order-exception.entity';
import { DeductionLog } from './entities/deduction-log.entity';
import { ExceptionQueryDto } from './dto/exception-query.dto';
import { ProcessExceptionDto, ProcessAction } from './dto/process-exception.dto';
import { DeductionLogQueryDto } from './dto/deduction-log-query.dto';
import { OrderService } from '../order/order.service';
import { SaveOrderDto } from '../order/dto/save-order.dto';


@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    @InjectRepository(Inventory)
    private inventoryRepository: Repository<Inventory>,
    @InjectRepository(ProcessedOrder)
    private processedOrderRepository: Repository<ProcessedOrder>,

    @InjectRepository(OrderException)
    private exceptionRepository: Repository<OrderException>,

    @InjectRepository(DeductionLog)
    private deductionLogRepository: Repository<DeductionLog>,

    private dataSource: DataSource,
    @Inject(forwardRef(() => OrderService))  // 使用 forwardRef
    private orderService: OrderService,  // 添加这行
  ) { }

  /**
 * 获取库存列表（支持模糊搜索和分类筛选）- 带分页信息
 * @param name 商品名称模糊搜索
 * @param categoryId 分类ID筛选
 * @param page 当前页码
 * @param limit 每页条数
 * @returns 商品列表和分页信息
 */
  async findAll(
    name?: string,
    categoryId?: number,
    page = 1,
    limit = 20,
  ): Promise<{ items: Inventory[]; total: number; page: number; limit: number }> {
    const where: any = {};

    if (name) {
      where.name = Like(`%${name}%`);
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    // 查询总数
    const total = await this.inventoryRepository.count({ where });

    // 查询分页数据
    const items = await this.inventoryRepository.find({
      where,
      relations: ['category'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items,
      total,
      page,
      limit,
    };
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

  // TODO: 此处需要改动，根据order脚本进行更改，增加了时间，编号等字段，需要做出修改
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
   * 处理单个订单的库存扣减
   */
  private async processOrder(order: DeductOrderDto): Promise<{
    orderResults: any[];
    hasError: boolean;
    hasSuccess: boolean;
    errors: any[];
  }> {
    const orderResults = [];
    const errors = [];
    let hasError = false;
    let hasSuccess = false;

    for (const product of order.products) {
      const result = await this.processProduct(order, product);

      if (result.success) {
        orderResults.push(result.data);
        hasSuccess = true;
      } else {
        errors.push(result.error);
        hasError = true;
      }
    }

    return { orderResults, hasError, hasSuccess, errors };
  }

  /**
   * 处理单个商品的库存扣减
   */
  private async processProduct(
    order: DeductOrderDto,
    product: DeductProductDto,
  ): Promise<{ success: boolean; data?: any; error?: any }> {
    const logData = {
      orderId: order.orderId,
      shopIndex: order.shopIndex,
      productId: product.id,
      quantity: product.quantity,
    };

    try {
      const inventory = await this.findByShopId(order.shopIndex, product.id);

      if (!inventory) {
        const errorMsg = `未找到匹配的商品: 店铺索引=${order.shopIndex}, 店铺ID=${product.id}`;
        await this.handleProductFailure(order, product, logData, ErrorType.NOT_FOUND, errorMsg);
        return { success: false, error: { orderId: order.orderId, productId: product.id, error: errorMsg } };
      }

      if (inventory.quantity < product.quantity) {
        const errorMsg = `库存不足: SKU=${inventory.sku}, 当前库存=${inventory.quantity}, 需要=${product.quantity}`;
        await this.handleProductFailure(order, product, logData, ErrorType.STOCK_ERROR, errorMsg);
        return { success: false, error: { orderId: order.orderId, productId: product.id, error: errorMsg } };
      }

      // 扣减库存
      const beforeStock = inventory.quantity;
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

      return {
        success: true,
        data: {
          productId: product.id,
          matchedSku: inventory.sku,
          matchedName: inventory.name,
          shopIndex: order.shopIndex,
          quantity: -product.quantity,
          beforeStock: adjustResult.before,
          afterStock: adjustResult.after,
          success: true,
        },
      };
    } catch (error) {
      await this.handleProductFailure(order, product, logData, ErrorType.OTHER, error.message);
      return { success: false, error: { orderId: order.orderId, productId: product.id, error: error.message } };
    }
  }

  /**
   * 处理商品扣减失败
   */
  private async handleProductFailure(
    order: DeductOrderDto,
    product: DeductProductDto,
    logData: any,
    errorType: ErrorType,
    errorMsg: string,
  ): Promise<void> {
    this.logger.warn(errorMsg);

    await this.recordException(
      order.orderId,
      order.shopIndex,
      product,
      errorType,
      errorMsg,
    );

    await this.recordDeductionLog({
      ...logData,
      status: 0,
      errorMessage: errorMsg,
    });
  }

  /**
   * 保存订单信息
   */
  private async saveOrderRecord(
    order: DeductOrderDto,
    orderResults: any[],
    errors: any[],
  ): Promise<void> {
    try {
      const saveProducts = order.products.map(product => {
        const result = orderResults.find(r => r.productId === product.id);
        const error = errors.find(e => e.productId === product.id);

        return {
          productId: product.id,
          productName: product.name || '',
          quantity: product.quantity,
          matchedSku: result?.matchedSku || null,
          matchedName: result?.matchedName || null,
          deductionStatus: result?.success ? 1 : 0,
          errorMessage: error?.error || null,
        };
      });

      const saveOrderDto: SaveOrderDto = {
        orderId: order.orderId,
        shopIndex: order.shopIndex,
        shopName: order.shopName || `店铺${order.shopIndex + 1}`,
        daySeq: order.daySeq || 0,
        orderTime: order.orderTime || Math.floor(Date.now() / 1000),
        customerPay: order.customerPay || 0,
        platformCommission: order.platformCommission || 0,
        actualAmount: order.actualAmount || 0,
        orderStatus: order.status,
        orderData: order.rawData || null,
        products: saveProducts,
      };

      await this.orderService.saveOrder(saveOrderDto);
      this.logger.log(`订单 ${order.orderId} 信息已保存`);
    } catch (saveError) {
      this.logger.error(`保存订单信息失败: ${saveError.message}`);
    }
  }

  /**
   * 批量扣减库存（主方法）
   */
  async deductStock(orders: DeductOrderDto[]): Promise<any> {
    const results = [];
    const allErrors = [];

    this.logger.log(`开始扣减库存: 订单数=${orders.length}`);

    for (const order of orders) {
      // 只处理已完成订单
      if (![4, 8].includes(order.status)) {
        this.logger.log(`订单 ${order.orderId} 状态为 ${order.status}，跳过`);
        results.push({
          orderId: order.orderId,
          status: 'skipped',
          reason: `订单状态不是已完成 (status=${order.status})`,
        });
        continue;
      }

      // 幂等性检查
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

      // 处理订单中的商品
      const { orderResults, hasError, hasSuccess, errors } = await this.processOrder(order);
      allErrors.push(...errors);

      // 保存订单记录（无论成功还是失败）
      await this.saveOrderRecord(order, orderResults, errors);

      // 标记订单为已处理（避免重复处理）
      if (order.products.length > 0) {
        await this.markOrderProcessed(order.orderId, order.shopIndex);
        this.logger.log(`订单 ${order.orderId} 已标记为已处理（成功: ${hasSuccess}, 失败: ${hasError}）`);
      }

      // 确定订单最终状态
      let finalStatus = 'success';
      if (hasError && !hasSuccess) {
        finalStatus = 'failed';
      } else if (hasError && hasSuccess) {
        finalStatus = 'partial';
      }

      results.push({
        orderId: order.orderId,
        status: finalStatus,
        processedCount: orderResults.length,
        results: orderResults,
      });
    }

    return {
      summary: {
        total: orders.length,
        processed: results.filter(r => r.status === 'success').length,
        partial: results.filter(r => r.status === 'partial').length,
        failed: results.filter(r => r.status === 'failed').length,
        skipped: results.filter(r => r.status === 'skipped').length,
      },
      details: results,
      errors: allErrors,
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