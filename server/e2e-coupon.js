// 优惠券总量/抢光校验 e2e
// 用法：node e2e-coupon.js   （可选 BASE=http://localhost:3100）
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

async function loginAs(suffix) {
  const uid = 'cpn_' + suffix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  const r = await req('POST', '/api/user/register', {
    username: uid, phone: '136' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'),
    password: '123456', nickname: '券测试'
  });
  return r.json.data.token;
}

async function main() {
  const admin = (await req('POST', '/api/admin/login', { username: 'admin', password: 'admin123' })).json.data.token;
  check('管理员登录', !!admin);

  // 建一张总量 1 的券
  let r = await req('POST', '/api/admin/coupon', { name: 'e2e限量券', amount: 5, threshold: 20, total: 1 }, admin);
  const couponId = r.json.data && r.json.data.id;
  check('创建限量券(total=1)', !!couponId, 'id=' + couponId);

  const tA = await loginAs('a');
  const tB = await loginAs('b');

  r = await req('POST', '/api/coupon/claim/' + couponId, null, tA);
  check('用户A领取成功(200)', r.status === 200);

  r = await req('POST', '/api/coupon/claim/' + couponId, null, tB);
  check('用户B领取被拒-已抢光(400)', r.status === 400, 'msg=' + (r.json && r.json.message));

  r = await req('GET', '/api/coupon/list', null, tA);
  const c = (r.json.data || []).find((x) => x.id === couponId);
  check('券列表显示已抢光', c && c.soldOut === true, c ? ('claimedCount=' + c.claimedCount + '/' + c.total) : '');
  check('券列表显示A已领取', c && c.claimed === true);

  // 清理：删除测试券
  r = await req('DELETE', '/api/admin/coupon/' + couponId, null, admin);
  check('删除测试券(清理)', r.status === 200);

  console.log('\n==== 优惠券校验测试: 通过 ' + pass + ' / 失败 ' + fail + ' ====');
  process.exit(fail === 0 ? 0 : 1);
}

main();
