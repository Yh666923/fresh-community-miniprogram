CREATE TABLE IF NOT EXISTS `user` (
  `id` INT PRIMARY KEY,
  `username` VARCHAR(64),
  `password` VARCHAR(128),
  `role` VARCHAR(20) DEFAULT 'user',
  `openid` VARCHAR(128),
  `nickname` VARCHAR(128),
  `avatar_url` VARCHAR(255),
  `phone` VARCHAR(32),
  `gender` INT DEFAULT 0,
  `birthday` VARCHAR(20),
  `claimed_coupons` LONGTEXT,
  `used_coupons` LONGTEXT
);
CREATE TABLE IF NOT EXISTS `goods` (
  `id` INT PRIMARY KEY,
  `name` VARCHAR(128),
  `category` VARCHAR(32),
  `price` DECIMAL(10,2),
  `original_price` DECIMAL(10,2),
  `stock` INT,
  `emoji` VARCHAR(16),
  `unit` VARCHAR(64),
  `origin` VARCHAR(128),
  `tag` VARCHAR(64),
  `description` TEXT,
  `is_recommend` INT DEFAULT 0,
  `sales` INT DEFAULT 0,
  `image` VARCHAR(255),
  `skus` LONGTEXT
);
CREATE TABLE IF NOT EXISTS `cart` (
  `id` INT PRIMARY KEY,
  `user_id` INT,
  `goods_id` INT,
  `spec` VARCHAR(64),
  `price` DECIMAL(10,2),
  `quantity` INT,
  `selected` INT DEFAULT 1
);
CREATE TABLE IF NOT EXISTS `order` (
  `id` INT PRIMARY KEY,
  `user_id` INT,
  `order_no` VARCHAR(64),
  `total_amount` DECIMAL(10,2),
  `status` VARCHAR(32),
  `remark` VARCHAR(255),
  `delivery_time` VARCHAR(32),
  `coupon_amount` DECIMAL(10,2),
  `address_snapshot` LONGTEXT,
  `cancel_reason` VARCHAR(255),
  `aftersale` LONGTEXT,
  `created_at` DATETIME
);
CREATE TABLE IF NOT EXISTS `order_item` (
  `id` INT PRIMARY KEY,
  `order_no` VARCHAR(64),
  `goods_id` INT,
  `goods_name` VARCHAR(128),
  `image` VARCHAR(255),
  `emoji` VARCHAR(16),
  `category` VARCHAR(32),
  `price` DECIMAL(10,2),
  `quantity` INT,
  `spec` VARCHAR(64)
);
CREATE TABLE IF NOT EXISTS `address` (
  `id` INT PRIMARY KEY,
  `user_id` INT,
  `receiver` VARCHAR(64),
  `phone` VARCHAR(32),
  `region` VARCHAR(255),
  `detail` VARCHAR(255),
  `is_default` INT DEFAULT 0
);
CREATE TABLE IF NOT EXISTS `coupon` (
  `id` INT PRIMARY KEY,
  `name` VARCHAR(128),
  `amount` DECIMAL(10,2),
  `threshold` DECIMAL(10,2),
  `total` INT,
  `claimed` INT DEFAULT 0
);
CREATE TABLE IF NOT EXISTS `favorite` (
  `id` INT PRIMARY KEY,
  `user_id` INT,
  `goods_id` INT,
  `created_at` DATETIME
);
CREATE TABLE IF NOT EXISTS `feedback` (
  `id` INT PRIMARY KEY,
  `user_id` INT,
  `type` VARCHAR(32),
  `content` TEXT,
  `status` VARCHAR(32),
  `reply` TEXT,
  `created_at` DATETIME,
  `handled_at` DATETIME
);
CREATE TABLE IF NOT EXISTS `token` (
  `token` VARCHAR(64) PRIMARY KEY,
  `user_id` INT,
  `role` VARCHAR(20) DEFAULT 'user'
);
