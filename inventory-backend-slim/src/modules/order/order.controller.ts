import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Res,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { Response } from 'express';
import { OrderService } from './order.service';
import { OrderQueryDto } from './dto/order-query.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { SaveOrderDto } from './dto/save-order.dto';
import { ExportService } from '../../common/services/export.service';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService, private readonly exportService: ExportService) {

  }

  /**
 * 保存订单信息
 * POST /api/orders/save
 */
  @Post('save')
  @HttpCode(HttpStatus.OK)
  async saveOrder(@Body() saveDto: SaveOrderDto) {
    const result = await this.orderService.saveOrder(saveDto);
    return {
      code: 200,
      data: result,
      message: result.isNew ? '订单保存成功' : '订单已存在，跳过保存',
    };
  }

  /**
   * 批量保存订单
   * POST /api/orders/batch-save
   */
  @Post('batch-save')
  @HttpCode(HttpStatus.OK)
  async batchSaveOrders(@Body() saveDtos: SaveOrderDto[]) {
    const results = await this.orderService.batchSaveOrders(saveDtos);
    const successCount = results.filter(r => r.isNew).length;
    const skipCount = results.filter(r => !r.isNew).length;

    return {
      code: 200,
      data: {
        total: results.length,
        saved: successCount,
        skipped: skipCount,
        details: results,
      },
      message: `批量保存完成，新增${successCount}条，跳过${skipCount}条`,
    };
  }

  /**
   * 获取按天分组的订单列表
   */
  @Get()
  async getGroupedOrders(@Query() queryDto: OrderQueryDto) {
    const result = await this.orderService.getGroupedOrders(queryDto);
    return {
      code: 200,
      data: result,
      message: '获取成功',
    };
  }

  /**
   * 获取统计摘要
   */
  @Get('statistics')
  async getStatistics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('shopIndex') shopIndex?: string,
  ) {
    const stats = await this.orderService.getStatistics(
      startDate,
      endDate,
      shopIndex ? parseInt(shopIndex) : undefined,
    );
    return {
      code: 200,
      data: stats,
      message: '获取成功',
    };
  }

  /**
   * 撤回订单
   */
  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  async cancelOrder(@Body() cancelDto: CancelOrderDto) {
    await this.orderService.cancelOrder(
      cancelDto.orderId,
      cancelDto.shopIndex,
      cancelDto.remark,
    );
    return {
      code: 200,
      message: '订单已撤回，库存已恢复',
    };
  }

  /**
 * 标记订单
 * POST /api/orders/:orderId/mark
 */
  @Post('mark/:orderId')
  @HttpCode(HttpStatus.OK)
  async markOrder(
    @Param('orderId') orderId: string,
    @Query('shopIndex') shopIndex: string,
    @Body() body: { exemptFlag: number },
  ) {
    const result = await this.orderService.markOrder(
      orderId,
      parseInt(shopIndex),
      body.exemptFlag,
    );
    return {
      code: 200,
      data: {
        orderId: result.orderId,
        exemptFlag: result.exemptFlag,
      },
      message: body.exemptFlag === 0 ? '已取消标记' : '标记成功',
    };
  }

  /**
   * 导出已标记订单报表
   * GET /api/orders/export-marked
   */
  @Get('export-marked')
  async exportMarkedOrders(
    @Query('yearMonth') yearMonth: string,
    @Res() res: Response,
  ) {
    if (!yearMonth) {
      throw new Error('请选择月份');
    }

    const buffer = await this.orderService.exportMarkedOrders(yearMonth);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=佣金减免_${yearMonth}.xlsx`);
    res.send(buffer);
  }
}