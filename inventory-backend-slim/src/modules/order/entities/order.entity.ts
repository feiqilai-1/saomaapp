import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('orders')
@Index(['orderId', 'shopIndex'], { unique: true })
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', length: 100, nullable: false })
  orderId: string;

  @Column({ name: 'shop_index', nullable: false })
  shopIndex: number;

  @Column({ name: 'shop_name', length: 50, nullable: true })
  shopName: string;

  @Column({ name: 'day_seq', nullable: false, default: 0 })
  daySeq: number;

  @Column({ name: 'order_time', type: 'bigint', nullable: false })
  orderTime: number;

  @Column({ name: 'order_time_fmt', length: 20, nullable: true })
  orderTimeFmt: string;

  @Column({ name: 'customer_pay', type: 'decimal', precision: 10, scale: 2, default: 0 })
  customerPay: number;

  @Column({ name: 'platform_commission', type: 'decimal', precision: 10, scale: 2, default: 0 })
  platformCommission: number;

  @Column({ name: 'actual_amount', type: 'decimal', precision: 10, scale: 2, default: 0 })
  actualAmount: number;

  @Column({ name: 'order_status', nullable: false })
  orderStatus: number;

  @Column({ type: 'json', nullable: true })
  orderData: any;

  @Column({ name: 'is_cancelled', default: false })
  isCancelled: boolean;

  // 新增：订单标记字段
  @Column({ name: 'exempt_flag', default: 0 })
  exemptFlag: number; // 0-正常, 1-刷单, 2-退单

  @Column({ name: 'cancelled_at', type: 'datetime', nullable: true })
  cancelledAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}