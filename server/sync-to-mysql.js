// ============================================================
// JSON -> MySQL 数据同步脚本
// 将 server/data/*.json 中的数据同步到 MySQL 数据库
// 用法：
//   set DB_DRIVER=mysql
//   set MYSQL_PASSWORD=你的密码
//   node sync-to-mysql.js
// ============================================================
const db = require('./db-mysql');

const tables = [
  'users', 'goods', 'carts', 'orders', 'order_items',
  'addresses', 'coupons', 'favorites', 'feedbacks'
];

function readJSON(name) {
  const fs = require('fs');
  const path = require('path');
  const f = path.join(__dirname, 'data', name + '.json');
  if (!fs.existsSync(f)) return [];
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { return []; }
}

function sync() {
  console.log('========================================');
  console.log('  JSON -> MySQL 数据同步');
  console.log('========================================\n');

  let total = 0;

  for (const t of tables) {
    const data = readJSON(t);
    if (!data.length) {
      console.log('  [skip] ' + t + ' (empty)');
      continue;
    }
    try {
      db.write(t, data);
      console.log('  [ok]   ' + t + ' -> ' + data.length + ' rows');
      total += data.length;
    } catch (e) {
      console.log('  [fail] ' + t + ' : ' + e.message);
    }
  }

  // 同步 tokens
  const fs = require('fs');
  const path = require('path');
  const tokenFile = path.join(__dirname, 'data', 'tokens.json');
  if (fs.existsSync(tokenFile)) {
    try {
      const tokenMap = JSON.parse(fs.readFileSync(tokenFile, 'utf8'));
      db.query('DELETE FROM `token`');
      let count = 0;
      for (const [token, session] of Object.entries(tokenMap)) {
        db.query(
          'INSERT INTO `token` (`token`,`user_id`,`role`) VALUES (?,?,?)',
          [token, session.userId, session.role || 'user']
        );
        count++;
      }
      console.log('  [ok]   tokens -> ' + count + ' rows');
      total += count;
    } catch (e) {
      console.log('  [fail] tokens : ' + e.message);
    }
  }

  console.log('\n========================================');
  console.log('  同步完成! 共 ' + total + ' 条记录');
  console.log('========================================');
}

try {
  sync();
  process.exit(0);
} catch (e) {
  console.error('同步失败:', e.message);
  process.exit(1);
}
