// src/modules/order/order.service.ts

import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order } from './entities/order.entity';
import { OrderProduct } from './entities/order-product.entity';
import { InventoryService } from '../inventory/inventory.service';
import { ExportService } from '../../common/services/export.service';
import { SaveOrderDto } from './dto/save-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import * as dayjs from 'dayjs';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(OrderProduct)
    private orderProductRepository: Repository<OrderProduct>,
    private dataSource: DataSource,
    @Inject(forwardRef(() => InventoryService))
    private inventoryService: InventoryService,
    private exportService: ExportService,
  ) { }

  /**
   * 保存订单信息到数据库
   * @param saveDto 订单保存数据
   * @returns 保存结果
   */
  async saveOrder(saveDto: SaveOrderDto): Promise<{
    orderId: string;
    productCount: number;
    successCount: number;
    failedCount: number;
    isNew: boolean;
  }> {
    const { orderId, shopIndex, products } = saveDto;

    // 幂等性检查：订单是否已存在
    const existingOrder = await this.orderRepository.findOne({
      where: { orderId, shopIndex },
    });

    if (existingOrder) {
      this.logger.log(`订单 ${orderId} 已存在，跳过保存`);
      return {
        orderId,
        productCount: 0,
        successCount: 0,
        failedCount: 0,
        isNew: false,
      };
    }

    // 格式化订单时间
    const orderTimeFmt = saveDto.orderTime ? dayjs(saveDto.orderTime * 1000).format('HH:mm') : '';

    // 创建订单记录
    const order = this.orderRepository.create({
      orderId: saveDto.orderId,
      shopIndex: saveDto.shopIndex,
      shopName: saveDto.shopName || `店铺${saveDto.shopIndex + 1}`,
      daySeq: saveDto.daySeq,
      orderTime: saveDto.orderTime,
      orderTimeFmt,
      customerPay: saveDto.customerPay,
      platformCommission: saveDto.platformCommission,
      actualAmount: saveDto.actualAmount,
      orderStatus: saveDto.orderStatus,
      orderData: saveDto.orderData,
      isCancelled: false,
    });

    const savedOrder = await this.orderRepository.save(order);

    // 创建商品明细记录
    const productEntities = products.map(product =>
      this.orderProductRepository.create({
        orderId: saveDto.orderId,
        shopIndex: saveDto.shopIndex,
        productId: product.productId,
        productName: product.productName,
        quantity: product.quantity,
        matchedSku: product.matchedSku,
        matchedName: product.matchedName,
        deductionStatus: product.deductionStatus,
        errorMessage: product.errorMessage,
        isCancelled: false,
      }),
    );

    await this.orderProductRepository.save(productEntities);

    // 统计成功/失败数量
    const successCount = products.filter(p => p.deductionStatus === 1).length;
    const failedCount = products.filter(p => p.deductionStatus === 0).length;

    this.logger.log(`订单 ${orderId} 保存成功，商品数: ${products.length}，成功: ${successCount}，失败: ${failedCount}`);

    return {
      orderId: saveDto.orderId,
      productCount: products.length,
      successCount,
      failedCount,
      isNew: true,
    };
  }

  /**
   * 批量保存订单
   * @param saveDtos 订单保存数据列表
   * @returns 保存结果列表
   */
  async batchSaveOrders(saveDtos: SaveOrderDto[]): Promise<any[]> {
    const results = [];
    for (const saveDto of saveDtos) {
      const result = await this.saveOrder(saveDto);
      results.push(result);
    }
    return results;
  }

  /**
   * 按天分组查询订单
   * @param queryDto 查询参数
   * @returns 分组后的订单列表
   */
  async getGroupedOrders(queryDto: OrderQueryDto): Promise<any> {
    const { shopIndex, startDate, endDate, isCancelled, page = 1, limit = 20 } = queryDto;

    const qb = this.orderRepository.createQueryBuilder('order');

    if (shopIndex !== undefined) {
      qb.andWhere('order.shopIndex = :shopIndex', { shopIndex });
    }
    if (startDate) {
      const startTimestamp = dayjs(startDate).startOf('day').unix();
      qb.andWhere('order.order_time >= :startDate', { startDate: startTimestamp });
    }
    if (endDate) {
      const endTimestamp = dayjs(endDate).endOf('day').unix();
      qb.andWhere('order.order_time <= :endDate', { endDate: endTimestamp });
    }
    if (isCancelled !== undefined) {
      qb.andWhere('order.isCancelled = :isCancelled', { isCancelled });
    }

    qb.orderBy('order.order_time', 'DESC');

    const [orders, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    if (orders.length === 0) {
      return {
        groups: [],
        total,
        page,
        limit,
      };
    }

    // 获取所有订单的商品明细
    const orderIds = orders.map(o => o.orderId);
    const products = await this.orderProductRepository
      .createQueryBuilder('product')
      .where('product.orderId IN (:...orderIds)', { orderIds })
      .getMany();

    // 按日期分组
    const groupedMap = new Map();

    for (const order of orders) {
      const date = dayjs(order.orderTime * 1000).format('YYYY-MM-DD');
      const weekday = dayjs(order.orderTime * 1000).format('dddd');

      if (!groupedMap.has(date)) {
        groupedMap.set(date, {
          date,
          weekday,
          orders: [],
        });
      }

      const orderProducts = products.filter(p => p.orderId === order.orderId);

      // 计算订单级别状态
      const successCount = orderProducts.filter(p => p.deductionStatus === 1).length;
      const failedCount = orderProducts.filter(p => p.deductionStatus === 0).length;
      let orderStatusType = 'success';

      if (order.isCancelled) {
        orderStatusType = 'cancelled';
      } else if (failedCount === orderProducts.length && orderProducts.length > 0) {
        orderStatusType = 'failed';
      } else if (failedCount > 0 && successCount > 0) {
        orderStatusType = 'partial';
      }

      groupedMap.get(date).orders.push({
        orderId: order.orderId,
        shopIndex: order.shopIndex,
        shopName: order.shopName || `店铺${order.shopIndex + 1}`,
        daySeq: order.daySeq,
        orderTime: order.orderTime,
        orderTimeFmt: order.orderTimeFmt,
        customerPay: order.customerPay,
        platformCommission: order.platformCommission,
        actualAmount: order.actualAmount,
        isCancelled: order.isCancelled,
        cancelledAt: order.cancelledAt,
        statusType: orderStatusType,
        productCount: orderProducts.length,
        products: orderProducts.map(p => ({
          id: p.id,
          productId: p.productId,
          productName: p.productName,
          quantity: p.quantity,
          matchedSku: p.matchedSku,
          matchedName: p.matchedName,
          deductionStatus: p.deductionStatus,
          errorMessage: p.errorMessage,
        })),
      });
    }

    // 按日期倒序排序
    const result = Array.from(groupedMap.values()).sort((a, b) => b.date.localeCompare(a.date));

    // 每个日期内的订单按 daySeq 倒序排序
    for (const group of result) {
      group.orders.sort((a, b) => b.daySeq - a.daySeq);
    }

    return {
      groups: result,
      total,
      page,
      limit,
    };
  }

  /**
   * 获取统计摘要（按店铺拆分）
   * @param startDate 开始日期
   * @param endDate 结束日期
   * @param shopIndex 店铺索引
   * @returns 统计数据
   */
  async getStatistics(
    startDate?: string,
    endDate?: string,
    shopIndex?: number,
  ): Promise<any[]> {
    const qb = this.orderRepository.createQueryBuilder('order');

    if (startDate) {
      const startTimestamp = dayjs(startDate).startOf('day').unix();
      qb.andWhere('order.order_time >= :startDate', { startDate: startTimestamp });
    }
    if (endDate) {
      const endTimestamp = dayjs(endDate).endOf('day').unix();
      qb.andWhere('order.order_time <= :endDate', { endDate: endTimestamp });
    }
    if (shopIndex !== undefined) {
      qb.andWhere('order.shopIndex = :shopIndex', { shopIndex });
    }

    const orders = await qb.getMany();

    if (orders.length === 0) {
      return [];
    }

    const orderIds = orders.map(o => o.orderId);
    const allProducts = await this.orderProductRepository
      .createQueryBuilder('product')
      .where('product.orderId IN (:...orderIds)', { orderIds })
      .getMany();

    // 按店铺分组统计
    const shopStatsMap = new Map();

    for (const order of orders) {
      const shopKey = order.shopIndex;
      if (!shopStatsMap.has(shopKey)) {
        shopStatsMap.set(shopKey, {
          shopIndex: order.shopIndex,
          shopName: order.shopName || `店铺${order.shopIndex + 1}`,
          orderCount: 0,
          successOrderCount: 0,
          partialOrderCount: 0,
          failedOrderCount: 0,
          totalProductCount: 0,
          successProductCount: 0,
          failedProductCount: 0,
          totalActualAmount: 0,
        });
      }

      const stats = shopStatsMap.get(shopKey);
      const orderProducts = allProducts.filter(p => p.orderId === order.orderId);
      const successCount = orderProducts.filter(p => p.deductionStatus === 1).length;
      const failedCount = orderProducts.filter(p => p.deductionStatus === 0).length;

      stats.orderCount++;

      if (!order.isCancelled) {
        if (failedCount === orderProducts.length && orderProducts.length > 0) {
          stats.failedOrderCount++;
        } else if (failedCount > 0 && successCount > 0) {
          stats.partialOrderCount++;
        } else if (successCount === orderProducts.length && successCount > 0) {
          stats.successOrderCount++;
        }
      }

      stats.totalProductCount += orderProducts.length;
      stats.successProductCount += successCount;
      stats.failedProductCount += failedCount;
      stats.totalActualAmount += Number(order.actualAmount);
    }

    return Array.from(shopStatsMap.values());
  }

  /**
   * 撤回订单
   * @param orderId 订单号
   * @param shopIndex 店铺索引
   * @param remark 撤回原因
   */
  async cancelOrder(orderId: string, shopIndex: number, remark?: string): Promise<void> {
    const order = await this.orderRepository.findOne({
      where: { orderId, shopIndex },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    if (order.isCancelled) {
      throw new BadRequestException('订单已撤销');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 获取订单商品明细
      const products = await this.orderProductRepository.find({
        where: { orderId, shopIndex },
      });

      // 恢复库存（只恢复成功扣减的商品）
      for (const product of products) {
        if (product.deductionStatus === 1 && product.matchedSku) {
          const inventory = await this.inventoryService.findBySku(product.matchedSku);
          if (inventory) {
            await this.inventoryService.adjustStock(
              inventory.id,
              product.quantity,
              `订单撤回: ${orderId}`,
              remark || '手动撤回',
            );
            this.logger.log(`恢复库存: ${product.matchedSku} +${product.quantity}`);
          }
        }
      }

      // 更新订单状态
      order.isCancelled = true;
      order.cancelledAt = new Date();
      await this.orderRepository.save(order);

      // 更新商品明细状态
      await this.orderProductRepository.update(
        { orderId, shopIndex },
        { isCancelled: true },
      );

      await queryRunner.commitTransaction();
      this.logger.log(`订单 ${orderId} 已撤回，恢复库存 ${products.filter(p => p.deductionStatus === 1).length} 件商品`);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 导出订单数据为Excel
   * @param startDate 开始日期
   * @param endDate 结束日期
   * @param shopIndex 店铺索引
   * @returns Excel文件Buffer
   */
  async exportOrders(
    startDate?: string,
    endDate?: string,
    shopIndex?: number,
  ): Promise<Buffer> {
    const qb = this.orderRepository.createQueryBuilder('order');

    if (startDate) {
      const startTimestamp = dayjs(startDate).startOf('day').unix();
      qb.andWhere('order.order_time >= :startDate', { startDate: startTimestamp });
    }
    if (endDate) {
      const endTimestamp = dayjs(endDate).endOf('day').unix();
      qb.andWhere('order.order_time <= :endDate', { endDate: endTimestamp });
    }
    if (shopIndex !== undefined) {
      qb.andWhere('order.shopIndex = :shopIndex', { shopIndex });
    }

    const orders = await qb.getMany();

    if (orders.length === 0) {
      return Buffer.from('');
    }

    const orderIds = orders.map(o => o.orderId);
    const allProducts = await this.orderProductRepository
      .createQueryBuilder('product')
      .where('product.orderId IN (:...orderIds)', { orderIds })
      .getMany();

    // 构建导出数据
    const exportData = orders.map(order => {
      const products = allProducts.filter(p => p.orderId === order.orderId);
      const productDetails = products.map(p =>
        `${p.productName} x${p.quantity}${p.deductionStatus === 1 ? '✓' : '✗'}`,
      ).join('\n');

      return {
        orderId: order.orderId,
        shopName: order.shopName || `店铺${order.shopIndex + 1}`,
        daySeq: order.daySeq,
        orderTimeFmt: order.orderTimeFmt,
        customerPay: order.customerPay,
        platformCommission: order.platformCommission,
        actualAmount: order.actualAmount,
        orderStatus: order.orderStatus === 8 ? '已完成' : `状态${order.orderStatus}`,
        isCancelled: order.isCancelled ? '是' : '否',
        productCount: products.length,
        productDetails: productDetails,
      };
    });

    const columns = [
      { header: '订单号', key: 'orderId', width: 30 },
      { header: '店铺', key: 'shopName', width: 15 },
      { header: '当天编号', key: 'daySeq', width: 10 },
      { header: '下单时间', key: 'orderTimeFmt', width: 15 },
      { header: '顾客实付', key: 'customerPay', width: 15, formatter: (v: number) => `¥${v.toFixed(2)}` },
      { header: '平台佣金', key: 'platformCommission', width: 15, formatter: (v: number) => `-¥${v.toFixed(2)}` },
      { header: '到账金额', key: 'actualAmount', width: 15, formatter: (v: number) => `¥${v.toFixed(2)}` },
      { header: '订单状态', key: 'orderStatus', width: 12 },
      { header: '是否撤销', key: 'isCancelled', width: 10 },
      { header: '商品数量', key: 'productCount', width: 10 },
      { header: '商品明细', key: 'productDetails', width: 50 },
    ];

    return this.exportService.exportToExcelBuffer(exportData, {
      sheetName: '订单记录',
      columns,
    });
  }

  /**
   * 根据订单号查询订单详情
   * @param orderId 订单号
   * @param shopIndex 店铺索引
   * @returns 订单详情
   */
  async findOrderDetail(orderId: string, shopIndex: number): Promise<any> {
    const order = await this.orderRepository.findOne({
      where: { orderId, shopIndex },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    const products = await this.orderProductRepository.find({
      where: { orderId, shopIndex },
    });

    return {
      order,
      products,
    };
  }

  /**
 * 标记/取消标记订单
 * @param orderId 订单号
 * @param shopIndex 店铺索引
 * @param exemptFlag 标记值: 0-取消, 1-刷单, 2-退单
 * @returns 更新后的订单
 */
  async markOrder(orderId: string, shopIndex: number, exemptFlag: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { orderId, shopIndex },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    // 更新标记
    order.exemptFlag = exemptFlag;
    await this.orderRepository.save(order);

    this.logger.log(`订单 ${orderId} 标记已更新: exemptFlag=${exemptFlag}`);
    return order;
  }

  /**
   * 导出已标记订单报表
   * @param yearMonth 年月，格式: YYYY-MM
   * @returns Excel文件Buffer
   */
  async exportMarkedOrders(yearMonth: string): Promise<Buffer> {
    // 解析年月
    const [year, month] = yearMonth.split('-');
    const startDate = dayjs(`${year}-${month}-01`).startOf('month').unix();
    const endDate = dayjs(`${year}-${month}-01`).endOf('month').unix();

    // 查询已标记的订单（exempt_flag > 0）
    const orders = await this.orderRepository
      .createQueryBuilder('order')
      .where('order.exempt_flag > 0')
      .andWhere('order.order_time >= :startDate', { startDate })
      .andWhere('order.order_time <= :endDate', { endDate })
      .orderBy('order.order_time', 'ASC')
      .getMany();

    if (orders.length === 0) {
      return Buffer.from('');
    }

    // 按日期分组
    const groupedMap = new Map();

    for (const order of orders) {
      const date = dayjs(order.orderTime * 1000).format('YYYY-MM-DD');

      if (!groupedMap.has(date)) {
        groupedMap.set(date, {
          date,
          orders: [],
          totalAmount: 0,
          totalCommission: 0,
          totalActual: 0,
        });
      }

      const group = groupedMap.get(date);
      group.orders.push(order);
      group.totalAmount += order.customerPay;
      group.totalCommission += order.platformCommission;
      group.totalActual += order.actualAmount;
    }

    // 构建导出数据
    const exportData = [];
    let grandTotalAmount = 0;
    let grandTotalCommission = 0;
    let grandTotalActual = 0;

    for (const group of Array.from(groupedMap.values())) {
      // 合并订单编号
      const orderNumbers = group.orders.map(order => {
        const suffix = order.exemptFlag === 2 ? '退' : '';
        return `#${order.daySeq}${suffix}`;
      }).join('');

      exportData.push({
        date: group.date,
        orderCount: group.orders.length,
        totalAmount: group.totalAmount,
        totalCommission: group.totalCommission,
        totalActual: group.totalActual,
        orderNumbers,
      });

      grandTotalAmount += group.totalAmount;
      grandTotalCommission += group.totalCommission;
      grandTotalActual += group.totalActual;
    }

    // 添加合计行
    exportData.push({
      date: '合计',
      orderCount: orders.length,
      totalAmount: grandTotalAmount,
      totalCommission: grandTotalCommission,
      totalActual: grandTotalActual,
      orderNumbers: '',
    });

    // 导出列配置
    const columns = [
      { header: '日期', key: 'date', width: 15 },
      { header: '下单数量', key: 'orderCount', width: 12 },
      { header: '下单金额', key: 'totalAmount', width: 15, formatter: (v: number) => `¥${v.toFixed(2)}` },
      { header: '平台佣金', key: 'totalCommission', width: 15, formatter: (v: number) => `¥${v.toFixed(2)}` },
      { header: '实际到手金额', key: 'totalActual', width: 15, formatter: (v: number) => `¥${v.toFixed(2)}` },
      { header: '对应订单编号', key: 'orderNumbers', width: 30 },
    ];

    return this.exportService.exportToExcelBuffer(exportData, {
      sheetName: `${year}年${month}月佣金减免`,
      columns,
    });
  }
}