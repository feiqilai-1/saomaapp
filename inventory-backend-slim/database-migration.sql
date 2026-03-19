-- ==================== 1. 创建数据库 ====================
CREATE DATABASE IF NOT EXISTS inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inventory;

-- ==================== 2. 现有表结构 ====================

-- 创建分类表（你原有的）
CREATE TABLE IF NOT EXISTS `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建库存表（你原有的，包含新增的locatorCode字段）
CREATE TABLE IF NOT EXISTS `inventory` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sku` varchar(50) NOT NULL,
  `name` varchar(500) NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `safe_stock` int NOT NULL DEFAULT '0',
  `cost_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `category_id` int DEFAULT NULL,
  `shop_ids` json DEFAULT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `locatorCode` varchar(255),  -- 你新增的货架码字段
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku` (`sku`),
  KEY `idx_category` (`category_id`),
  KEY `idx_locatorCode` (`locatorCode`),  -- 为货架码添加索引
  CONSTRAINT `fk_inventory_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================== 3. 新增功能表 ====================

-- 3.1 已处理订单表（防重复）
CREATE TABLE IF NOT EXISTS `processed_orders` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `order_id` varchar(100) NOT NULL COMMENT '原始订单号',
  `shop_index` int NOT NULL COMMENT '店铺索引(0,1,2...)',
  `processed_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '处理时间',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_order_shop` (`order_id`, `shop_index`),
  KEY `idx_processed_at` (`processed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='已处理订单记录（防重复）';

-- 3.2 异常订单项表
CREATE TABLE IF NOT EXISTS `order_exceptions` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `order_id` varchar(100) NOT NULL COMMENT '原始订单号',
  `shop_index` int NOT NULL COMMENT '店铺索引',
  `product_id` varchar(100) NOT NULL COMMENT '商品ID（来自平台）',
  `product_name` varchar(500) DEFAULT NULL COMMENT '商品名称（冗余）',
  `quantity` int NOT NULL COMMENT '需要扣减的数量',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '状态:0-待处理,1-已处理,2-已忽略',
  `error_type` varchar(50) NOT NULL COMMENT '错误类型: not_found, stock_error, other',
  `error_message` text COMMENT '错误详情',
  `matched_sku` varchar(50) DEFAULT NULL COMMENT '匹配的本地SKU（处理后）',
  `matched_name` varchar(500) DEFAULT NULL COMMENT '匹配的商品名称',
  `remark` text COMMENT '处理备注',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '异常发生时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后更新时间',
  `processed_at` datetime DEFAULT NULL COMMENT '处理时间',
  PRIMARY KEY (`id`),
  KEY `idx_status` (`status`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_order_id` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单异常处理记录';

-- 3.3 自动扣减日志表
CREATE TABLE IF NOT EXISTS `deduction_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `order_id` varchar(100) NOT NULL COMMENT '原始订单号',
  `shop_index` int NOT NULL COMMENT '店铺索引(0,1,2...)',
  `product_id` varchar(100) NOT NULL COMMENT '商品ID（来自平台）',
  `matched_sku` varchar(50) DEFAULT NULL COMMENT '匹配的本地SKU',
  `matched_name` varchar(500) DEFAULT NULL COMMENT '匹配的商品名称',
  `quantity` int NOT NULL COMMENT '扣减数量',
  `before_stock` int DEFAULT NULL COMMENT '扣减前库存',
  `after_stock` int DEFAULT NULL COMMENT '扣减后库存',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '状态:1-成功,0-失败',
  `error_message` text COMMENT '失败原因（如果失败）',
  `deduct_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '扣减时间',
  `deduct_date` date GENERATED ALWAYS AS (DATE(`deduct_time`)) VIRTUAL COMMENT '扣减日期（用于快速筛选和清理）',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_id` (`order_id`),
  KEY `idx_deduct_date` (`deduct_date`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='自动扣减库存日志表';