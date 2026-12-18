// 零依赖 HTTP 服务入口：路由分发 + CORS + 鉴权(含角色) + JSON 解析
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const db = require('./db');
const handlers = require('./handlers');

db.ensureSeeded();

// 路由表：method, pattern(支持 :param), handler 名, auth 级别(false | 'user' | 'admin')
const routes = [
  ['POST', '/api/user/login', 'userLogin', false],
  ['POST', '/api/user/register', 'userRegister', false],
  ['POST', '/api/admin/login', 'adminLogin', false],

  ['GET', '/api/user/profile', 'userProfile', 'user'],
  ['PUT', '/api/user/profile', 'userUpdate', 'user'],
  ['POST', '/api/user/bindPhone', 'userBindPhone', 'user'],

  ['GET', '/api/goods/categories', 'goodsCategories', false],
  ['GET', '/api/goods/list', 'goodsList', false],
  ['GET', '/api/goods/recommend', 'goodsRecommend', false],
  ['GET', '/api/goods/detail/:id', 'goodsDetail', false],

  // 收藏（后端化，需登录）
  ['GET', '/api/favorites', 'favoritesList', 'user'],
  ['POST', '/api/favorites/toggle', 'favoritesToggle', 'user'],
  ['DELETE', '/api/favorites/:goodsId', 'favoritesRemove', 'user'],
  ['GET', '/api/favorites/check', 'favoritesCheck', 'user'],

  ['GET', '/api/cart/list', 'cartList', 'user'],
  ['POST', '/api/cart/add', 'cartAdd', 'user'],
  ['PUT', '/api/cart/update', 'cartUpdate', 'user'],
  ['DELETE', '/api/cart/delete/:id', 'cartDelete', 'user'],
  ['POST', '/api/cart/checkout', 'cartCheckout', 'user'],

  ['POST', '/api/order/create', 'orderCreate', 'user'],
  ['GET', '/api/order/list', 'orderList', 'user'],
  ['GET', '/api/order/detail/:orderNo', 'orderDetail', 'user'],
  ['POST', '/api/order/pay/:orderNo', 'orderPay', 'user'],
  ['POST', '/api/order/cancel/:orderNo', 'orderCancel', 'user'],
  ['POST', '/api/order/confirm/:orderNo', 'orderConfirm', 'user'],
  ['POST', '/api/order/aftersale/:orderNo', 'orderAftersale', 'user'],

  ['GET', '/api/address/list', 'addressList', 'user'],
  ['POST', '/api/address', 'addressAdd', 'user'],
  ['PUT', '/api/address/:id', 'addressUpdate', 'user'],
  ['DELETE', '/api/address/:id', 'addressDelete', 'user'],

  ['GET', '/api/coupon/list', 'couponList', 'user'],
  ['POST', '/api/coupon/claim/:id', 'couponClaim', 'user'],

  // 反馈 / 用户需求
  ['POST', '/api/feedback', 'feedbackCreate', 'user'],
  ['GET', '/api/feedback', 'feedbackList', 'user'],

  // ============ 管理端（需 admin 角色） ============
  ['GET', '/api/admin/stats', 'adminStats', 'admin'],
  ['GET', '/api/admin/goods', 'adminGoodsList', 'admin'],
  ['POST', '/api/admin/goods', 'adminGoodsCreate', 'admin'],
  ['PUT', '/api/admin/goods/:id', 'adminGoodsUpdate', 'admin'],
  ['DELETE', '/api/admin/goods/:id', 'adminGoodsDelete', 'admin'],
  ['GET', '/api/admin/orders', 'adminOrdersList', 'admin'],
  ['POST', '/api/admin/order/ship/:orderNo', 'adminOrderShip', 'admin'],
  ['POST', '/api/admin/order/status/:orderNo', 'adminOrderStatus', 'admin'],
  ['GET', '/api/admin/aftersales', 'adminAftersales', 'admin'],
  ['POST', '/api/admin/upload', 'adminUpload', 'admin'],
  ['POST', '/api/admin/aftersale/:orderNo/handle', 'adminAftersaleHandle', 'admin'],
  ['GET', '/api/admin/users', 'adminUsersList', 'admin'],
  ['PUT', '/api/admin/user/:id', 'adminUserUpdate', 'admin'],
  ['DELETE', '/api/admin/user/:id', 'adminUserDelete', 'admin'],
  ['GET', '/api/admin/coupons', 'adminCouponsList', 'admin'],
  ['POST', '/api/admin/coupon', 'adminCouponCreate', 'admin'],
  ['PUT', '/api/admin/coupon/:id', 'adminCouponUpdate', 'admin'],
  ['DELETE', '/api/admin/coupon/:id', 'adminCouponDelete', 'admin'],
  ['GET', '/api/admin/feedbacks', 'adminFeedbackList', 'admin'],
  ['POST', '/api/admin/feedback/:id/reply', 'adminFeedbackReply', 'admin']
];

function compile(pattern) {
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, (m) => {
    keys.push(m.slice(1));
    return '([^/]+)';
  }) + '$');
  return { regex, keys };
}

function matchRoute(method, pathname) {
  for (const r of routes) {
    if (r[0] !== method) continue;
    const { regex, keys } = compile(r[1]);
    const m = pathname.match(regex);
    if (m) {
      const params = {};
      keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      return { route: r, params };
    }
  }
  return null;
}

// 根据 handler 名分派参数（统一 ctx 风格，避免签名歧义）
function dispatch(name, ctx) {
  const h = handlers[name];
  switch (name) {
    case 'userLogin': return h(ctx.body);
    case 'userRegister': return h(ctx.body);
    case 'adminLogin': return h(ctx.body);
    case 'userProfile': return h(ctx.userId);
    case 'userUpdate': return h(ctx.userId, ctx.body);
    case 'userBindPhone': return h(ctx.userId, ctx.body);
    case 'goodsCategories': return h();
    case 'goodsList': return h(ctx.query);
    case 'goodsDetail': return h(ctx.params);
    case 'goodsRecommend': return h();
    case 'favoritesList': return h(ctx.userId);
    case 'favoritesToggle': return h(ctx.userId, ctx.body);
    case 'favoritesRemove': return h(ctx.userId, ctx.params);
    case 'favoritesCheck': return h(ctx.userId, ctx.query);
    case 'cartList': return h(ctx.userId);
    case 'cartAdd': return h(ctx.userId, ctx.body);
    case 'cartUpdate': return h(ctx.userId, ctx.body);
    case 'cartDelete': return h(ctx.userId, ctx.params);
    case 'cartCheckout': return h(ctx.userId, ctx.body);
    case 'orderCreate': return h(ctx.userId, ctx.body);
    case 'orderList': return h(ctx.userId, ctx.query);
    case 'orderDetail': return h(ctx.userId, ctx.params);
    case 'orderPay': return h(ctx.userId, ctx.params);
    case 'orderCancel': return h(ctx.userId, ctx.params, ctx.body);
    case 'orderConfirm': return h(ctx.userId, ctx.params);
    case 'orderAftersale': return h(ctx.userId, ctx.params, ctx.body);
    case 'addressList': return h(ctx.userId);
    case 'addressAdd': return h(ctx.userId, ctx.body);
    case 'addressUpdate': return h(ctx.userId, ctx.params, ctx.body);
    case 'addressDelete': return h(ctx.userId, ctx.params);
    case 'couponList': return h(ctx.userId);
    case 'couponClaim': return h(ctx.userId, ctx.params);
    case 'feedbackCreate': return h(ctx.userId, ctx.body);
    case 'feedbackList': return h(ctx.userId);
    case 'adminStats': return h();
    case 'adminGoodsList': return h(ctx.query);
    case 'adminGoodsCreate': return h(ctx.body);
    case 'adminGoodsUpdate': return h(ctx.params, ctx.body);
    case 'adminGoodsDelete': return h(ctx.params);
    case 'adminOrdersList': return h(ctx.query);
    case 'adminOrderShip': return h(ctx.params);
    case 'adminOrderStatus': return h(ctx.params, ctx.body);
    case 'adminUsersList': return h();
    case 'adminUpload': return h(ctx.body);
    case 'adminCouponsList': return h();
    case 'adminCouponCreate': return h(ctx.body);
    case 'adminCouponUpdate': return h(ctx.params, ctx.body);
    case 'adminCouponDelete': return h(ctx.params);
    case 'adminAftersales': return h(ctx.query);
    case 'adminAftersaleHandle': return h(ctx.params, ctx.body);
    case 'adminUserUpdate': return h(ctx.params, ctx.body);
    case 'adminUserDelete': return h(ctx.params);
    case 'adminFeedbackList': return h(ctx.query);
    case 'adminFeedbackReply': return h(ctx.params, ctx.body);
    default: return { code: 500, message: '未知 handler', data: null };
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;
  const query = Object.fromEntries(url.searchParams.entries());

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  // 静态文件：管理端上传的图片（/api/uploads/<文件名>）
  if (req.method === 'GET' && pathname.startsWith('/api/uploads/')) {
    const safe = pathname.slice('/api/uploads/'.length).replace(/[^a-zA-Z0-9._-]/g, '');
    const f = path.join(__dirname, 'uploads', safe);
    if (safe && fs.existsSync(f) && fs.statSync(f).isFile()) {
      const ext = (safe.split('.').pop() || '').toLowerCase();
      const type = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' });
      return res.end(fs.readFileSync(f));
    }
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ code: 404, message: '文件不存在', data: null }));
  }

  const matched = matchRoute(req.method, pathname);
  if (!matched) {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ code: 404, message: '接口不存在', data: null }));
  }

  const [, , name, authLevel] = matched.route;

  // 鉴权（含角色）
  let userId = null;
  let role = null;
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (authLevel) {
    const session = db.getSession(token);
    if (!session) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ code: 401, message: '未登录', data: null }));
    }
    userId = session.userId;
    role = session.role;
    if (authLevel === 'admin' && role !== 'admin') {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ code: 403, message: '无管理员权限', data: null }));
    }
  }

  // 读取 body
  let body = {};
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    if (chunks.length) {
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch (e) { body = {}; }
    }
    const ctx = { query, params: matched.params, body, userId, role };
    try {
      const result = dispatch(name, ctx);
      res.writeHead(result.code === 0 ? 200 : (result.code || 200), { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(result));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ code: 500, message: e.message || '服务器错误', data: null }));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('社区生鲜配送系统后端已启动: http://localhost:' + PORT);
});
