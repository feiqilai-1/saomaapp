import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('order_products')
@Index(['orderId', 'shopIndex'])
export class OrderProduct {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', length: 100, nullable: false })
  orderId: string;

  @Column({ name: 'shop_index', nullable: false })
  shopIndex: number;

  @Column({ name: 'product_id', length: 100, nullable: false })
  productId: string;

  @Column({ name: 'product_name', length: 500, nullable: false })
  productName: string;

  @Column({ nullable: false })
  quantity: number;

  @Column({ name: 'matched_sku', length: 50, nullable: true })
  matchedSku: string;

  @Column({ name: 'matched_name', length: 500, nullable: true })
  matchedName: string;

  @Column({ name: 'deduction_status', type: 'tinyint', nullable: true })
  deductionStatus: number; // 1-成功, 0-失败

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @Column({ name: 'is_cancelled', default: false })
  isCancelled: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}