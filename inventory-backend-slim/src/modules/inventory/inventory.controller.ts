import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { DeductOrderDto } from './dto/deduct-inventory.dto';
import { ExceptionQueryDto } from './dto/exception-query.dto';
import { ProcessExceptionDto } from './dto/process-exception.dto';
import { DeductionLogQueryDto } from './dto/deduction-log-query.dto';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) { }

  /**
   * 获取商品列表
   * GET /api/inventory
   */
  @Get()
  async findAll(
    @Query('name') name?: string,
    @Query('categoryId') categoryId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page) : 1;
    const limitNum = limit ? parseInt(limit) : 20;

    const result = await this.inventoryService.findAll(
      name,
      categoryId ? parseInt(categoryId) : undefined,
      pageNum,
      limitNum,
    );

    return {
      code: 200,
      data: result.items,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
      message: '获取成功',
    };
  }

  /**
   * 获取低库存商品
   * GET /api/inventory/alert
   */
  @Get('alert')
  async getLowStock(@Query('categoryId') categoryId?: string) {
    const items = await this.inventoryService.getLowStockItems(
      categoryId ? parseInt(categoryId) : undefined,
    );
    return {
      code: 200,
      data: items,
      message: '获取成功',
    };
  }

  /**
   * 获取单个商品
   * GET /api/inventory/:id
   */
  @Get('getOne/:id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const item = await this.inventoryService.findById(id);
    return {
      code: 200,
      data: item,
      message: '获取成功',
    };
  }

  /**
   * 创建商品
   * POST /api/inventory
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateInventoryDto) {
    const item = await this.inventoryService.create(createDto);
    return {
      code: 201,
      data: item,
      message: '创建成功',
    };
  }

  /**
   * 更新商品
   * PATCH /api/inventory/:id
   */
  @Patch('update/:id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateInventoryDto,
  ) {
    const item = await this.inventoryService.update(id, updateDto);
    return {
      code: 200,
      data: item,
      message: '更新成功',
    };
  }

  /**
   * 删除商品
   * DELETE /api/inventory/delete/:id
   */
  @Delete('/delete/:id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.inventoryService.remove(id);
    return {
      code: 200,
      message: '删除成功',
    };
  }

  /**
   * 手动调整库存
   * POST /api/inventory/:id/adjust
   */
  @Post('adjust/:id')
  async adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() body,
  ) {
    const result = await this.inventoryService.adjustStock(
      id,
      parseInt(body.change),
      'manual',
      body.remark,
    );
    return {
      code: 200,
      data: result,
      message: '库存调整成功',
    };
  }

  /**
   * 批量扣减库存
   * POST /api/inventory/deduct
   */
  @Post('deduct')
  async deductStock(@Body() deductDto: DeductOrderDto[]) {
    const result = await this.inventoryService.deductStock(deductDto);
    return {
      code: 200,
      data: result,
      message: '批量扣减完成',
    };
  }

  // ==================== 新增接口开始 ====================

  /**
   * 查询异常列表
   * GET /api/inventory/exceptions
   */
  @Get('exceptions')
  async findExceptions(@Query() query: ExceptionQueryDto) {
    console.log(query)

    const [items, total] = await this.inventoryService.findExceptions(query);
    return {
      code: 200,
      data: {
        items,
        total,
        page: query.page,
        limit: query.limit,
      },
      message: '获取成功',
    };
  }

  /**
   * 获取单个异常详情
   * GET /api/inventory/exceptions/:id
   */
  @Get('exceptions/:id')
  async findException(@Param('id', ParseIntPipe) id: number) {
    const exception = await this.inventoryService.findExceptionById(id);
    return {
      code: 200,
      data: exception,
      message: '获取成功',
    };
  }

  /**
   * 处理异常
   * POST /api/inventory/exceptions/:id/process
   */
  @Post('exceptions/:id/process')
  async processException(
    @Param('id', ParseIntPipe) id: number,
    @Body() processDto: ProcessExceptionDto,
  ) {
    const result = await this.inventoryService.processException(id, processDto);
    return {
      code: 200,
      data: result,
      message: '处理成功',
    };
  }

  /**
   * 查询扣减日志
   * GET /api/inventory/deduction-logs
   */
  @Get('deduction-logs')
  async findDeductionLogs(@Query() query: DeductionLogQueryDto) {
    const [items, total] = await this.inventoryService.findDeductionLogs(query);
    return {
      code: 200,
      data: {
        items,
        total,
        page: query.page,
        limit: query.limit,
      },
      message: '获取成功',
    };
  }

  /**
   * 获取扣减日志统计
   * GET /api/inventory/deduction-logs/stats
   */
  @Get('deduction-logs/stats')
  async getDeductionLogStats() {
    // ✅ 正确：调用 service 的方法，而不是直接操作 repository
    const stats = await this.inventoryService.getDeductionLogStats();
    return {
      code: 200,
      data: stats,
      message: '获取成功',
    };
  }

  // ==================== 新增接口结束 ====================
}