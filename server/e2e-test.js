// 端到端联通测试：覆盖所有 12 类接口
const http = require('http');

const BASE = 'http://localhost:3000';
let token = '';
const log = (name, ok, extra) => console.log(`${ok ? '✓' : '✗'} ${name}${extra ? '  ' + extra : ''}`);

function req(method, path, body, withToken) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (withToken && token) headers['Authorization'] = 'Bearer ' + token;
    const u = new URL(BASE + path);
    const r = http.request({
      host: u.hostname, port: u.port, path: u.pathname + u.search,
      method, headers
    }, (res) => {
      let s = '';
      res.on('data', (c) => (s += c));
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(s); } catch (e) {}
        resolve({ status: res.statusCode, json });
      });
    });
    r.on('error', (e) => resolve({ status: 0, json: { error: e.message } }));
    if (data) r.write(data);
    r.end();
  });
}

(async () => {
  let pass = 0, fail = 0;
  const ok = (name, cond, extra) => { if (cond) { pass++; log(name, true, extra); } else { fail++; log(name, false, extra); } };

  // 1. 注册 + 登录（账号密码，替代原微信一键登录）
  const acct = 'demo_' + Date.now() + Math.floor(Math.random() * 1e4);
  const phone = '139' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
  let r = await req('POST', '/api/user/register', { username: acct, phone, password: '123456', nickname: '测试用户' });
  ok('注册拿 token', r.json && r.json.code === 0 && r.json.data && r.json.data.token, JSON.stringify(r.json).slice(0, 60));
  token = r.json.data.token;

  // 1.1 账号密码登录（用手机号登录验证）
  r = await req('POST', '/api/user/login', { account: phone, password: '123456' });
  ok('手机号密码登录', r.json && r.json.code === 0 && r.json.data && r.json.data.token);
  // 1.2 错误密码被拒
  r = await req('POST', '/api/user/login', { account: acct, password: 'wrong' });
  ok('错误密码被拒(401)', r.status === 401 || (r.json && r.json.code === 401));

  // 2. 分类
  r = await req('GET', '/api/goods/categories');
  ok('商品分类(6类)', r.json && r.json.data && r.json.data.length === 6, JSON.stringify(r.json.data));

  // 3. 商品列表
  r = await req('GET', '/api/goods/list?page=1&pageSize=5');
  ok('商品列表', r.json && r.json.data && r.json.data.list && r.json.data.list.length > 0, 'total=' + (r.json.data && r.json.data.total));

  // 4. 推荐
  r = await req('GET', '/api/goods/recommend');
  ok('推荐商品', r.json && r.json.data && r.json.data.length > 0, 'n=' + (r.json.data && r.json.data.length));

  // 5. 商品详情
  const gid = 1;
  r = await req('GET', '/api/goods/detail/' + gid);
  ok('商品详情', r.json && r.json.data && r.json.data.id === gid);

  // 6. 加购物车
  r = await req('POST', '/api/cart/add', { goodsId: 1, quantity: 2, spec: '份' }, true);
  ok('加购物车', r.json && r.json.code === 0);

  // 7. 购物车列表
  r = await req('GET', '/api/cart/list', null, true);
  ok('购物车列表', r.json && r.json.data && r.json.data.length > 0, 'n=' + (r.json.data && r.json.data.length));

  // 8. 新增地址
  r = await req('POST', '/api/address', { receiver: '张三', phone: '13800138000', region: '北京市朝阳区', detail: '幸福小区1栋', isDefault: true }, true);
  ok('新增地址', r.json && r.json.code === 0);
  const addrId = r.json.data && r.json.data.id;

  // 9. 领券
  r = await req('POST', '/api/coupon/claim/1', null, true);
  ok('领取优惠券', r.json && r.json.code === 0);

  // 10. 优惠券列表(claimed)
  r = await req('GET', '/api/coupon/list', null, true);
  const claimed = r.json.data && r.json.data.find((c) => c.id === 1);
  ok('券列表含已领标记', claimed && claimed.claimed === true);

  // 11. 下单
  r = await req('POST', '/api/order/create', {
    items: [{ goodsId: 1, quantity: 2, spec: '份' }],
    addressId: addrId, couponId: 1, remark: '尽快配送', deliveryTime: '今日达'
  }, true);
  ok('提交订单', r.json && r.json.code === 0 && r.json.data && r.json.data.orderNo, 'no=' + (r.json.data && r.json.data.orderNo));
  const orderNo = r.json.data.orderNo;

  // 12. 支付
  r = await req('POST', '/api/order/pay/' + orderNo, null, true);
  ok('模拟支付', r.json && r.json.code === 0);

  // 13. 订单列表
  r = await req('GET', '/api/order/list?status=all', null, true);
  ok('订单列表含新单', r.json && r.json.data && r.json.data.some((o) => o.orderNo === orderNo));

  // 14. 确认收货
  r = await req('POST', '/api/order/confirm/' + orderNo, null, true);
  ok('确认收货', r.json && r.json.code === 0);

  // 15. 401 鉴权
  r = await req('GET', '/api/user/profile');
  ok('无 token 返回401', r.status === 401 || (r.json && r.json.code === 401));

  // 16. 400 参数校验
  r = await req('POST', '/api/address', { receiver: '' }, true);
  ok('地址参数缺失返回400', r.status === 400 || (r.json && r.json.code === 400));

  console.log(`\n==== 测试结果: 通过 ${pass} / 失败 ${fail} ====`);
  process.exit(fail > 0 ? 1 : 0);
})();
