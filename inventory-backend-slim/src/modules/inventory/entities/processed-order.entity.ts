import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('processed_orders')
@Index(['orderId', 'shopIndex'], { unique: true })
export class ProcessedOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', length: 100, nullable: false })
  orderId: string;

  @Column({ name: 'shop_index', nullable: false })
  shopIndex: number;

  @CreateDateColumn({ name: 'processed_at', type: 'datetime' })
  processedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}