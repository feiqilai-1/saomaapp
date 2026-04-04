/**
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
import { OrderModule } from './modules/order/order.module';
import { CommonModule } from './common/common.module';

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
    CommonModule,  // 导入公共模块
    // 业务模块
    OrderModule,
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
