// 所有 API 业务逻辑。返回 { code, message, data } 对象，由 app.js 统一输出。
const db = require('./db');

function ok(data) { return { code: 0, message: 'ok', data }; }
function err(code, message) { return { code, message, data: null }; }

// ---------- 用户 ----------
// 注册：手机号 + 账号名 + 密码（课程设计用，密码明文存储，正式环境需加盐哈希）
function userRegister(body) {
  const username = (body.username || '').trim();
  const phone = (body.phone || '').trim();
  const password = body.password || '';
  if (!username) return err(400, '请填写账号名');
  if (!/^1[3-9]\d{9}$/.test(phone)) return err(400, '手机号格式不正确');
  if (!password || password.length < 6) return err(400, '密码至少 6 位');
  const users = db.read('users');
  if (users.some((u) => u.username === username)) return err(400, '该账号名已被注册');
  if (users.some((u) => u.phone === phone)) return err(400, '该手机号已被注册');
  const user = {
    id: db.nextId('users'),
    username,
    password,
    phone,
    openid: '',
    nickname: body.nickname || ('用户' + phone.slice(-4)),
    avatarUrl: '/images/default-avatar.png',
    gender: 0,
    birthday: '',
    role: 'user',
    claimedCoupons: [],
    usedCoupons: []
  };
  users.push(user);
  db.write('users', users);
  const token = db.createToken(user.id, 'user');
  return ok({ token, userInfo: publicUser(user) });
}

// 登录：账号名或手机号 + 密码
function userLogin(body) {
  const account = (body.account || body.username || body.phone || '').trim();
  const password = body.password || '';
  if (!account || !password) return err(400, '请输入账号和密码');
  const users = db.read('users');
  const user = users.find((u) => u.role !== 'admin' && (u.username === account || u.phone === account));
  if (!user || user.password !== password) return err(401, '账号或密码错误');
  const token = db.createToken(user.id, 'user');
  return ok({ token, userInfo: publicUser(user) });
}

function publicUser(u) {
  return {
    id: u.id, username: u.username || '', nickname: u.nickname, avatarUrl: u.avatarUrl,
    phone: u.phone, gender: u.gender, birthday: u.birthday,
    role: u.role || 'user',
    claimedCoupons: u.claimedCoupons || [],
    usedCoupons: u.usedCoupons || []
  };
}

// ---------- 库存工具 ----------
// 多规格商品以 SKU 库存为准；无 SKU 时用商品级库存。扣减时 SKU 与商品级同步，便于列表展示总量。
function findSku(g, spec) {
  if (!g || !Array.isArray(g.skus) || !g.skus.length) return null;
  const name = spec || '默认';
  return g.skus.find((s) => s.name === name) || null;
}

function specStock(g, spec) {
  const sku = findSku(g, spec);
  return sku ? (Number(sku.stock) || 0) : (Number(g.stock) || 0);
}

function decStock(g, spec, qty) {
  const sku = findSku(g, spec);
  if (sku) sku.stock = Math.max(0, (Number(sku.stock) || 0) - qty);
  g.stock = Math.max(0, (Number(g.stock) || 0) - qty);
}

function incStock(g, spec, qty) {
  const sku = findSku(g, spec);
  if (sku) sku.stock = (Number(sku.stock) || 0) + qty;
  g.stock = (Number(g.stock) || 0) + qty;
}

function userProfile(userId) {
  const users = db.read('users');
  const u = users.find((x) => x.id === userId);
  if (!u) return err(404, '用户不存在');
  return ok(publicUser(u));
}

function userUpdate(userId, body) {
  const users = db.read('users');
  const u = users.find((x) => x.id === userId);
  if (!u) return err(404, '用户不存在');
  if (body.nickname !== undefined) u.nickname = body.nickname;
  if (body.avatarUrl !== undefined) u.avatarUrl = body.avatarUrl;
  if (body.gender !== undefined) u.gender = body.gender;
  if (body.birthday !== undefined) u.birthday = body.birthday;
  db.write('users', users);
  return ok(publicUser(u));
}

function userBindPhone(userId, body) {
  const phone = body.phone || '';
  if (!/^1[3-9]\d{9}$/.test(phone)) return err(400, '手机号格式不正确');
  const users = db.read('users');
  const u = users.find((x) => x.id === userId);
  if (!u) return err(404, '用户不存在');
  u.phone = phone;
  db.write('users', users);
  return ok(publicUser(u));
}

// ---------- 商品 ----------
// 分类 = 种子分类 ∪ 商品里实际用到的分类（支持管理员自定义新分类）
function goodsCategories() {
  const { categories } = require('./seed-data');
  const set = [];
  categories.forEach((c) => { if (!set.includes(c)) set.push(c); });
  db.read('goods').forEach((g) => {
    if (g.category && !set.includes(g.category)) set.push(g.category);
  });
  return ok(set);
}

function goodsList(query) {
  let list = db.read('goods');
  if (query.category) list = list.filter((g) => g.category === query.category);
  if (query.keyword) {
    const kw = query.keyword.toLowerCase();
    list = list.filter((g) => (g.name + g.description).toLowerCase().includes(kw));
  }
  if (query.sort === 'price_asc') list.sort((a, b) => a.price - b.price);
  else if (query.sort === 'price_desc') list.sort((a, b) => b.price - a.price);
  else if (query.sort === 'sales_desc') list.sort((a, b) => b.sales - a.sales);

  const page = parseInt(query.page) || 1;
  const pageSize = parseInt(query.pageSize) || 10;
  const total = list.length;
  const paged = list.slice((page - 1) * pageSize, page * pageSize);
  return ok({ list: paged, total, page, pageSize });
}

function goodsDetail(params) {
  const id = parseInt(params.id);
  const g = db.read('goods').find((x) => x.id === id);
  if (!g) return err(404, '商品不存在');
  return ok(g);
}

function goodsRecommend() {
  const list = db.read('goods').filter((g) => g.isRecommend === 1).slice(0, 8);
  return ok(list);
}

// ---------- 购物车 ----------
function cartList(userId) {
  const goods = db.read('goods');
  const list = db.read('carts')
    .filter((c) => c.userId === userId)
    .map((c) => {
      const g = goods.find((x) => x.id === c.goodsId) || {};
      return {
        id: c.id, goodsId: c.goodsId, goodsName: g.name || '已下架',
        image: g.image || '', emoji: g.emoji || '', category: g.category || '',
        price: (c.price !== undefined && c.price !== null) ? c.price : (g.price || 0), spec: c.spec,
        quantity: c.quantity, selected: c.selected
      };
    });
  return ok(list);
}

function cartAdd(userId, body) {
  const goodsId = parseInt(body.goodsId);
  const quantity = parseInt(body.quantity) || 1;
  if (!goodsId) return err(400, '缺少 goodsId');
  const g = db.read('goods').find((x) => x.id === goodsId);
  if (!g) return err(404, '商品不存在');
  const spec = body.spec || '默认';
  const price = (body.price !== undefined && body.price !== null && body.price !== '') ? Number(body.price) : g.price;
  let carts = db.read('carts');
  const exist = carts.find((c) => c.userId === userId && c.goodsId === goodsId && c.spec === spec);
  const inCart = exist ? exist.quantity : 0;
  const available = specStock(g, spec);
  if (inCart + quantity > available) return err(400, '库存不足，仅剩 ' + available + ' 件');
  if (exist) {
    exist.quantity += quantity;
  } else {
    carts.push({ id: db.nextId('carts'), userId, goodsId, spec, price, quantity, selected: 1 });
  }
  db.write('carts', carts);
  return ok({});
}

function cartUpdate(userId, body) {
  const id = parseInt(body.id);
  let carts = db.read('carts');
  const c = carts.find((x) => x.id === id && x.userId === userId);
  if (!c) return err(404, '购物车项不存在');
  if (body.quantity !== undefined) {
    const qty = Math.max(1, parseInt(body.quantity) || 1);
    const g = db.read('goods').find((x) => x.id === c.goodsId);
    if (g) {
      const available = specStock(g, c.spec);
      if (qty > available) return err(400, '库存不足，仅剩 ' + available + ' 件');
    }
    c.quantity = qty;
  }
  if (body.selected !== undefined) c.selected = body.selected;
  db.write('carts', carts);
  return ok({});
}

function cartDelete(userId, params) {
  const id = parseInt(params.id);
  let carts = db.read('carts').filter((x) => !(x.id === id && x.userId === userId));
  db.write('carts', carts);
  return ok({});
}

function cartCheckout(userId, body) {
  const ids = (body.ids || []).map((x) => parseInt(x));
  const goods = db.read('goods');
  const items = db.read('carts')
    .filter((c) => c.userId === userId && ids.includes(c.id))
    .map((c) => {
      const g = goods.find((x) => x.id === c.goodsId) || {};
      return {
        cartId: c.id, goodsId: c.goodsId, goodsName: g.name || '已下架',
        image: g.image || '', emoji: g.emoji || '', category: g.category || '',
        price: (c.price !== undefined && c.price !== null) ? c.price : (g.price || 0), spec: c.spec, quantity: c.quantity
      };
    });
  const totalAmount = items.reduce((s, i) => s + i.price * i.quantity, 0);
  return ok({ items, totalAmount: Number(totalAmount.toFixed(2)) });
}

// ---------- 订单 ----------
function orderCreate(userId, body) {
  const items = body.items || [];
  if (!items.length) return err(400, '购物车为空');
  const addressId = parseInt(body.addressId);
  const addresses = db.read('addresses');
  const addr = addresses.find((a) => a.id === addressId && a.userId === userId);
  if (!addr) return err(400, '收货地址不存在');

  const goods = db.read('goods');
  const carts = db.read('carts');
  let total = 0;
  const orderItems = [];
  // 第一遍：全量校验（库存/价格），避免部分行扣减后中途失败
  for (const it of items) {
    const g = goods.find((x) => x.id === it.goodsId);
    if (!g) return err(404, '商品已下架: ' + it.goodsId);
    const qty = parseInt(it.quantity) || 1;
    const spec = it.spec || '默认';
    if (specStock(g, spec) < qty) return err(400, g.name + ' 库存不足');
    const sku = findSku(g, spec);
    const linePrice = (it.price !== undefined && it.price !== null && it.price !== '') ? Number(it.price) : (sku ? sku.price : g.price);
    total += linePrice * qty;
    orderItems.push({
      goodsId: g.id, goodsName: g.name, image: g.image, emoji: g.emoji, category: g.category,
      price: linePrice, quantity: qty, spec
    });
  }
  // 第二遍：扣减库存（SKU 与商品级同步）
  for (const it of items) {
    const g = goods.find((x) => x.id === it.goodsId);
    const qty = parseInt(it.quantity) || 1;
    decStock(g, it.spec || '默认', qty);
  }

  // 优惠券
  let couponAmount = 0;
  if (body.couponId) {
    const couponId = parseInt(body.couponId);
    const users = db.read('users');
    const u = users.find((x) => x.id === userId);
    const usedList = (u && u.usedCoupons) || [];
    // 校验：必须已领取且未使用过
    if (!u || !u.claimedCoupons || !u.claimedCoupons.includes(couponId)) {
      return err(400, '该优惠券不可用');
    }
    if (usedList.includes(couponId)) {
      return err(400, '该优惠券已使用');
    }
    const coupons = db.read('coupons');
    const coupon = coupons.find((c) => c.id === couponId);
    if (coupon && total >= coupon.threshold) {
      couponAmount = coupon.amount;
      // 标记为已使用：进 usedCoupons；不从 claimedCoupons 移除（终身不可再领）
      u.usedCoupons = [...usedList, couponId];
      db.write('users', users);
    }
  }
  total = Math.max(0, total - couponAmount);

  // 写回库存
  db.write('goods', goods);

  const orderNo = 'XS' + Date.now() + Math.floor(Math.random() * 9000 + 1000);
  const order = {
    id: db.nextId('orders'), userId, orderNo, totalAmount: Number(total.toFixed(2)),
    status: 'pending_payment', addressSnapshot: addr, remark: body.remark || '',
    deliveryTime: body.deliveryTime || '', couponAmount, createdAt: new Date().toISOString()
  };
  const orders = db.read('orders');
  orders.push(order);
  db.write('orders', orders);

  const ois = db.read('order_items');
  orderItems.forEach((oi) => ois.push({ id: db.nextId('order_items'), orderNo, ...oi }));
  db.write('order_items', ois);

  // 清空购物车中已下单项
  const remain = carts.filter((c) => !(c.userId === userId && items.some((it) => it.goodsId === c.goodsId)));
  db.write('carts', remain);

  return ok({ orderNo, totalAmount: order.totalAmount });
}

function decorateOrder(o) {
  const ois = db.read('order_items').filter((x) => x.orderNo === o.orderNo);
  const items = ois.map((i) => ({
    goodsId: i.goodsId, goodsName: i.goodsName, image: i.image, emoji: i.emoji,
    category: i.category, price: i.price, quantity: i.quantity, spec: i.spec
  }));
  // 商品总价 = 各行小计之和（未减优惠）
  const goodsAmount = Number(items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2));
  const couponAmount = Number(o.couponAmount || 0);
  return {
    orderNo: o.orderNo, totalAmount: o.totalAmount, status: o.status,
    remark: o.remark, deliveryTime: o.deliveryTime, createdAt: o.createdAt,
    addressSnapshot: o.addressSnapshot || null,
    couponAmount,
    goodsAmount,
    cancelReason: o.cancelReason || '',
    aftersale: o.aftersale || null,
    itemCount: items.length,
    totalQuantity: items.reduce((s, i) => s + i.quantity, 0),
    items
  };
}

function orderList(userId, query) {
  const status = query.status;
  let orders = db.read('orders').filter((o) => o.userId === userId);
  if (status && status !== 'all') orders = orders.filter((o) => o.status === status);
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(orders.map(decorateOrder));
}

// 订单详情
function orderDetail(userId, params) {
  const o = findUserOrder(userId, params.orderNo);
  if (!o) return err(404, '订单不存在');
  const detail = decorateOrder(o);
  detail.statusText = STATUS_TEXT[o.status] || o.status;
  detail.timeline = buildTimeline(o);
  return ok(detail);
}

// 订单状态中文
const STATUS_TEXT = {
  pending_payment: '待支付', paid: '待发货', shipped: '待收货',
  completed: '已完成', cancelled: '已取消', after_sale: '售后处理中', refunded: '已退款'
};

// 状态时间线（依据状态推导已完成的节点）
function buildTimeline(o) {
  const steps = [
    { key: 'created', label: '提交订单' },
    { key: 'pending_payment', label: '待支付' },
    { key: 'paid', label: '支付成功' },
    { key: 'shipped', label: '配送中' },
    { key: 'completed', label: '已送达' }
  ];
  const order = ['pending_payment', 'paid', 'shipped', 'completed'];
  const curIdx = order.indexOf(o.status === 'after_sale' ? 'completed' : o.status);
  return steps.map((s, i) => ({
    label: s.label,
    // created 节点恒为已完成，其余按当前状态推进
    done: i === 0 || (curIdx >= 0 && i - 1 <= curIdx),
    active: i - 1 === curIdx
  }));
}

function findUserOrder(userId, orderNo) {
  const o = db.read('orders').find((x) => x.orderNo === orderNo && x.userId === userId);
  return o;
}

function orderPay(userId, params) {
  const o = findUserOrder(userId, params.orderNo);
  if (!o) return err(404, '订单不存在');
  if (o.status !== 'pending_payment') return err(400, '订单状态不可支付');
  o.status = 'paid';
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

function orderCancel(userId, params, body) {
  const o = findUserOrder(userId, params.orderNo);
  if (!o) return err(404, '订单不存在');
  if (o.status !== 'pending_payment') return err(400, '仅待支付订单可取消');
  o.status = 'cancelled';
  o.cancelReason = (body && body.reason) || '未填写';
  // 恢复库存（SKU 与商品级同步）
  const goods = db.read('goods');
  const ois = db.read('order_items').filter((x) => x.orderNo === o.orderNo);
  ois.forEach((oi) => {
    const g = goods.find((x) => x.id === oi.goodsId);
    if (g) incStock(g, oi.spec, oi.quantity);
  });
  db.write('goods', goods);
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

function orderConfirm(userId, params) {
  const o = findUserOrder(userId, params.orderNo);
  if (!o) return err(404, '订单不存在');
  if (o.status !== 'paid') return err(400, '仅已支付订单可确认收货');
  o.status = 'completed';
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

function orderAftersale(userId, params, body) {
  const o = findUserOrder(userId, params.orderNo);
  if (!o) return err(404, '订单不存在');
  if (o.status !== 'completed') return err(400, '仅已完成订单可申请售后');
  const reason = (body && body.reason) || '';
  if (!reason) return err(400, '请选择售后原因');
  o.status = 'after_sale';
  o.aftersale = {
    type: (body && body.type) || 'refund',
    reason,
    desc: (body && body.desc) || '',
    status: 'pending',
    reply: '',
    createdAt: new Date().toISOString()
  };
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

// ---------- 地址 ----------
function addressList(userId) {
  const list = db.read('addresses').filter((a) => a.userId === userId);
  return ok(list);
}

function addressAdd(userId, body) {
  const addr = {
    id: db.nextId('addresses'), userId,
    receiver: body.receiver || '', phone: body.phone || '',
    region: body.region || '', detail: body.detail || '',
    isDefault: body.isDefault ? 1 : 0
  };
  if (!addr.receiver || !/^1[3-9]\d{9}$/.test(addr.phone)) return err(400, '收货人或手机号不合法');
  const all = db.read('addresses');
  if (addr.isDefault) all.forEach((a) => { if (a.userId === userId) a.isDefault = 0; });
  all.push(addr);
  db.write('addresses', all);
  return ok(addr);
}

function addressUpdate(userId, params, body) {
  const id = parseInt(params.id);
  const all = db.read('addresses');
  const a = all.find((x) => x.id === id && x.userId === userId);
  if (!a) return err(404, '地址不存在');
  if (body.receiver !== undefined) a.receiver = body.receiver;
  if (body.phone !== undefined) a.phone = body.phone;
  if (body.region !== undefined) a.region = body.region;
  if (body.detail !== undefined) a.detail = body.detail;
  if (body.isDefault) {
    all.forEach((x) => { if (x.userId === userId) x.isDefault = 0; });
    a.isDefault = 1;
  }
  db.write('addresses', all);
  return ok(a);
}

function addressDelete(userId, params) {
  const id = parseInt(params.id);
  const all = db.read('addresses').filter((x) => !(x.id === id && x.userId === userId));
  db.write('addresses', all);
  return ok({});
}

// ---------- 优惠券 ----------
function couponList(userId) {
  const users = db.read('users');
  const u = users.find((x) => x.id === userId);
  const claimed = (u && u.claimedCoupons) || [];
  const used = (u && u.usedCoupons) || [];
  const list = db.read('coupons').map((c) => ({
    id: c.id, name: c.name, amount: c.amount, threshold: c.threshold,
    total: c.total || 0,
    claimedCount: c.claimed || 0,
    soldOut: (c.total || 0) > 0 && (c.claimed || 0) >= (c.total || 0),
    claimed: claimed.includes(c.id),
    used: used.includes(c.id)
  }));
  return ok(list);
}

function couponClaim(userId, params) {
  const id = parseInt(params.id);
  const coupons = db.read('coupons');
  const c = coupons.find((x) => x.id === id);
  if (!c) return err(404, '优惠券不存在');
  if ((c.total || 0) > 0 && (c.claimed || 0) >= c.total) return err(400, '优惠券已抢光');
  const users = db.read('users');
  const u = users.find((x) => x.id === userId);
  if (!u) return err(404, '用户不存在');
  if (u.claimedCoupons.includes(id)) return err(400, '已领取过该券');
  u.claimedCoupons.push(id);
  c.claimed = (c.claimed || 0) + 1;
  db.write('users', users);
  db.write('coupons', coupons);
  return ok({});
}

// ---------- 管理员登录 ----------
function adminLogin(body) {
  const username = (body.username || '').trim();
  const password = body.password || '';
  const users = db.read('users');
  const u = users.find((x) => x.username === username && x.role === 'admin');
  if (!u || u.password !== password) return err(401, '管理员账号或密码错误');
  const token = db.createToken(u.id, 'admin');
  return ok({ token, userInfo: publicUser(u) });
}

// ---------- 收藏（后端化） ----------
function favoritesJoin(userId) {
  const goods = db.read('goods');
  const favs = db.read('favorites').filter((f) => f.userId === userId);
  return favs.map((f) => {
    const g = goods.find((x) => x.id === f.goodsId) || {};
    return {
      id: f.goodsId,
      name: g.name || '已下架',
      price: g.price || 0,
      originalPrice: g.originalPrice || 0,
      image: g.image || '',
      unit: g.unit || '',
      origin: g.origin || '',
      tag: g.tag || '',
      category: g.category || '',
      sales: g.sales || 0,
      favoritedAt: f.createdAt
    };
  });
}

function favoritesList(userId) {
  return ok(favoritesJoin(userId));
}

function favoritesToggle(userId, body) {
  const goodsId = parseInt(body.goodsId);
  if (!goodsId) return err(400, '缺少 goodsId');
  const g = db.read('goods').find((x) => x.id === goodsId);
  if (!g) return err(404, '商品不存在');
  let favs = db.read('favorites');
  const idx = favs.findIndex((f) => f.userId === userId && f.goodsId === goodsId);
  let favorited;
  if (idx >= 0) {
    favs.splice(idx, 1);
    favorited = false;
  } else {
    favs.push({ id: db.nextId('favorites'), userId, goodsId, createdAt: new Date().toISOString() });
    favorited = true;
  }
  db.write('favorites', favs);
  return ok({ favorited });
}

function favoritesRemove(userId, params) {
  const goodsId = parseInt(params.goodsId);
  const favs = db.read('favorites').filter((f) => !(f.userId === userId && f.goodsId === goodsId));
  db.write('favorites', favs);
  return ok({});
}

function favoritesCheck(userId, query) {
  const goodsId = parseInt(query.goodsId);
  const favs = db.read('favorites');
  const favorited = favs.some((f) => f.userId === userId && f.goodsId === goodsId);
  return ok({ favorited });
}

// ---------- 管理端 ----------
function adminStats() {
  const orders = db.read('orders');
  const users = db.read('users').filter((u) => u.role !== 'admin');
  const goods = db.read('goods');
  const paid = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'pending_payment');
  const gmv = paid.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const byStatus = {};
  orders.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
  return ok({
    userCount: users.length,
    goodsCount: goods.length,
    orderCount: orders.length,
    gmv: Number(gmv.toFixed(2)),
    byStatus
  });
}

function adminGoodsList(query) {
  let list = db.read('goods');
  if (query.keyword) {
    const kw = query.keyword.toLowerCase();
    list = list.filter((g) => (g.name + g.description).toLowerCase().includes(kw));
  }
  if (query.category) list = list.filter((g) => g.category === query.category);
  return ok(list);
}

function buildSkusFromBody(b) {
  const base = { name: b.unit || '默认', price: Number(b.price) || 0, stock: parseInt(b.stock) || 0 };
  return [base];
}

function normalizeGoods(body, id) {
  return {
    id,
    name: body.name || '未命名商品',
    category: body.category || '蔬菜',
    price: Number(body.price) || 0,
    originalPrice: Number(body.originalPrice) || 0,
    stock: parseInt(body.stock) || 0,
    emoji: body.emoji || '🛒',
    unit: body.unit || '份',
    origin: body.origin || '',
    tag: body.tag || '',
    description: body.description || '',
    isRecommend: body.isRecommend ? 1 : 0,
    sales: parseInt(body.sales) || 0,
    image: body.image || '/images/goods/goods-1.png',
    skus: (Array.isArray(body.skus) && body.skus.length) ? body.skus : buildSkusFromBody(body)
  };
}

function adminGoodsCreate(body) {
  const goods = db.read('goods');
  const g = normalizeGoods(body, db.nextId('goods'));
  goods.push(g);
  db.write('goods', goods);
  return ok(g);
}

function adminGoodsUpdate(params, body) {
  const id = parseInt(params.id);
  const goods = db.read('goods');
  const g = goods.find((x) => x.id === id);
  if (!g) return err(404, '商品不存在');
  ['name', 'category', 'emoji', 'unit', 'origin', 'tag', 'description', 'image'].forEach((k) => {
    if (body[k] !== undefined) g[k] = body[k];
  });
  if (body.price !== undefined) g.price = Number(body.price);
  if (body.originalPrice !== undefined) g.originalPrice = Number(body.originalPrice);
  if (body.stock !== undefined) g.stock = parseInt(body.stock);
  if (body.sales !== undefined) g.sales = parseInt(body.sales);
  if (body.isRecommend !== undefined) g.isRecommend = body.isRecommend ? 1 : 0;
  if (Array.isArray(body.skus) && body.skus.length) g.skus = body.skus;
  db.write('goods', goods);
  return ok(g);
}

function adminGoodsDelete(params) {
  const id = parseInt(params.id);
  const goods = db.read('goods').filter((x) => x.id !== id);
  db.write('goods', goods);
  return ok({});
}

function adminOrdersList(query) {
  let orders = db.read('orders');
  if (query.status && query.status !== 'all') orders = orders.filter((o) => o.status === query.status);
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(orders.map((o) => Object.assign(decorateOrder(o), { userId: o.userId })));
}

function adminOrderShip(params) {
  const o = db.read('orders').find((x) => x.orderNo === params.orderNo);
  if (!o) return err(404, '订单不存在');
  if (o.status !== 'paid') return err(400, '仅已支付订单可发货');
  o.status = 'shipped';
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

function adminOrderStatus(params, body) {
  const o = db.read('orders').find((x) => x.orderNo === params.orderNo);
  if (!o) return err(404, '订单不存在');
  const status = body.status;
  const allowed = ['pending_payment', 'paid', 'shipped', 'completed', 'cancelled', 'after_sale'];
  if (!allowed.includes(status)) return err(400, '非法状态');
  o.status = status;
  if (status === 'cancelled') {
    const goods = db.read('goods');
    const ois = db.read('order_items').filter((x) => x.orderNo === o.orderNo);
    ois.forEach((oi) => {
      const g = goods.find((x) => x.id === oi.goodsId);
      if (g) incStock(g, oi.spec, oi.quantity);
    });
    db.write('goods', goods);
  }
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

function adminUsersList() {
  const users = db.read('users').filter((u) => u.role !== 'admin').map((u) => publicUser(u));
  return ok(users);
}

function adminCouponsList() {
  return ok(db.read('coupons'));
}

function adminCouponCreate(body) {
  const coupon = {
    id: db.nextId('coupons'),
    name: body.name || '优惠券',
    amount: Number(body.amount) || 0,
    threshold: Number(body.threshold) || 0,
    total: parseInt(body.total) || 0,
    claimed: 0
  };
  const coupons = db.read('coupons');
  coupons.push(coupon);
  db.write('coupons', coupons);
  return ok(coupon);
}

function adminCouponUpdate(params, body) {
  const id = parseInt(params.id);
  const coupons = db.read('coupons');
  const c = coupons.find((x) => x.id === id);
  if (!c) return err(404, '优惠券不存在');
  if (body.name !== undefined) c.name = body.name;
  if (body.amount !== undefined) c.amount = Number(body.amount);
  if (body.threshold !== undefined) c.threshold = Number(body.threshold);
  if (body.total !== undefined) c.total = parseInt(body.total);
  db.write('coupons', coupons);
  return ok(c);
}

function adminCouponDelete(params) {
  const id = parseInt(params.id);
  const coupons = db.read('coupons').filter((x) => x.id !== id);
  db.write('coupons', coupons);
  return ok({});
}

// ---- 管理端：图片上传（base64 → 保存到 server/uploads） ----
const fs = require('fs');
const path = require('path');

function adminUpload(body) {
  const data = (body && body.data) || '';
  const m = /^data:image\/(png|jpe?g|webp);base64,([\s\S]+)$/.exec(data);
  if (!m) return err(400, '图片数据格式不正确');
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  let buf;
  try { buf = Buffer.from(m[2], 'base64'); } catch (e) { buf = null; }
  if (!buf || !buf.length) return err(400, '图片内容为空');
  if (buf.length > 5 * 1024 * 1024) return err(400, '图片过大（超过 5MB）');
  const dir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const name = 'img-' + Date.now() + '-' + Math.floor(Math.random() * 9000 + 1000) + '.' + ext;
  fs.writeFileSync(path.join(dir, name), buf);
  return ok({ url: '/api/uploads/' + name });
}

// ---- 管理端：售后处理 ----
function adminAftersales(query) {
  let orders = db.read('orders').filter((o) => o.status === 'after_sale');
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(orders.map((o) => Object.assign(decorateOrder(o), { userId: o.userId })));
}

function adminAftersaleHandle(params, body) {
  const o = db.read('orders').find((x) => x.orderNo === params.orderNo);
  if (!o) return err(404, '订单不存在');
  if (o.status !== 'after_sale') return err(400, '该订单没有待处理的售后申请');
  const action = body.action; // approve=同意退款 | reject=驳回
  if (action !== 'approve' && action !== 'reject') return err(400, '处理动作不合法');
  o.aftersale = Object.assign({}, o.aftersale, {
    status: action === 'approve' ? 'approved' : 'rejected',
    reply: body.reply || '',
    handledAt: new Date().toISOString()
  });
  if (action === 'approve') {
    o.status = 'refunded';
    // 同意退款：恢复库存
    const goods = db.read('goods');
    const ois = db.read('order_items').filter((x) => x.orderNo === o.orderNo);
    ois.forEach((oi) => {
      const g = goods.find((x) => x.id === oi.goodsId);
      if (g) incStock(g, oi.spec, oi.quantity);
    });
    db.write('goods', goods);
  } else {
    o.status = 'completed';
  }
  const orders = db.read('orders');
  const idx = orders.findIndex((x) => x.orderNo === o.orderNo);
  orders[idx] = o;
  db.write('orders', orders);
  return ok({});
}

// ---- 管理端：用户增删改查 ----
function adminUserUpdate(params, body) {
  const id = parseInt(params.id);
  const users = db.read('users');
  const u = users.find((x) => x.id === id);
  if (!u) return err(404, '用户不存在');
  if (body.nickname !== undefined) u.nickname = body.nickname;
  if (body.phone !== undefined) u.phone = body.phone;
  if (body.gender !== undefined) u.gender = body.gender;
  if (body.birthday !== undefined) u.birthday = body.birthday;
  db.write('users', users);
  return ok(publicUser(u));
}

function adminUserDelete(params) {
  const id = parseInt(params.id);
  const users = db.read('users');
  const target = users.find((x) => x.id === id);
  if (!target) return err(404, '用户不存在');
  if (target.role === 'admin') return err(400, '不能删除管理员账号');
  db.write('users', users.filter((x) => x.id !== id));
  return ok({});
}

// ---- 反馈 / 用户需求 ----
function feedbackCreate(userId, body) {
  const content = (body.content || '').trim();
  if (!content) return err(400, '请填写反馈内容');
  const fb = {
    id: db.nextId('feedbacks'),
    userId,
    type: body.type || '需求建议',
    content,
    status: 'pending',
    reply: '',
    createdAt: new Date().toISOString()
  };
  const list = db.read('feedbacks');
  list.push(fb);
  db.write('feedbacks', list);
  return ok(fb);
}

function feedbackList(userId) {
  const list = db.read('feedbacks')
    .filter((f) => f.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(list);
}

function adminFeedbackList(query) {
  let list = db.read('feedbacks');
  if (query.status && query.status !== 'all') list = list.filter((f) => f.status === query.status);
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(list);
}

function adminFeedbackReply(params, body) {
  const id = parseInt(params.id);
  const list = db.read('feedbacks');
  const f = list.find((x) => x.id === id);
  if (!f) return err(404, '反馈不存在');
  f.reply = body.reply || '';
  f.status = 'handled';
  f.handledAt = new Date().toISOString();
  db.write('feedbacks', list);
  return ok(f);
}

module.exports = {
  userLogin, userRegister, userProfile, userUpdate, userBindPhone,
  goodsCategories, goodsList, goodsDetail, goodsRecommend,
  cartList, cartAdd, cartUpdate, cartDelete, cartCheckout,
  orderCreate, orderList, orderDetail, orderPay, orderCancel, orderConfirm, orderAftersale,
  addressList, addressAdd, addressUpdate, addressDelete,
  couponList, couponClaim,
  adminLogin,
  favoritesList, favoritesToggle, favoritesRemove, favoritesCheck,
  adminStats, adminGoodsList, adminGoodsCreate, adminGoodsUpdate, adminGoodsDelete,
  adminOrdersList, adminOrderShip, adminOrderStatus,
  adminUsersList, adminUserUpdate, adminUserDelete, adminUpload,
  adminCouponsList, adminCouponCreate, adminCouponUpdate, adminCouponDelete,
  adminAftersales, adminAftersaleHandle,
  feedbackCreate, feedbackList, adminFeedbackList, adminFeedbackReply
};
