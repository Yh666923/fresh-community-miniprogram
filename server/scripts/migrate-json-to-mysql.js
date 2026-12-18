// 将 server/data/*.json 的数据一次性迁移到 MySQL（保持 token 字符串不变，免重新登录）
// 用法（在 server 目录，先 npm install）：
//   Windows:  set MYSQL_PASSWORD=123456 && node scripts/migrate-json-to-mysql.js
//   跨平台:   npx cross-env MYSQL_PASSWORD=123456 node scripts/migrate-json-to-mysql.js
// 连接参数：MYSQL_HOST/MYSQL_PORT/MYSQL_USER/MYSQL_PASSWORD/MYSQL_DATABASE
process.env.DB_DRIVER = 'mysql';

const fs = require('fs');
const path = require('path');
const db = require('../db');

const DATA_DIR = path.join(__dirname, '..', 'data');

function readJson(name) {
  const f = path.join(DATA_DIR, name + '.json');
  if (!fs.existsSync(f)) return null;
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; }
}

// app 内部表名 -> data 目录下的 JSON 文件名
const TABLES = ['users', 'goods', 'carts', 'orders', 'order_items', 'addresses', 'coupons', 'favorites', 'feedbacks'];

try {
  db.ensureSeeded(); // 建表 + 若空则播种 goods/coupons/admin

  TABLES.forEach((t) => {
    const data = readJson(t);
    if (!data || !Array.isArray(data) || !data.length) {
      console.log('  跳过 ' + t + '（无 JSON 数据）');
      return;
    }
    db.write(t, data); // write 先 DELETE 再 INSERT，干净覆盖（含 MySQL 里那条陈旧 cart 记录）
    console.log('  迁移 ' + t + ' = ' + data.length + ' 行');
  });

  // 迁移 tokens：JSON 是 { token: userId | {userId, role} }，MySQL 是行
  const tokenMap = readJson('tokens');
  if (tokenMap && typeof tokenMap === 'object') {
    db.query('DELETE FROM `token`');
    let n = 0;
    Object.entries(tokenMap).forEach(([token, v]) => {
      let userId, role;
      if (v && typeof v === 'object') { userId = v.userId; role = v.role || 'user'; }
      else { userId = v; role = 'user'; } // 旧格式：值直接是 userId
      if (userId == null || !token) return;
      db.query('INSERT INTO `token` (`token`,`user_id`,`role`) VALUES (?,?,?)', [token, userId, role]);
      n++;
    });
    console.log('  迁移 tokens = ' + n + ' 行');
  }

  // 自检：cart 表
  const carts = db.read('carts');
  console.log('\n迁移完成。MySQL cart 表当前共 ' + carts.length + ' 行');
  const u75 = carts.filter((c) => c.userId === 75);
  console.log('  userId=75 购物车 ' + u75.length + ' 条：' + u75.map((c) => 'goodsId=' + c.goodsId + ' ¥' + c.price).join(', '));
  process.exit(0);
} catch (e) {
  console.error('迁移失败：', e.message);
  console.error('请检查：1) MYSQL_PASSWORD 环境变量是否设置；2) 数据库 fresh_community 是否已在 Navicat 创建；3) 是否已在 server 目录 npm install。');
  process.exit(1);
}
