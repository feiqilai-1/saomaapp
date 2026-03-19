/**
 * 分类控制器
 * 处理分类相关的HTTP请求
 */

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  /**
   * 获取所有分类
   * GET /api/categories
   */
  @Get()
  async findAll() {
    const categories = await this.categoryService.findAll();
    return {
      code: 200,
      data: categories,
      message: '获取成功',
    };
  }

  /**
   * 获取单个分类
   * GET /api/categories/:id
   */
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const category = await this.categoryService.findOne(id);
    return {
      code: 200,
      data: category,
      message: '获取成功',
    };
  }

  /**
   * 创建分类
   * POST /api/categories
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateCategoryDto) {
    const category = await this.categoryService.create(createDto);
    return {
      code: 201,
      data: category,
      message: '创建成功',
    };
  }

  /**
   * 更新分类
   * PATCH /api/categories/:id
   */
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateCategoryDto,
  ) {
    const category = await this.categoryService.update(id, updateDto);
    return {
      code: 200,
      data: category,
      message: '更新成功',
    };
  }

  /**
   * 删除分类
   * DELETE /api/categories/:id
   */
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.categoryService.remove(id);
    return {
      code: 200,
      message: '删除成功',
    };
  }
}
