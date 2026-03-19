import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('deduction_logs')
@Index(['orderId', 'deductDate'])
export class DeductionLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', length: 100, nullable: false })
  orderId: string;

  @Column({ name: 'shop_index', nullable: false })
  shopIndex: number;

  @Column({ name: 'product_id', length: 100, nullable: false })
  productId: string;

  @Column({ name: 'matched_sku', length: 50, nullable: true })
  matchedSku: string;

  @Column({ name: 'matched_name', length: 500, nullable: true })
  matchedName: string;

  @Column({ nullable: false })
  quantity: number;

  @Column({ name: 'before_stock', nullable: true })
  beforeStock: number;

  @Column({ name: 'after_stock', nullable: true })
  afterStock: number;

  @Column({ type: 'tinyint', default: 1 })
  status: number; // 1-成功, 0-失败

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @CreateDateColumn({ name: 'deduct_time', type: 'datetime' })
  deductTime: Date;

  @Column({ name: 'deduct_date', type: 'date', generatedType: 'VIRTUAL', asExpression: 'DATE(deduct_time)' })
  deductDate: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}