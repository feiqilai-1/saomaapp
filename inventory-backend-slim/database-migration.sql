-- ==================== 1. 创建数据库（如果不存在） ====================
CREATE DATABASE IF NOT EXISTS inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inventory;

-- ==================== 2. 订单主表 ====================
CREATE TABLE IF NOT EXISTS `orders` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `order_id` varchar(100) NOT NULL COMMENT '美团订单号',
  `shop_index` int NOT NULL COMMENT '店铺索引(0,1,2...)',
  `shop_name` varchar(50) DEFAULT NULL COMMENT '店铺名称',
  `day_seq` int NOT NULL DEFAULT '0' COMMENT '当天订单编号',
  `order_time` bigint NOT NULL COMMENT '订单发起时间戳',
  `order_time_fmt` varchar(20) DEFAULT NULL COMMENT '格式化时间(HH:mm)',
  `customer_pay` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '顾客实际支付',
  `platform_commission` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '平台佣金',
  `actual_amount` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '实际到账金额',
  `order_status` int NOT NULL COMMENT '订单状态(8=已完成)',
  `order_data` json DEFAULT NULL COMMENT '原始订单JSON',
  `is_cancelled` tinyint NOT NULL DEFAULT '0' COMMENT '是否已撤销:0-否,1-是',
  `cancelled_at` datetime DEFAULT NULL COMMENT '撤销时间',
  `cancelled_by` varchar(50) DEFAULT NULL COMMENT '撤销人',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '记录创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '记录更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_order_shop` (`order_id`, `shop_index`),
  KEY `idx_shop_index` (`shop_index`),
  KEY `idx_day_seq` (`day_seq`),
  KEY `idx_order_time` (`order_time`),
  KEY `idx_is_cancelled` (`is_cancelled`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单主表';

-- ==================== 3. 订单商品明细表 ====================
CREATE TABLE IF NOT EXISTS `order_products` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `order_id` varchar(100) NOT NULL COMMENT '关联订单号',
  `shop_index` int NOT NULL COMMENT '店铺索引',
  `product_id` varchar(100) NOT NULL COMMENT '平台商品ID',
  `product_name` varchar(500) NOT NULL COMMENT '商品名称',
  `quantity` int NOT NULL COMMENT '数量',
  `matched_sku` varchar(50) DEFAULT NULL COMMENT '匹配的本地SKU',
  `matched_name` varchar(500) DEFAULT NULL COMMENT '匹配的商品名称',
  `deduction_status` tinyint DEFAULT NULL COMMENT '扣减状态:1-成功,0-失败',
  `error_message` text COMMENT '失败原因',
  `is_cancelled` tinyint NOT NULL DEFAULT '0' COMMENT '是否已撤销',
  `cancelled_at` datetime DEFAULT NULL COMMENT '撤销时间',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_order_id` (`order_id`, `shop_index`),
  KEY `idx_deduction_status` (`deduction_status`),
  KEY `idx_is_cancelled` (`is_cancelled`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单商品明细表';

-- ==================== 4. 店铺配置表（可选，用于管理多店铺） ====================
CREATE TABLE IF NOT EXISTS `shops` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `shop_index` int NOT NULL COMMENT '店铺索引(0,1,2...)',
  `shop_name` varchar(50) NOT NULL COMMENT '店铺名称',
  `shop_code` varchar(50) DEFAULT NULL COMMENT '店铺代码',
  `is_active` tinyint NOT NULL DEFAULT '1' COMMENT '是否启用:1-启用,0-禁用',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_shop_index` (`shop_index`),
  KEY `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺配置表';



-- 查看订单统计
SELECT 
  s.shop_name,
  COUNT(o.id) AS '订单数',
  SUM(o.customer_pay) AS '总实付',
  SUM(o.platform_commission) AS '总佣金',
  SUM(o.actual_amount) AS '总到账',
  SUM(CASE WHEN o.is_cancelled = 0 THEN 1 ELSE 0 END) AS '未撤销订单',
  SUM(CASE WHEN o.is_cancelled = 1 THEN 1 ELSE 0 END) AS '已撤销订单'
FROM orders o
LEFT JOIN shops s ON o.shop_index = s.shop_index
GROUP BY o.shop_index, s.shop_name;