// 库存校验 e2e：购物车/下单的规格库存校验 + 超卖防护 + 取消恢复
// 用法：node e2e-stock.js   （可选 BASE=http://localhost:3100）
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
    const r = http.request({
      host: u.hostname, port: u.port, path: u.pathname + u.search, method, headers
    }, (res) => {
      let s = '';
      res.on('data', (c) => (s += c));
      res.on('end', () => {
        let j = null; try { j = JSON.parse(s); } catch (e) {}
        resolve({ status: res.statusCode, json: j, raw: s });
      });
    });
    r.on('error', (e) => resolve({ status: 0, json: null, raw: e.message }));
    if (data) r.write(data);
    r.end();
  });
}

async function main() {
  // 1. 注册+登录（唯一用户，避免状态残留）
  const uid = 'stock_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  let r = await req('POST', '/api/user/register', {
    username: uid, phone: '137' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'),
    password: '123456', nickname: '库存测试'
  });
  const token = r.json.data.token;

  // 2. 新增地址
  r = await req('POST', '/api/address', {
    receiver: '库存测试', phone: '13800000000', region: '测试省市区', detail: '测试路1号', isDefault: 1
  }, token);
  const addressId = r.json.data.id;

  // 3. 取商品1的某个 SKU 库存
  r = await req('GET', '/api/goods/detail/1', null, token);
  const g1 = r.json.data;
  const sku = (g1.skus || []).find((s) => s.stock > 0) || (g1.skus || [])[0];
  const spec = sku.name, stock0 = Number(sku.stock);
  check('商品1含SKU', Array.isArray(g1.skus) && g1.skus.length > 0, 'spec=' + spec + ' stock=' + stock0);

  // 4. 加购超过库存 → 应 400
  r = await req('POST', '/api/cart/add', { goodsId: 1, quantity: stock0 + 1, spec, price: sku.price }, token);
  check('加购超库存被拒(400)', r.status === 400, 'msg=' + (r.json && r.json.message));

  // 5. 加购合法数量 → 200
  r = await req('POST', '/api/cart/add', { goodsId: 1, quantity: 2, spec, price: sku.price }, token);
  check('加购合法数量(200)', r.status === 200);

  // 6. 购物车项 id
  r = await req('GET', '/api/cart/list', null, token);
  const cartItem = (r.json.data || []).find((c) => c.goodsId === 1 && c.spec === spec);
  const cartId = cartItem && cartItem.id;

  // 7. 改数量超库存 → 应 400
  r = await req('PUT', '/api/cart/update', { id: cartId, quantity: stock0 + 50 }, token);
  check('购物车改数量超库存被拒(400)', r.status === 400, 'msg=' + (r.json && r.json.message));

  // 8. 改数量合法 → 200
  r = await req('PUT', '/api/cart/update', { id: cartId, quantity: 3 }, token);
  check('购物车改数量合法(200)', r.status === 200);

  // 9. 下单超库存 → 应 400（防止绕过购物车直接下单超卖）
  r = await req('POST', '/api/order/create', {
    items: [{ goodsId: 1, quantity: stock0 + 1, spec, price: sku.price }], addressId
  }, token);
  check('下单超库存被拒(400)', r.status === 400, 'msg=' + (r.json && r.json.message));

  // 10. 下单合法 → 200
  r = await req('POST', '/api/order/create', {
    items: [{ goodsId: 1, quantity: 3, spec, price: sku.price }], addressId
  }, token);
  const orderNo = r.json.data && r.json.data.orderNo;
  check('下单合法(200)', r.status === 200 && !!orderNo);

  // 11. 库存应减少 3
  r = await req('GET', '/api/goods/detail/1', null, token);
  const afterBuy = (r.json.data.skus || []).find((s) => s.name === spec).stock;
  check('下单后SKU库存-3', afterBuy === stock0 - 3, 'before=' + stock0 + ' after=' + afterBuy);

  // 12. 取消订单 → 库存恢复
  r = await req('POST', '/api/order/cancel/' + orderNo, null, token);
  check('取消订单(200)', r.status === 200);
  r = await req('GET', '/api/goods/detail/1', null, token);
  const afterCancel = (r.json.data.skus || []).find((s) => s.name === spec).stock;
  check('取消后SKU库存恢复', afterCancel === stock0, 'restored=' + afterCancel);

  console.log('\n==== 库存校验测试: 通过 ' + pass + ' / 失败 ' + fail + ' ====');
  process.exit(fail === 0 ? 0 : 1);
}

main();
