// ============================================================
// MySQL 数据层（可选方案）
// 与 db.js 同名同签名的【同步】API，业务代码（handlers.js）无需改动。
// 依赖 sync-mysql（同步驱动）：在 server 目录执行  npm install
// 启用：启动时设置环境变量 DB_DRIVER=mysql
// 连接参数（环境变量，均有默认值）：
//   MYSQL_HOST=127.0.0.1  MYSQL_PORT=3306  MYSQL_USER=root
//   MYSQL_PASSWORD=你的密码  MYSQL_DATABASE=fresh_community
// 前置条件：数据库 fresh_community 已存在（用 Navicat 执行 mysql_schema.sql 即可创建）。
// 表结构由 ensureSeeded() 从 mysql_schema.sql 自动创建（CREATE TABLE IF NOT EXISTS）。
// ============================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { goods: seedGoods, coupons: seedCoupons } = require('./seed-data');

let Mysql;
try {
  Mysql = require('sync-mysql');
} catch (e) {
  throw new Error('未安装 sync-mysql，请在 server 目录执行：npm install');
}

const conn = new Mysql({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'fresh_community',
  charset: 'utf8mb4'
});

const TABLES = ['users', 'goods', 'carts', 'orders', 'order_items', 'addresses', 'coupons', 'favorites', 'feedbacks'];

// 字段映射：app 字段名 -> MySQL 列名；flag：'json' 存 JSON 字符串，'num' 转数字
const MAP = {
  users: {
    table: 'user',
    cols: [
      ['id', 'id', 'num'], ['username', 'username'], ['password', 'password'], ['role', 'role'],
      ['openid', 'openid'], ['nickname', 'nickname'], ['avatarUrl', 'avatar_url'], ['phone', 'phone'],
      ['gender', 'gender', 'num'], ['birthday', 'birthday'], ['claimedCoupons', 'claimed_coupons', 'json'], ['usedCoupons', 'used_coupons', 'json']
    ]
  },
  goods: {
    table: 'goods',
    cols: [
      ['id', 'id', 'num'], ['name', 'name'], ['category', 'category'], ['price', 'price', 'num'],
      ['originalPrice', 'original_price', 'num'], ['stock', 'stock', 'num'], ['emoji', 'emoji'],
      ['unit', 'unit'], ['origin', 'origin'], ['tag', 'tag'], ['description', 'description'],
      ['isRecommend', 'is_recommend', 'num'], ['sales', 'sales', 'num'], ['image', 'image'], ['skus', 'skus', 'json']
    ]
  },
  carts: {
    table: 'cart',
    cols: [
      ['id', 'id', 'num'], ['userId', 'user_id', 'num'], ['goodsId', 'goods_id', 'num'],
      ['spec', 'spec'], ['price', 'price', 'num'], ['quantity', 'quantity', 'num'], ['selected', 'selected', 'num']
    ]
  },
  orders: {
    table: 'order',
    cols: [
      ['id', 'id', 'num'], ['userId', 'user_id', 'num'], ['orderNo', 'order_no'],
      ['totalAmount', 'total_amount', 'num'], ['status', 'status'], ['remark', 'remark'],
      ['deliveryTime', 'delivery_time'], ['couponAmount', 'coupon_amount', 'num'],
      ['addressSnapshot', 'address_snapshot', 'json'], ['cancelReason', 'cancel_reason'],
      ['aftersale', 'aftersale', 'json'], ['createdAt', 'created_at']
    ]
  },
  order_items: {
    table: 'order_item',
    cols: [
      ['id', 'id', 'num'], ['orderNo', 'order_no'], ['goodsId', 'goods_id', 'num'],
      ['goodsName', 'goods_name'], ['image', 'image'], ['emoji', 'emoji'], ['category', 'category'],
      ['price', 'price', 'num'], ['quantity', 'quantity', 'num'], ['spec', 'spec']
    ]
  },
  addresses: {
    table: 'address',
    cols: [
      ['id', 'id', 'num'], ['userId', 'user_id', 'num'], ['receiver', 'receiver'], ['phone', 'phone'],
      ['region', 'region'], ['detail', 'detail'], ['isDefault', 'is_default', 'num']
    ]
  },
  coupons: {
    table: 'coupon',
    cols: [
      ['id', 'id', 'num'], ['name', 'name'], ['amount', 'amount', 'num'],
      ['threshold', 'threshold', 'num'], ['total', 'total', 'num'], ['claimed', 'claimed', 'num']
    ]
  },
  favorites: {
    table: 'favorite',
    cols: [
      ['id', 'id', 'num'], ['userId', 'user_id', 'num'], ['goodsId', 'goods_id', 'num'], ['createdAt', 'created_at']
    ]
  },
  feedbacks: {
    table: 'feedback',
    cols: [
      ['id', 'id', 'num'], ['userId', 'user_id', 'num'], ['type', 'type'], ['content', 'content'],
      ['status', 'status'], ['reply', 'reply'], ['createdAt', 'created_at'], ['handledAt', 'handled_at']
    ]
  }
};

function read(table) {
  const m = MAP[table];
  const cols = m.cols;
  const sql = 'SELECT ' + cols.map((c) => '`' + c[1] + '`').join(',') + ' FROM `' + m.table + '`';
  const rows = conn.query(sql) || [];
  return rows.map((r) => {
    const o = {};
    cols.forEach((c) => {
      const app = c[0], db = c[1], flag = c[2];
      let v = r[db];
      if (flag === 'json') {
        if (v == null) v = null;
        else if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
      } else if (flag === 'num') {
        v = v == null ? null : Number(v);
      }
      o[app] = v;
    });
    return o;
  });
}

function write(table, data) {
  const m = MAP[table];
  const cols = m.cols;
  conn.query('DELETE FROM `' + m.table + '`');
  if (!data || !data.length) return;
  const ph = data.map(() => '(' + cols.map(() => '?').join(',') + ')').join(',');
  const sql = 'INSERT INTO `' + m.table + '` (' + cols.map((c) => '`' + c[1] + '`').join(',') + ') VALUES ' + ph;
  const params = [];
  data.forEach((row) => {
    cols.forEach((c) => {
      let v = row[c[0]];
      if (c[2] === 'json') v = v == null ? null : JSON.stringify(v);
      if (v === undefined) v = null;
      params.push(v);
    });
  });
  conn.query(sql, params);
}

function nextId(table) {
  const m = MAP[table];
  const rows = conn.query('SELECT COALESCE(MAX(`id`),0)+1 AS nid FROM `' + m.table + '`');
  return Number(rows[0].nid) || 1;
}

// 由商品基础信息生成真实 SKU（与 db.js 保持一致）
function buildSkus(g) {
  const base = { name: g.unit || '默认', price: g.price, stock: g.stock };
  const big = { name: '大份装', price: Number((g.price * 1.5).toFixed(2)), stock: Math.max(10, Math.floor(g.stock / 3)) };
  return [base, big];
}

function createTables() {
  const schema = fs.readFileSync(path.join(__dirname, 'mysql_schema.sql'), 'utf8');
  schema.split(';')
    .map((s) => s.trim())
    .filter((s) => /^CREATE TABLE/i.test(s))
    .forEach((s) => conn.query(s));
}

function ensureSeeded() {
  createTables();
  // 商品
  if (!read('goods').length) {
    const goods = seedGoods.map((g, i) => Object.assign({
      id: i + 1,
      image: '/images/goods/goods-' + (i + 1) + '.png',
      skus: buildSkus(g)
    }, g));
    write('goods', goods);
  }
  // 优惠券
  if (!read('coupons').length) {
    write('coupons', seedCoupons.map((c, i) => Object.assign({ id: i + 1 }, c)));
  }
  // 管理员
  const users = read('users');
  if (!users.some((u) => u.username === 'admin')) {
    users.push({
      id: users.reduce((mx, u) => Math.max(mx, u.id || 0), 0) + 1,
      username: 'admin', password: 'admin123', role: 'admin', openid: '',
      nickname: '超级管理员', avatarUrl: '/images/default-avatar.png', phone: '',
      gender: 0, birthday: '', claimedCoupons: [], usedCoupons: []
    });
    write('users', users);
  }
}

// ---------- 令牌（会话） ----------
function createToken(userId, role = 'user') {
  const token = crypto.randomBytes(16).toString('hex');
  conn.query('INSERT INTO `token` (`token`,`user_id`,`role`) VALUES (?,?,?)', [token, userId, role]);
  return token;
}
function getSession(token) {
  if (!token) return null;
  const rows = conn.query('SELECT `user_id`,`role` FROM `token` WHERE `token`=?', [token]) || [];
  if (!rows.length) return null;
  return { userId: Number(rows[0].user_id), role: rows[0].role || 'user' };
}
function getUserIdByToken(token) { const s = getSession(token); return s ? s.userId : null; }
function getRoleByToken(token) { const s = getSession(token); return s ? s.role : null; }

// 透传原生查询，供运维/迁移脚本使用（业务代码不应依赖）
function query(sql, params) { return conn.query(sql, params); }

module.exports = {
  TABLES, read, write, ensureSeeded, nextId,
  createToken, getSession, getUserIdByToken, getRoleByToken, query
};
