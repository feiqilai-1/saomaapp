/**
 * 库存实体类
 * 对应数据库中的 inventory 表
 * 包含商品基本信息、库存数量、店铺ID数组等
 */

import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Category } from '../../category/entities/category.entity';

@Entity('inventory')
export class Inventory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50, unique: true, nullable: false })
  sku: string;

  @Column({ length: 200, nullable: false })
  name: string;

  @Column({ type: 'int', default: 0 })
  quantity: number;

  @Column({ name: 'safe_stock', type: 'int', default: 0 })
  safeStock: number;

  @Column({ name: 'cost_price', type: 'decimal', precision: 10, scale: 2, nullable: false, default: 0 })
  costPrice: number;

  @Column({ name: 'category_id', nullable: true })
  categoryId: number;

  // 关联分类表
  @ManyToOne(() => Category, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  /**
   * 店铺ID数组
   * 格式：["123123", "232323", "232321"]
   * shopIds[0] = 第一个店铺的ID
   * shopIds[1] = 第二个店铺的ID
   * shopIds[2] = 第三个店铺的ID
   */
  @Column({ name: 'shop_ids', type: 'json', nullable: true })
  shopIds: string[];

  @Column({ name: 'image_url', length: 500, nullable: true })
  imageUrl: string;

  @Column({ name: 'locator_code', length: 255, nullable: true })
  locatorCode: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
