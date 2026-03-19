/**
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
