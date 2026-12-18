// 初始化 MySQL：自动建表（若不存在）+ 播种商品/优惠券/管理员
// 用法：node scripts/init-mysql.js
// 前置：1) 已在 Navicat 创建数据库 fresh_community；2) 已执行 npm install
// 连接参数用环境变量 MYSQL_HOST/MYSQL_PORT/MYSQL_USER/MYSQL_PASSWORD/MYSQL_DATABASE
process.env.DB_DRIVER = 'mysql';

const db = require('../db');

try {
  db.ensureSeeded();
  console.log('MySQL 初始化完成：');
  console.log('  商品 goods   =', db.read('goods').length);
  console.log('  优惠券 coupons =', db.read('coupons').length);
  console.log('  用户 users   =', db.read('users').length);
  console.log('  管理员账号：admin / admin123');
  process.exit(0);
} catch (e) {
  console.error('初始化失败：', e.message);
  console.error('请检查：数据库 fresh_community 是否已创建、MySQL 连接参数是否正确、是否已 npm install。');
  process.exit(1);
}
