/**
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
import { ValidationPipe, BadRequestException } from '@nestjs/common';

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
  // app.useGlobalFilters(new HttpExceptionFilter());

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
