import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { DeductionLog } from '../entities/deduction-log.entity';
import { OrderException } from '../entities/order-exception.entity';
import * as dayjs from 'dayjs';

@Injectable()
export class LogCleanupTask {
  private readonly logger = new Logger(LogCleanupTask.name);

  constructor(
    @InjectRepository(DeductionLog)
    private deductionLogRepository: Repository<DeductionLog>,
    @InjectRepository(OrderException)
    private exceptionRepository: Repository<OrderException>,
  ) {}

  /**
   * 每天凌晨3点执行清理任务
   * 1. 删除14天前的扣减日志
   * 2. 删除30天前已处理的异常记录（可选）
   */
  @Cron('0 3 * * *') // 每天凌晨3点
  async cleanOldLogs() {
    this.logger.log('开始清理过期日志...');

    // 1. 清理14天前的扣减日志
    const logCutoffDate = dayjs().subtract(14, 'day').format('YYYY-MM-DD');
    try {
      const logResult = await this.deductionLogRepository
        .createQueryBuilder()
        .delete()
        .from(DeductionLog)
        .where('deduct_date < :cutoffDate', { cutoffDate: logCutoffDate })
        .execute();

      this.logger.log(`扣减日志清理完成，删除 ${logResult.affected || 0} 条`);
    } catch (error) {
      this.logger.error(`扣减日志清理失败: ${error.message}`);
    }

    // 2. 清理30天前已处理的异常记录（可选）
    const exceptionCutoffDate = dayjs().subtract(30, 'day').format('YYYY-MM-DD');
    try {
      const exceptionResult = await this.exceptionRepository
        .createQueryBuilder()
        .delete()
        .from(OrderException)
        .where('status != 0') // 只清理已处理的
        .andWhere('created_at < :cutoffDate', { 
          cutoffDate: exceptionCutoffDate 
        })
        .execute();

      this.logger.log(`异常记录清理完成，删除 ${exceptionResult.affected || 0} 条`);
    } catch (error) {
      this.logger.error(`异常记录清理失败: ${error.message}`);
    }
  }
}