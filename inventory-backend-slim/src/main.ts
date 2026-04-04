/**
 * 应用入口文件
 * 负责启动NestJS应用，配置全局中间件和过滤器
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
// import { HttpExceptionFilter } from './common/filters/http-exception.filter';
// import { Logger } from '@nestjs/common';
import * as express from 'express';
import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
import { ValidationPipe, BadRequestException } from '@nestjs/common';



import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // 获取状态码
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // 构建详细的错误响应
    const errorResponse = this.buildDetailedErrorResponse(exception, request);

    // 记录错误日志
    this.logError(exception, request);

    // 返回响应
    response.status(status).json(errorResponse);
  }

  private buildDetailedErrorResponse(exception: unknown, request: Request): any {
    const isProduction = process.env.NODE_ENV === 'production';
    
    // 基础错误信息
    const errorResponse: any = {
      statusCode: exception instanceof HttpException 
        ? exception.getStatus() 
        : HttpStatus.INTERNAL_SERVER_ERROR,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
    };

    // 处理验证错误（特别处理）
    if (exception instanceof BadRequestException) {
      const exceptionResponse = exception.getResponse() as any;
      
      // 处理验证管道错误
      if (exceptionResponse.message && Array.isArray(exceptionResponse.message)) {
        // 这是 ValidationPipe 的错误
        const validationErrors = exceptionResponse.message;
        
        errorResponse.message = '请求参数验证失败';
        errorResponse.error = 'Validation Failed';
        
        // 格式化的验证错误详情
        errorResponse.validationErrors = this.formatValidationErrors(validationErrors);
        
        // 添加友好的错误提示
        errorResponse.userMessage = this.getUserFriendlyMessage(validationErrors);
        
        // 字段级别的错误映射
        errorResponse.fields = this.mapErrorsToFields(validationErrors);
      } else {
        // 其他类型的 BadRequest
        errorResponse.message = exceptionResponse.message || '请求格式错误';
        errorResponse.error = exceptionResponse.error || 'Bad Request';
      }
    } 
    // 处理其他 HTTP 异常
    else if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        errorResponse.message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        Object.assign(errorResponse, exceptionResponse);
      }
    } 
    // 处理系统错误
    else {
      errorResponse.message = '服务器内部错误';
      
      if (!isProduction) {
        errorResponse.error = String(exception);
      }
    }

    // 开发环境添加调试信息
    if (!isProduction) {
      this.addDebugInfo(errorResponse, exception, request);
    }

    return errorResponse;
  }

  /**
   * 格式化验证错误信息，使其更易读
   */
  private formatValidationErrors(errors: string[]): any[] {
    return errors.map(error => {
      // 解析常见的验证错误信息
      const parsed = this.parseValidationError(error);
      return {
        original: error,
        parsed: parsed.message,
        field: parsed.field,
        rule: parsed.rule,
        expected: parsed.expected,
        received: parsed.received,
      };
    });
  }

  /**
   * 解析单个验证错误信息
   */
  private parseValidationError(error: string): {
    message: string;
    field?: string;
    rule?: string;
    expected?: string;
    received?: string;
  } {
    // 处理 "Validation failed (numeric string is expected)"
    if (error.includes('numeric string is expected')) {
      return {
        message: '请输入有效的数字',
        field: this.extractFieldName(error),
        rule: 'numeric',
        expected: '数字（如：123.45）',
        received: '非数字字符',
      };
    }
    
    // 处理邮箱验证
    if (error.includes('email')) {
      return {
        message: '请输入有效的邮箱地址',
        field: this.extractFieldName(error),
        rule: 'email',
        expected: 'example@domain.com',
        received: '无效的邮箱格式',
      };
    }
    
    // 处理字符串长度
    if (error.includes('length') || error.includes('longer') || error.includes('shorter')) {
      const match = error.match(/(\d+)/);
      return {
        message: this.getLengthErrorMessage(error, match ? match[1] : undefined),
        field: this.extractFieldName(error),
        rule: 'length',
        expected: match ? `${match[1]}个字符` : '指定长度',
        received: '长度不符合要求',
      };
    }
    
    // 处理必填字段
    if (error.includes('should not be empty') || error.includes('required')) {
      return {
        message: '该字段不能为空',
        field: this.extractFieldName(error),
        rule: 'required',
        expected: '有值',
        received: '空值',
      };
    }
    
    // 默认返回
    return {
      message: error,
      field: this.extractFieldName(error),
    };
  }

  /**
   * 从错误信息中提取字段名
   */
  private extractFieldName(error: string): string | undefined {
    // 尝试匹配常见的字段名模式
    const patterns = [
      /property (\w+)/,
      /field (\w+)/,
      /(\w+) should/,
      /(\w+) must/,
      /(\w+) is/,
    ];
    
    for (const pattern of patterns) {
      const match = error.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return undefined;
  }

  /**
   * 获取用户友好的错误消息
   */
  private getUserFriendlyMessage(errors: string[]): string {
    if (errors.length === 0) return '请求参数验证失败';
    
    // 如果有字段级别的错误，生成友好的汇总信息
    const fieldErrors = errors.map(error => {
      if (error.includes('numeric string is expected')) {
        return '数字格式错误';
      }
      if (error.includes('email')) {
        return '邮箱格式错误';
      }
      if (error.includes('should not be empty')) {
        return '存在必填字段未填写';
      }
      return null;
    }).filter(Boolean);
    
    if (fieldErrors.length > 0) {
      const uniqueErrors = [...new Set(fieldErrors)];
      if (uniqueErrors.length === 1) {
        return uniqueErrors[0];
      }
      return `验证失败: ${uniqueErrors.join('; ')}`;
    }
    
    return '输入数据格式有误，请检查后重试';
  }

  /**
   * 将错误映射到字段
   */
  private mapErrorsToFields(errors: string[]): Record<string, string[]> {
    const fieldMap: Record<string, string[]> = {};
    
    errors.forEach(error => {
      const field = this.extractFieldName(error) || 'unknown';
      if (!fieldMap[field]) {
        fieldMap[field] = [];
      }
      
      // 转换为用户友好的消息
      const parsed = this.parseValidationError(error);
      fieldMap[field].push(parsed.message);
    });
    
    return fieldMap;
  }

  /**
   * 获取长度验证的错误信息
   */
  private getLengthErrorMessage(error: string, length?: string): string {
    if (error.includes('longer than') || error.includes('minimum')) {
      return length ? `至少需要 ${length} 个字符` : '字符数太少';
    }
    if (error.includes('shorter than') || error.includes('maximum')) {
      return length ? `不能超过 ${length} 个字符` : '字符数太多';
    }
    return '字符长度不符合要求';
  }

  private addDebugInfo(errorResponse: any, exception: unknown, request: Request) {
    // 添加堆栈信息
    if (exception instanceof Error) {
      errorResponse.stack = exception.stack;
      errorResponse.name = exception.name;
    }

    // 添加请求详情（脱敏后）
    errorResponse.debug = {
      query: request.query,
      params: request.params,
      body: this.sanitizeBody(request.body),
      headers: this.sanitizeHeaders(request.headers),
      ip: request.ip,
    };
  }

  private sanitizeBody(body: any): any {
    if (!body) return body;
    
    const sanitized = JSON.parse(JSON.stringify(body));
    const sensitiveFields = ['password', 'creditCard', 'ssn', 'token', 'secret'];
    
    const maskSensitive = (obj: any) => {
      if (!obj || typeof obj !== 'object') return;
      
      Object.keys(obj).forEach(key => {
        if (sensitiveFields.includes(key.toLowerCase())) {
          obj[key] = '***REDACTED***';
        } else if (typeof obj[key] === 'object') {
          maskSensitive(obj[key]);
        }
      });
    };
    
    maskSensitive(sanitized);
    return sanitized;
  }

  private sanitizeHeaders(headers: any): any {
    const sanitized = { ...headers };
    const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
    
    sensitiveHeaders.forEach(header => {
      if (sanitized[header]) {
        sanitized[header] = '***REDACTED***';
      }
    });
    
    return sanitized;
  }

  private logError(exception: unknown, request: Request) {
    const errorLog = {
      timestamp: new Date().toISOString(),
      method: request.method,
      url: request.url,
      ip: request.ip,
      userId: (request as any).user?.id || 'anonymous',
      error: exception instanceof Error ? {
        name: exception.name,
        message: exception.message,
        stack: exception.stack,
      } : String(exception),
    };

    if (exception instanceof HttpException && exception.getStatus() < 500) {
      this.logger.warn(JSON.stringify(errorLog, null, 2));
    } else {
      this.logger.error(JSON.stringify(errorLog, null, 2));
    }
  }
}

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
  // 配置静态文件服务 - 将前端dist目录挂载到根路径
  app.use('/', express.static(path.join(__dirname, '../public')));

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
