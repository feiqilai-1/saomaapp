#!/usr/bin/env python3
"""
精简版库存管理系统 - 后端项目生成脚本
功能：自动生成完整的 NestJS + TypeScript + MySQL 后端项目代码
运行方式：python generate_inventory_backend.py

生成的项目包含：
- 商品管理模块（增删改查、库存调整）
- 分类管理模块（单级分类）
- 库存预警接口
- 自动化扣减库存接口（支持店铺索引）
- 图片上传接口

作者：AI Assistant
日期：2026-03-16
"""

import os
import json
import shutil

# ==================== 配置区域 ====================
# 项目根目录名称
BASE_DIR = "inventory-backend-slim"

# ==================== 文件内容映射 ====================
files = {
    # ------------------------------------------------------------
    # 根目录配置文件
    # ------------------------------------------------------------
    
    ".env": """# 应用配置
PORT=3000
NODE_ENV=development
BASE_URL=http://localhost:3000

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=root123
DB_DATABASE=inventory

# 文件上传配置
UPLOAD_PATH=./uploads/products
MAX_FILE_SIZE=5242880  # 5MB
""",

    "package.json": json.dumps({
        "name": "inventory-backend-slim",
        "version": "1.0.0",
        "description": "精简版库存管理系统后端",
        "scripts": {
            "build": "nest build",
            "start": "nest start",
            "start:dev": "nest start --watch",
            "start:prod": "node dist/main"
        },
        "dependencies": {
            "@nestjs/common": "^10.0.0",
            "@nestjs/core": "^10.0.0",
            "@nestjs/platform-express": "^10.0.0",
            "@nestjs/typeorm": "^10.0.0",
            "@nestjs/config": "^3.0.0",
            "@nestjs/mapped-types": "^2.0.0",
            "@nestjs/axios": "^3.0.0",
            "typeorm": "^0.3.17",
            "mysql2": "^3.6.0",
            "class-validator": "^0.14.0",
            "class-transformer": "^0.5.1",
            "dotenv": "^16.3.1",
            "multer": "^1.4.5-lts.1",
            "axios": "^1.6.0"
        },
        "devDependencies": {
            "@nestjs/cli": "^10.0.0",
            "@types/node": "^20.3.1",
            "@types/multer": "^1.4.7",
            "typescript": "^5.1.3",
            "ts-node": "^10.9.1",
            "tsconfig-paths": "^4.2.0"
        }
    }, indent=2),

    "tsconfig.json": """{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": false,
    "noImplicitAny": false,
    "strictBindCallApply": false
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
""",

    "nest-cli.json": """{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
""",

    # ------------------------------------------------------------
    # src 主入口文件
    # ------------------------------------------------------------
    
    "src/main.ts": """/**
 * 应用入口文件
 * 负责启动NestJS应用，配置全局中间件和过滤器
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { Logger } from '@nestjs/common';
import * as express from 'express';
import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function bootstrap() {
  // 创建NestJS应用实例
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // 确保上传目录存在
  const uploadDir = path.join(process.cwd(), 'uploads', 'products');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    logger.log(`创建上传目录: ${uploadDir}`);
  }

  // 提供静态文件访问服务
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // 设置全局API前缀
  app.setGlobalPrefix('api');

  // 注册全局异常过滤器
  app.useGlobalFilters(new HttpExceptionFilter());

  // 启用CORS跨域支持
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  });

  // 启动服务器
  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`应用已启动: http://localhost:${port}`);
}

bootstrap();
""",

    "src/app.module.ts": """/**
 * 应用根模块
 * 导入所有功能模块，配置数据库连接
 */

import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryModule } from './modules/inventory/inventory.module';
import { CategoryModule } from './modules/category/category.module';
import { UploadModule } from './modules/upload/upload.module';
import { LoggerMiddleware } from './common/middlewares/logger.middleware';

@Module({
  imports: [
    // 配置模块 - 全局可用
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    
    // TypeORM数据库连接配置
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 3306),
        username: configService.get('DB_USERNAME', 'root'),
        password: configService.get('DB_PASSWORD', 'root123'),
        database: configService.get('DB_DATABASE', 'inventory'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true,        // 开发环境下自动同步数据库结构
        logging: true,             // 打印SQL日志
      }),
    }),
    
    // 业务模块
    InventoryModule,
    CategoryModule,
    UploadModule,
  ],
})
export class AppModule implements NestModule {
  // 配置全局中间件
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
""",

    # ------------------------------------------------------------
    # 公共模块 - 异常过滤器
    # ------------------------------------------------------------
    
    "src/common/filters/http-exception.filter.ts": """/**
 * HTTP异常过滤器
 * 统一处理所有HTTP异常，返回标准格式的错误响应
 */

import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // 构建统一的错误响应格式
    const errorResponse = {
      code: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message: typeof exceptionResponse === 'string' 
        ? exceptionResponse 
        : (exceptionResponse as any).message || exception.message,
    };

    response.status(status).json(errorResponse);
  }
}
""",

    # ------------------------------------------------------------
    # 公共模块 - 日志中间件
    # ------------------------------------------------------------
    
    "src/common/middlewares/logger.middleware.ts": """/**
 * HTTP请求日志中间件
 * 记录所有HTTP请求的日志信息
 */

import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl } = req;
    const userAgent = req.get('user-agent') || '';
    
    // 响应完成后记录日志
    res.on('finish', () => {
      const { statusCode } = res;
      const contentLength = res.get('content-length');
      
      this.logger.log(
        `${method} ${originalUrl} ${statusCode} ${contentLength} - ${userAgent}`
      );
    });

    next();
  }
}
""",

    # ------------------------------------------------------------
    # 分类模块 - 实体类
    # ------------------------------------------------------------
    
    "src/modules/category/entities/category.entity.ts": """/**
 * 分类实体类
 * 对应数据库中的 categories 表
 */

import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50, unique: true, nullable: false })
  name: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
""",

    # ------------------------------------------------------------
    # 分类模块 - DTO
    # ------------------------------------------------------------
    
    "src/modules/category/dto/create-category.dto.ts": """/**
 * 创建分类DTO
 * 用于验证创建分类时的请求数据
 */

import { IsString, MaxLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString({ message: '分类名称必须是字符串' })
  @MaxLength(50, { message: '分类名称不能超过50个字符' })
  name: string;
}
""",

    "src/modules/category/dto/update-category.dto.ts": """/**
 * 更新分类DTO
 * 用于验证更新分类时的请求数据
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
""",

    # ------------------------------------------------------------
    # 分类模块 - 服务层
    # ------------------------------------------------------------
    
    "src/modules/category/category.service.ts": """/**
 * 分类服务
 * 处理分类相关的业务逻辑
 */

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  /**
   * 获取所有分类
   * @returns 分类列表
   */
  async findAll(): Promise<Category[]> {
    return this.categoryRepository.find({
      order: { name: 'ASC' },
    });
  }

  /**
   * 根据ID获取单个分类
   * @param id 分类ID
   * @returns 分类信息
   */
  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`分类ID ${id} 不存在`);
    }
    return category;
  }

  /**
   * 创建新分类
   * @param createDto 创建分类的数据
   * @returns 创建的分类
   */
  async create(createDto: CreateCategoryDto): Promise<Category> {
    // 检查分类名称是否已存在
    const existing = await this.categoryRepository.findOne({
      where: { name: createDto.name },
    });
    if (existing) {
      throw new BadRequestException('分类名称已存在');
    }

    const category = this.categoryRepository.create(createDto);
    return this.categoryRepository.save(category);
  }

  /**
   * 更新分类
   * @param id 分类ID
   * @param updateDto 更新的数据
   * @returns 更新后的分类
   */
  async update(id: number, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    
    // 如果要更新名称，检查新名称是否已存在
    if (updateDto.name && updateDto.name !== category.name) {
      const existing = await this.categoryRepository.findOne({
        where: { name: updateDto.name },
      });
      if (existing) {
        throw new BadRequestException('分类名称已存在');
      }
    }

    Object.assign(category, updateDto);
    return this.categoryRepository.save(category);
  }

  /**
   * 删除分类
   * @param id 分类ID
   */
  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);
    
    // 检查是否有商品使用该分类（由数据库外键约束处理，这里捕获异常）
    try {
      await this.categoryRepository.remove(category);
    } catch (error) {
      throw new BadRequestException('无法删除：该分类下还有商品');
    }
  }
}
""",

    # ------------------------------------------------------------
    # 分类模块 - 控制器
    # ------------------------------------------------------------
    
    "src/modules/category/category.controller.ts": """/**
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
""",

    # ------------------------------------------------------------
    # 分类模块 - 模块定义
    # ------------------------------------------------------------
    
    "src/modules/category/category.module.ts": """/**
 * 分类模块
 * 组织分类相关的控制器、服务、实体
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { Category } from './entities/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Category])],
  controllers: [CategoryController],
  providers: [CategoryService],
  exports: [CategoryService],
})
export class CategoryModule {}
""",

    # ------------------------------------------------------------
    # 库存模块 - 实体类
    # ------------------------------------------------------------
    
    "src/modules/inventory/entities/inventory.entity.ts": """/**
 * 库存实体类
 * 对应数据库中的 inventory 表
 * 包含商品基本信息、库存数量、店铺ID数组等
 */

import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Category } from '../../category/entities/category.entity';

@Entity('inventory')
export class Inventory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50, unique: true, nullable: false })
  sku: string;

  @Column({ length: 200, nullable: false })
  name: string;

  @Column({ type: 'int', default: 0 })
  quantity: number;

  @Column({ name: 'safe_stock', type: 'int', default: 0 })
  safeStock: number;

  @Column({ name: 'cost_price', type: 'decimal', precision: 10, scale: 2, nullable: false, default: 0 })
  costPrice: number;

  @Column({ name: 'category_id', nullable: true })
  categoryId: number;

  // 关联分类表
  @ManyToOne(() => Category, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  /**
   * 店铺ID数组
   * 格式：["123123", "232323", "232321"]
   * shopIds[0] = 第一个店铺的ID
   * shopIds[1] = 第二个店铺的ID
   * shopIds[2] = 第三个店铺的ID
   */
  @Column({ name: 'shop_ids', type: 'json', nullable: true })
  shopIds: string[];

  @Column({ name: 'image_url', length: 500, nullable: true })
  imageUrl: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
""",

    # ------------------------------------------------------------
    # 库存模块 - DTO
    # ------------------------------------------------------------
    
    "src/modules/inventory/dto/create-inventory.dto.ts": """/**
 * 创建商品DTO
 * 用于验证创建商品时的请求数据
 */

import { IsString, IsNumber, IsOptional, Min, MaxLength, IsArray } from 'class-validator';

export class CreateInventoryDto {
  @IsString({ message: 'SKU必须是字符串' })
  @MaxLength(50, { message: 'SKU不能超过50个字符' })
  sku: string;

  @IsString({ message: '商品名称必须是字符串' })
  @MaxLength(200, { message: '商品名称不能超过200个字符' })
  name: string;

  @IsNumber({}, { message: '库存数量必须是数字' })
  @Min(0, { message: '库存数量不能小于0' })
  @IsOptional()
  quantity?: number;

  @IsNumber({}, { message: '安全库存必须是数字' })
  @Min(0, { message: '安全库存不能小于0' })
  @IsOptional()
  safeStock?: number;

  @IsNumber({}, { message: '成本价必须是数字' })
  @Min(0, { message: '成本价不能小于0' })
  @IsOptional()
  costPrice?: number;

  @IsNumber({}, { message: '分类ID必须是数字' })
  @IsOptional()
  categoryId?: number;

  @IsArray({ message: '店铺ID必须是数组' })
  @IsOptional()
  shopIds?: string[];

  @IsString({ message: '图片URL必须是字符串' })
  @IsOptional()
  @MaxLength(500, { message: '图片URL不能超过500个字符' })
  imageUrl?: string;
}
""",

    "src/modules/inventory/dto/update-inventory.dto.ts": """/**
 * 更新商品DTO
 * 所有字段都是可选的，支持部分更新
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreateInventoryDto } from './create-inventory.dto';

export class UpdateInventoryDto extends PartialType(CreateInventoryDto) {}
""",

    "src/modules/inventory/dto/deduct-inventory.dto.ts": """/**
 * 批量扣减库存DTO
 * 用于接收来自美团/饿了么等平台的订单数据，自动扣减库存
 */

import { IsNumber, IsArray, ValidateNested, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class DeductProductDto {
  @IsString({ message: '商品ID必须是字符串' })
  id: string;

  @IsNumber({}, { message: '商品数量必须是数字' })
  @Min(1, { message: '商品数量不能小于1' })
  quantity: number;
}

export class DeductOrderDto {
  @IsString({ message: '订单号必须是字符串' })
  orderId: string;

  @IsNumber({}, { message: '订单状态必须是数字' })
  status: number;

  @IsArray({ message: '商品列表必须是数组' })
  @ValidateNested({ each: true })
  @Type(() => DeductProductDto)
  products: DeductProductDto[];
}

export class DeductInventoryDto {
  /**
   * 店铺索引
   * 0 = 第一个店铺
   * 1 = 第二个店铺
   * 2 = 第三个店铺
   */
  @IsNumber({}, { message: '店铺索引必须是数字' })
  shopIndex: number;

  @IsArray({ message: '订单列表必须是数组' })
  @ValidateNested({ each: true })
  @Type(() => DeductOrderDto)
  orders: DeductOrderDto[];
}
""",

    # ------------------------------------------------------------
    # 库存模块 - 服务层
    # ------------------------------------------------------------
    
    "src/modules/inventory/inventory.service.ts": """/**
 * 库存服务
 * 处理商品库存相关的业务逻辑
 */

import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Like } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { DeductInventoryDto } from './dto/deduct-inventory.dto';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    @InjectRepository(Inventory)
    private inventoryRepository: Repository<Inventory>,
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

  /**
   * 批量扣减库存（根据店铺ID）
   * @param deductDto 扣减数据
   * @returns 处理结果统计
   */
  async deductStock(deductDto: DeductInventoryDto): Promise<any> {
    const { shopIndex, orders } = deductDto;
    const results = [];
    const errors = [];

    this.logger.log(`开始扣减库存: 店铺索引=${shopIndex}, 订单数=${orders.length}`);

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

      const orderResults = [];
      let hasError = false;

      for (const product of order.products) {
        try {
          // 根据店铺索引和ID查找商品
          const inventory = await this.findByShopId(shopIndex, product.id);

          if (!inventory) {
            const error = `未找到匹配的商品: 店铺索引=${shopIndex}, 店铺ID=${product.id}`;
            this.logger.warn(error);
            errors.push({
              orderId: order.orderId,
              productId: product.id,
              error,
            });
            hasError = true;
            continue;
          }

          // 扣减库存
          const adjustResult = await this.adjustStock(
            inventory.id,
            -product.quantity,
            order.orderId,
            `店铺${shopIndex}订单自动出库: ${order.orderId}`,
          );

          orderResults.push({
            productId: product.id,
            matchedSku: inventory.sku,
            matchedName: inventory.name,
            shopIndex,
            quantity: -product.quantity,
            beforeStock: adjustResult.before,
            afterStock: adjustResult.after,
            success: true,
          });

        } catch (error) {
          this.logger.error(`处理商品失败: ${error.message}`);
          errors.push({
            orderId: order.orderId,
            productId: product.id,
            error: error.message,
          });
          hasError = true;
        }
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
}
""",

    # ------------------------------------------------------------
    # 库存模块 - 控制器
    # ------------------------------------------------------------
    
    "src/modules/inventory/inventory.controller.ts": """/**
 * 库存控制器
 * 处理商品库存相关的HTTP请求
 */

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
import { DeductInventoryDto } from './dto/deduct-inventory.dto';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  /**
   * 获取商品列表
   * GET /api/inventory
   * @param name 商品名称模糊查询
   * @param categoryId 分类ID筛选
   * @param skip 跳过记录数
   * @param limit 返回数量
   */
  @Get()
  async findAll(
    @Query('name') name?: string,
    @Query('categoryId') categoryId?: string,
    @Query('skip') skip = 0,
    @Query('limit') limit = 100,
  ) {
    const items = await this.inventoryService.findAll(
      name,
      categoryId ? parseInt(categoryId) : undefined,
      +skip,
      +limit,
    );
    return {
      code: 200,
      data: items,
      message: '获取成功',
    };
  }

  /**
   * 获取低库存商品
   * GET /api/inventory/alert
   * @param categoryId 分类ID筛选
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
  @Get(':id')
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
  @Patch(':id')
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
   * DELETE /api/inventory/:id
   */
  @Delete(':id')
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
   * @param change 调整数量（正数入库，负数出库）
   * @param remark 调整备注
   */
  @Post(':id/adjust')
  async adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @Query('change') change: string,
    @Query('remark') remark = '',
  ) {
    const result = await this.inventoryService.adjustStock(
      id,
      parseInt(change),
      'manual',
      remark,
    );
    return {
      code: 200,
      data: result,
      message: '库存调整成功',
    };
  }

  /**
   * 批量扣减库存（核心接口，用于自动化扣减）
   * POST /api/inventory/deduct
   * @param deductDto 扣减数据
   */
  @Post('deduct')
  async deductStock(@Body() deductDto: DeductInventoryDto) {
    const result = await this.inventoryService.deductStock(deductDto);
    return {
      code: 200,
      data: result,
      message: '批量扣减完成',
    };
  }
}
""",

    # ------------------------------------------------------------
    # 库存模块 - 模块定义
    # ------------------------------------------------------------
    
    "src/modules/inventory/inventory.module.ts": """/**
 * 库存模块
 * 组织商品库存相关的控制器、服务、实体
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { Inventory } from './entities/inventory.entity';
import { CategoryModule } from '../category/category.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Inventory]),
    CategoryModule,  // 引入分类模块以使用分类服务
  ],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
""",

    # ------------------------------------------------------------
    # 上传模块
    # ------------------------------------------------------------
    
    "src/modules/upload/upload.module.ts": """/**
 * 上传模块
 * 处理文件上传
 */

import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';

@Module({
  controllers: [UploadController],
})
export class UploadModule {}
""",

    "src/modules/upload/upload.controller.ts": """/**
 * 上传控制器
 * 处理图片上传请求
 */

import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';

@Controller('upload')
export class UploadController {
  constructor() {
    // 确保上传目录存在
    const uploadDir = './uploads/products';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
  }

  /**
   * 上传图片
   * POST /api/upload/image
   * @param file 上传的文件（multipart/form-data）
   * @returns 图片访问URL
   */
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/products',
        filename: (req, file, callback) => {
          // 生成唯一文件名
          const uniqueName = uuidv4() + extname(file.originalname);
          callback(null, uniqueName);
        },
      }),
      // 只允许上传图片文件
      fileFilter: (req, file, callback) => {
        if (!file.originalname.match(/\\.(jpg|jpeg|png|gif|webp)$/)) {
          return callback(new Error('只允许上传图片文件'), false);
        }
        callback(null, true);
      },
      // 限制文件大小5MB
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async uploadImage(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }

    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const imageUrl = `${baseUrl}/uploads/products/${file.filename}`;

    return {
      code: 200,
      data: {
        filename: file.filename,
        originalname: file.originalname,
        url: imageUrl,
      },
      message: '上传成功',
    };
  }
}
""",

    # ------------------------------------------------------------
    # 数据库迁移脚本
    # ------------------------------------------------------------
    
    "database-migration.sql": """-- 创建数据库
CREATE DATABASE IF NOT EXISTS inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inventory;

-- 创建分类表
CREATE TABLE IF NOT EXISTS `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建库存表
CREATE TABLE IF NOT EXISTS `inventory` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sku` varchar(50) NOT NULL,
  `name` varchar(200) NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `safe_stock` int NOT NULL DEFAULT '0',
  `cost_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `category_id` int DEFAULT NULL,
  `shop_ids` json DEFAULT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku` (`sku`),
  KEY `idx_category` (`category_id`),
  CONSTRAINT `fk_inventory_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入示例分类数据
INSERT INTO `categories` (`name`) VALUES
('跳蛋'),
('震动棒'),
('倒模'),
('飞机杯'),
('避孕套'),
('情趣衣服');

-- 插入示例商品数据
INSERT INTO `inventory` (`sku`, `name`, `quantity`, `safe_stock`, `cost_price`, `category_id`, `shop_ids`, `image_url`) VALUES
('TD001', '极乐无线静音跳蛋', 150, 20, 68.00, 1, '["37068515094", "SHOP2_001", "67890"]', '/uploads/products/td001.jpg'),
('TD002', '情侣远程APP遥控跳蛋', 80, 15, 128.00, 1, '["37068515095", "SHOP2_002", "67891"]', '/uploads/products/td002.jpg'),
('ZDB001', 'G点精准震动棒', 100, 15, 158.00, 2, '["37068515096", "SHOP2_003", "67892"]', '/uploads/products/zdb001.jpg'),
('FJB001', '便携式口袋飞机杯', 200, 30, 39.00, 4, '["37068515097", "SHOP2_004", "67893"]', '/uploads/products/fjb001.jpg'),
('BYT001', '003超薄零感避孕套', 500, 100, 29.90, 5, '["37068515098", "SHOP2_005", "67894"]', '/uploads/products/byt001.jpg'),
('QQYF001', '性感护士服套装', 80, 15, 89.00, 6, '["37068515099", "SHOP2_006", "67895"]', '/uploads/products/qqyf001.jpg');

-- 验证数据
SELECT '分类表数据' AS '表名', COUNT(*) AS '记录数' FROM categories
UNION ALL
SELECT '库存表数据', COUNT(*) FROM inventory;
""",
}


def create_directory(path):
    """创建目录函数
    Args:
        path: 要创建的目录路径
    """
    if not os.path.exists(path):
        os.makedirs(path)
        print(f"创建目录: {path}")


def write_file(filepath, content):
    """写入文件函数
    Args:
        filepath: 文件路径（相对项目根目录）
        content: 文件内容
    """
    full_path = os.path.join(BASE_DIR, filepath)
    directory = os.path.dirname(full_path)

    # 确保目录存在
    create_directory(directory)

    # 写入文件（使用UTF-8编码）
    with open(full_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"写入文件: {filepath}")


def main():
    """主函数"""
    print("=" * 60)
    print("精简版库存管理系统 - 后端项目生成脚本")
    print("版本: 1.0.0")
    print("=" * 60)

    # 检查项目目录是否已存在
    if os.path.exists(BASE_DIR):
        response = input(f"目录 {BASE_DIR} 已存在，是否覆盖？(y/n): ")
        if response.lower() != 'y':
            print("已取消")
            return
        shutil.rmtree(BASE_DIR)

    # 创建项目根目录
    os.makedirs(BASE_DIR)
    print(f"创建项目根目录: {BASE_DIR}")

    # 写入所有文件
    print("\n开始生成代码文件...")
    print("-" * 40)
    
    file_count = 0
    for filepath, content in files.items():
        write_file(filepath, content)
        file_count += 1

    # 创建上传目录
    upload_dir = os.path.join(BASE_DIR, 'uploads', 'products')
    create_directory(upload_dir)

    print("-" * 40)
    print(f"✅ 代码生成完成！共生成 {file_count} 个文件")
    print("=" * 60)
    
    # 显示后续步骤
    print("\n📋 后续步骤:")
    print("-" * 30)
    print("1. 进入项目目录:")
    print(f"   cd {BASE_DIR}")
    print("2. 安装依赖:")
    print("   npm install")
    print("3. 安装类型定义:")
    print("   npm install -D @types/multer")
    print("4. 创建数据库:")
    print("   mysql -u root -p -e \"CREATE DATABASE inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\"")
    print("5. 执行数据库迁移:")
    print(f"   mysql -u root -p inventory < database-migration.sql")
    print("6. 启动项目:")
    print("   npm run start:dev")
    
    print("\n🌐 访问地址:")
    print("   http://localhost:3000/api")
    
    print("\n📋 接口列表:")
    print("   GET    /api/inventory          - 获取商品列表")
    print("   GET    /api/inventory/alert    - 获取低库存商品")
    print("   GET    /api/inventory/:id      - 获取单个商品")
    print("   POST   /api/inventory          - 创建商品")
    print("   PATCH  /api/inventory/:id      - 更新商品")
    print("   DELETE /api/inventory/:id      - 删除商品")
    print("   POST   /api/inventory/:id/adjust - 手动调整库存")
    print("   POST   /api/inventory/deduct   - 批量扣减库存（核心接口）")
    print("   GET    /api/categories         - 获取分类列表")
    print("   POST   /api/categories         - 创建分类")
    print("   PATCH  /api/categories/:id     - 更新分类")
    print("   DELETE /api/categories/:id     - 删除分类")
    print("   POST   /api/upload/image       - 上传图片")
    print("=" * 60)


if __name__ == "__main__":
    main()