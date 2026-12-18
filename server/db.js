// 轻量 JSON 文件数据层（零依赖，便于课程设计直接运行）
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { goods: seedGoods, coupons: seedCoupons } = require('./seed-data');

const DATA_DIR = path.join(__dirname, 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 数据表清单（首次启动自动创建空表）
const TABLES = ['users', 'goods', 'carts', 'orders', 'order_items', 'addresses', 'coupons', 'favorites', 'feedbacks'];

function fileOf(table) {
  return path.join(DATA_DIR, table + '.json');
}

function read(table) {
  const f = fileOf(table);
  if (!fs.existsSync(f)) return [];
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    return [];
  }
}

function write(table, data) {
  fs.writeFileSync(fileOf(table), JSON.stringify(data, null, 2), 'utf8');
}

// 首次启动初始化种子数据
function ensureSeeded() {
  if (!fs.existsSync(fileOf('goods'))) {
    const goods = seedGoods.map((g, i) => ({
      id: i + 1,
      image: '/images/goods/goods-' + (i + 1) + '.png',
      skus: buildSkus(g), // 真实规格 SKU（含各自价格/库存）
      ...g
    }));
    write('goods', goods);
  } else {
    backfillSkus(); // 已存在数据补上 skus 字段，保证旧数据可用
  }
  if (!fs.existsSync(fileOf('coupons'))) {
    const coupons = seedCoupons.map((c, i) => ({ id: i + 1, ...c }));
    write('coupons', coupons);
  }
  // 种子管理员账号（课程演示用，正式环境务必改密并加盐存储）
  if (!fs.existsSync(fileOf('users'))) {
    const users = [{
      id: 1,
      username: 'admin',
      password: 'admin123',
      openid: '',
      nickname: '超级管理员',
      avatarUrl: '/images/default-avatar.png',
      phone: '',
      gender: 0,
      birthday: '',
      claimedCoupons: [],
      role: 'admin'
    }];
    write('users', users);
  }
  TABLES.forEach((t) => {
    if (!fs.existsSync(fileOf(t))) write(t, []);
  });
}

// 由商品基础信息生成真实 SKU（规格不同、价格/库存不同）
function buildSkus(g) {
  const base = { name: g.unit || '默认', price: g.price, stock: g.stock };
  const big = {
    name: '大份装',
    price: Number((g.price * 1.5).toFixed(2)),
    stock: Math.max(10, Math.floor(g.stock / 3))
  };
  return [base, big];
}

function backfillSkus() {
  const goods = read('goods');
  let changed = false;
  goods.forEach((g) => {
    if (!Array.isArray(g.skus) || !g.skus.length) {
      g.skus = buildSkus(g);
      changed = true;
    }
  });
  if (changed) write('goods', goods);
}

// 自增 id 工具
function nextId(table) {
  const rows = read(table);
  return rows.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
}

// token 管理：持久化 { userId, role }，便于角色鉴权 + 重启后演示
const TOKEN_FILE = path.join(DATA_DIR, 'tokens.json');
function loadTokens() {
  if (!fs.existsSync(TOKEN_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8')); } catch (e) { return {}; }
}
function saveTokens(map) {
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(map, null, 2), 'utf8');
}
function createToken(userId, role = 'user') {
  const token = crypto.randomBytes(16).toString('hex');
  const map = loadTokens();
  map[token] = { userId, role };
  saveTokens(map);
  return token;
}
function getSession(token) {
  if (!token) return null;
  const map = loadTokens();
  const s = map[token];
  if (!s) return null;
  return { userId: s.userId, role: s.role || 'user' };
}
// 兼容旧调用
function getUserIdByToken(token) {
  const s = getSession(token);
  return s ? s.userId : null;
}
function getRoleByToken(token) {
  const s = getSession(token);
  return s ? s.role : null;
}

// 数据层驱动选择：默认 JSON 文件（零依赖，开箱即用）；
// 设置环境变量 DB_DRIVER=mysql 则切换到 MySQL（需先 npm install，见 db-mysql.js 与交接指南）。
const impl = (process.env.DB_DRIVER === 'mysql')
  ? require('./db-mysql')
  : { TABLES, read, write, ensureSeeded, nextId, createToken, getSession, getUserIdByToken, getRoleByToken };

module.exports = impl;
