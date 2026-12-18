// 管理员端 + 收藏 + 真实 SKU 联通测试
const http = require('http');
const BASE = process.env.BASE || 'http://localhost:3000';
let userToken = '';
let adminToken = '';
let adminGoodsId = null;
const log = (n, ok, extra) => console.log(`${ok ? '✓' : '✗'} ${n}${extra ? '  ' + extra : ''}`);

function req(method, path, body, token) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const u = new URL(BASE + path);
    const r = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method, headers }, (res) => {
      let s = '';
      res.on('data', (c) => (s += c));
      res.on('end', () => { let j = null; try { j = JSON.parse(s); } catch (e) {} resolve({ status: res.statusCode, json: j }); });
    });
    r.on('error', (e) => resolve({ status: 0, json: { error: e.message } }));
    if (data) r.write(data);
    r.end();
  });
}

(async () => {
  let pass = 0, fail = 0;
  const ok = (n, c, extra) => { if (c) { pass++; log(n, true, extra); } else { fail++; log(n, false, extra); } };

  // 普通用户注册+登录（账号密码，每次唯一账号，避免收藏状态跨运行残留）
  let r = await req('POST', '/api/user/register', {
    username: 'u' + Date.now() + Math.floor(Math.random() * 1e4),
    phone: '139' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'),
    password: '123456', nickname: '测试用户'
  });
  ok('用户注册', r.json && r.json.code === 0 && r.json.data.token, JSON.stringify(r.json).slice(0, 50));
  userToken = r.json.data.token;

  // 真实 SKU：详情含 skus 数组且价格不同
  r = await req('GET', '/api/goods/detail/1');
  const skus = r.json.data && r.json.data.skus;
  ok('商品详情含真实 SKU', Array.isArray(skus) && skus.length >= 2 && skus[0].price !== skus[1].price,
    skus ? ('n=' + skus.length + ' p1=' + skus[0].price + ' p2=' + skus[1].price) : 'no skus');

  // 收藏：未收藏 → toggle → 已收藏 → 列表含 → 再 toggle → 取消
  r = await req('POST', '/api/favorites/toggle', { goodsId: 1 }, userToken);
  ok('收藏 toggle 返回 favorited=true', r.json && r.json.code === 0 && r.json.data.favorited === true);
  r = await req('GET', '/api/favorites', null, userToken);
  ok('收藏列表含该商品', r.json && r.json.data && r.json.data.some((g) => g.id === 1), 'n=' + (r.json.data && r.json.data.length));
  r = await req('GET', '/api/favorites/check?goodsId=1', null, userToken);
  ok('收藏校验 favorited=true', r.json && r.json.data.favorited === true);
  r = await req('POST', '/api/favorites/toggle', { goodsId: 1 }, userToken);
  ok('再次 toggle 取消收藏', r.json && r.json.data.favorited === false);
  r = await req('GET', '/api/favorites/check?goodsId=1', null, userToken);
  ok('取消后 favorited=false', r.json && r.json.data.favorited === false);

  // 管理员登录（演示账号）
  r = await req('POST', '/api/admin/login', { username: 'admin', password: 'admin123' });
  ok('管理员登录', r.json && r.json.code === 0 && r.json.data.token && r.json.data.userInfo && r.json.data.userInfo.role === 'admin',
    JSON.stringify(r.json).slice(0, 60));
  adminToken = r.json.data.token;

  // 角色门禁：普通用户访问 admin 接口应 403
  r = await req('GET', '/api/admin/stats', null, userToken);
  ok('普通用户访问 admin 被拒(403)', r.status === 403, 'status=' + r.status);

  // 管理端看板
  r = await req('GET', '/api/admin/stats', null, adminToken);
  ok('数据看板', r.json && r.json.code === 0 && typeof r.json.data.gmv === 'number',
    'users=' + (r.json.data && r.json.data.userCount) + ' goods=' + (r.json.data && r.json.data.goodsCount));

  // 管理端商品列表
  r = await req('GET', '/api/admin/goods', null, adminToken);
  ok('管理端商品列表', r.json && r.json.data && r.json.data.length > 0, 'n=' + (r.json.data && r.json.data.length));

  // 管理端新增商品（含 SKU）
  r = await req('POST', '/api/admin/goods', {
    name: '测试西红柿', category: '蔬菜', price: 5.0, stock: 99, unit: '份', emoji: '🍅',
    skus: [{ name: '小份', price: 2.5, stock: 99 }, { name: '大份', price: 5.0, stock: 50 }]
  }, adminToken);
  ok('管理端新增商品(含SKU)', r.json && r.json.code === 0 && r.json.data.id && Array.isArray(r.json.data.skus), 'id=' + (r.json.data && r.json.data.id));
  adminGoodsId = r.json.data.id;

  // 管理端改商品
  r = await req('PUT', '/api/admin/goods/' + adminGoodsId, { price: 5.5, stock: 88 }, adminToken);
  ok('管理端编辑商品', r.json && r.json.code === 0 && r.json.data.price === 5.5);

  // 管理端订单列表
  r = await req('GET', '/api/admin/orders?status=all', null, adminToken);
  ok('管理端订单列表', r.json && r.json.code === 0 && Array.isArray(r.json.data));

  // 管理端用户列表
  r = await req('GET', '/api/admin/users', null, adminToken);
  ok('管理端用户列表', r.json && r.json.code === 0 && Array.isArray(r.json.data));

  // 管理端优惠券
  r = await req('GET', '/api/admin/coupons', null, adminToken);
  ok('管理端优惠券列表', r.json && r.json.code === 0 && Array.isArray(r.json.data));

  // 管理端删除商品
  r = await req('DELETE', '/api/admin/goods/' + adminGoodsId, null, adminToken);
  ok('管理端删除商品', r.json && r.json.code === 0);

  console.log(`\n==== 管理员端/收藏/SKU 测试: 通过 ${pass} / 失败 ${fail} ====`);
  process.exit(fail > 0 ? 1 : 0);
})();
