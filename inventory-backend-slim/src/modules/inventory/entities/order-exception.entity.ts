import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum ExceptionStatus {
  PENDING = 0,    // 待处理
  PROCESSED = 1,  // 已处理
  IGNORED = 2,    // 已忽略
}

export enum ErrorType {
  NOT_FOUND = 'not_found',
  STOCK_ERROR = 'stock_error',
  OTHER = 'other',
}

@Entity('order_exceptions')
@Index(['status', 'createdAt'])
export class OrderException {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', length: 100, nullable: false })
  orderId: string;

  @Column({ name: 'shop_index', nullable: false })
  shopIndex: number;

  @Column({ name: 'product_id', length: 100, nullable: false })
  productId: string;

  @Column({ name: 'product_name', length: 500, nullable: true })
  productName: string;

  @Column({ nullable: false })
  quantity: number;

  @Column({ type: 'tinyint', default: ExceptionStatus.PENDING })
  status: ExceptionStatus;

  @Column({ name: 'error_type', length: 50, nullable: false })
  errorType: ErrorType;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @Column({ name: 'matched_sku', length: 50, nullable: true })
  matchedSku: string;

  @Column({ name: 'matched_name', length: 500, nullable: true })
  matchedName: string;

  @Column({ type: 'text', nullable: true })
  remark: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;

  @Column({ name: 'processed_at', type: 'datetime', nullable: true })
  processedAt: Date;
}