// 业务 e2e：取消原因 / 售后申请与管理端处理 / 反馈需求 / 用户增删改查
// 用法：node e2e-service.js   （可选 BASE=http://localhost:3100）
const http = require('http');
const BASE = process.env.BASE || 'http://localhost:3000';

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('✓ ' + name + (extra ? '  ' + extra : '')); }
  else { fail++; console.log('✗ ' + name + (extra ? '  ' + extra : '')); }
}

function req(method, path, body, token) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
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

function rndDigits(width) { return String(Math.floor(Math.random() * Math.pow(10, width))).padStart(width, '0'); }

async function registerUser(prefix, p3) {
  const r = await req('POST', '/api/user/register', {
    username: prefix + Date.now() + rndDigits(4),
    phone: p3 + rndDigits(8),
    password: '123456',
    nickname: prefix + '用户'
  });
  return { token: r.json.data && r.json.data.token, user: r.json.data && r.json.data.userInfo };
}

async function main() {
  const A = await registerUser('svc_', '135');
  const tokenA = A.token;
  check('注册用户A', !!tokenA);

  // 地址 + 商品
  let r = await req('POST', '/api/address', { receiver: '李四', phone: '13800138000', region: '北京市海淀区', detail: '测试路2号', isDefault: 1 }, tokenA);
  const addressId = r.json.data.id;
  r = await req('GET', '/api/goods/detail/1', null, tokenA);
  const sku = r.json.data.skus[0];

  // ===== 取消原因 =====
  r = await req('POST', '/api/order/create', { items: [{ goodsId: 1, quantity: 1, spec: sku.name, price: sku.price }], addressId }, tokenA);
  const orderCancelNo = r.json.data.orderNo;
  r = await req('POST', '/api/order/cancel/' + orderCancelNo, { reason: '不想要了' }, tokenA);
  check('取消订单(带原因)', r.status === 200);
  r = await req('GET', '/api/order/detail/' + orderCancelNo, null, tokenA);
  check('取消原因已保存', r.json.data.status === 'cancelled' && r.json.data.cancelReason === '不想要了', 'reason=' + (r.json.data && r.json.data.cancelReason));

  // ===== 售后 + 管理端处理 =====
  r = await req('POST', '/api/order/create', { items: [{ goodsId: 1, quantity: 1, spec: sku.name, price: sku.price }], addressId }, tokenA);
  const orderSaleNo = r.json.data.orderNo;
  await req('POST', '/api/order/pay/' + orderSaleNo, null, tokenA);
  await req('POST', '/api/order/confirm/' + orderSaleNo, null, tokenA);

  // 无原因应被拒
  r = await req('POST', '/api/order/aftersale/' + orderSaleNo, {}, tokenA);
  check('售后缺原因被拒(400)', r.status === 400, 'msg=' + (r.json && r.json.message));

  r = await req('POST', '/api/order/aftersale/' + orderSaleNo, { reason: '商品不新鲜', desc: '叶菜发黄', type: 'refund' }, tokenA);
  check('提交售后申请(带原因)', r.status === 200);
  r = await req('GET', '/api/order/detail/' + orderSaleNo, null, tokenA);
  check('售后状态与原因已保存', r.json.data.status === 'after_sale' && r.json.data.aftersale && r.json.data.aftersale.reason === '商品不新鲜',
    'aftersale=' + JSON.stringify(r.json.data.aftersale));

  // ===== 反馈 / 需求 =====
  r = await req('POST', '/api/feedback', { type: '需求建议', content: '希望增加夜间配送时段' }, tokenA);
  const feedbackId = r.json.data && r.json.data.id;
  check('提交反馈/需求', r.status === 200 && !!feedbackId, 'id=' + feedbackId);
  r = await req('GET', '/api/feedback', null, tokenA);
  check('我的反馈列表含该条', r.json.data && r.json.data.some((f) => f.id === feedbackId));

  // ===== 管理员 =====
  r = await req('POST', '/api/admin/login', { username: 'admin', password: 'admin123' });
  const admin = r.json.data.token;
  check('管理员登录', !!admin);

  r = await req('GET', '/api/admin/aftersales', null, admin);
  check('管理端售后列表含该单', r.json.data && r.json.data.some((o) => o.orderNo === orderSaleNo));

  r = await req('POST', '/api/admin/aftersale/' + orderSaleNo + '/handle', { action: 'approve', reply: '已退款，请注意查收' }, admin);
  check('管理端同意退款', r.status === 200);
  r = await req('GET', '/api/order/detail/' + orderSaleNo, null, tokenA);
  const aft = r.json.data.aftersale || {};
  check('订单转为已退款+回复', r.json.data.status === 'refunded' && aft.status === 'approved' && aft.reply === '已退款，请注意查收',
    'status=' + r.json.data.status + ' reply=' + aft.reply);

  r = await req('GET', '/api/admin/feedbacks', null, admin);
  check('管理端反馈列表含该条', r.json.data && r.json.data.some((f) => f.id === feedbackId));
  r = await req('POST', '/api/admin/feedback/' + feedbackId + '/reply', { reply: '已收到，将评估夜间配送' }, admin);
  check('管理端回复反馈', r.status === 200 && r.json.data.status === 'handled');

  // ===== 用户增删改查 =====
  r = await req('PUT', '/api/admin/user/' + A.user.id, { nickname: '改名测试' }, admin);
  check('管理端改用户', r.status === 200 && r.json.data.nickname === '改名测试');

  const B = await registerUser('del_', '134');
  r = await req('GET', '/api/admin/users', null, admin);
  check('用户列表含新用户B', r.json.data && r.json.data.some((u) => u.id === B.user.id));
  r = await req('DELETE', '/api/admin/user/' + B.user.id, null, admin);
  check('管理端删用户B', r.status === 200);
  r = await req('GET', '/api/admin/users', null, admin);
  check('删除后列表不含B', r.json.data && !r.json.data.some((u) => u.id === B.user.id));

  console.log('\n==== 业务测试: 通过 ' + pass + ' / 失败 ' + fail + ' ====');
  process.exit(fail === 0 ? 0 : 1);
}

main();
