const cartApi = require('../../apis/cart');
const orderApi = require('../../apis/order');
const addressApi = require('../../apis/address');
const couponApi = require('../../apis/coupon');
const goodsApi = require('../../apis/goods');

// 分类主题渐变
const CAT_BG = {
  '蔬菜': 'linear-gradient(135deg,#eafaf0,#c6f0d8)',
  '水果': 'linear-gradient(135deg,#fff0f0,#ffd6d6)',
  '肉类': 'linear-gradient(135deg,#fdeee9,#f8d2c4)',
  '蛋奶': 'linear-gradient(135deg,#fff9e8,#ffeab8)',
  '水产': 'linear-gradient(135deg,#e9f4ff,#c8e2ff)',
  '粮油': 'linear-gradient(135deg,#fdf6e8,#f3e2bd)'
};
const DEFAULT_BG = 'linear-gradient(135deg,#f5f7f5,#e8ece8)';

function withBg(items) {
  return (items || []).map((i) =>
    Object.assign({}, i, { bg: CAT_BG[i.category] || DEFAULT_BG, emoji: i.emoji || '🛒' })
  );
}

function safeDecode(v) {
  if (!v || typeof v !== 'string') return v;
  if (!v.includes('%')) return v;
  try { return decodeURIComponent(v); } catch (e) { return v; }
}

// 生成可选配送时段：今日 + 明日，按小时切分；今日自动过滤已开始的时段
function buildTimeSlots() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today.getTime() + 86400000);
  const fmt = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const curHour = now.getHours();
  const slots = [];
  [['今日', today, curHour], ['明日', tomorrow, -1]].forEach((d) => {
    const prefix = d[0], date = d[1], refHour = d[2];
    for (let h = 8; h < 21; h++) {
      // 今日跳过已经过去的时段（当前小时 >= 时段起始小时）
      if (refHour >= 0 && curHour >= h) continue;
      const s = String(h).padStart(2, '0'), e = String(h + 1).padStart(2, '0');
      slots.push({
        label: prefix + ' ' + s + ':00-' + e + ':00',
        value: fmt(date) + ' ' + s + ':00-' + e + ':00'
      });
    }
  });
  return slots;
}

Page({
  data: {
    mode: 'cart',
    ids: [],
    buy: null,
    items: [],
    totalAmount: 0,
    payAmount: 0,
    address: null,
    coupons: [],
    selectedCoupon: null,
    deliveryTime: '今日达',
    deliveryOptions: ['今日达', '明日达', '指定时段'],
    showSlotModal: false,
    timeSlots: [],
    selectedSlot: '',
    selectedSlotLabel: '',
    remark: ''
  },
  onLoad(options) {
    if (options.ids) {
      this.setData({ mode: 'cart', ids: options.ids.split(',').filter(Boolean) });
    } else if (options.buyNow) {
      this.setData({
        mode: 'buyNow',
        buy: { goodsId: Number(options.goodsId), quantity: Number(options.quantity) || 1, spec: safeDecode(options.spec) || '默认' }
      });
    }
  },
  onShow() {
    this.setData({ timeSlots: buildTimeSlots() });
    this.loadAddress();
    this.loadItems();
  },
  loadAddress() {
    addressApi.list()
      .then((list) => {
        const selId = wx.getStorageSync('selectedAddressId');
        let def = null;
        if (selId) def = list.find((a) => a.id === selId) || null;
        if (!def) def = list.find((a) => a.isDefault) || list[0] || null;
        this.setData({ address: def });
      })
      .catch(() => {});
  },
  loadItems() {
    if (this.data.mode === 'cart') {
      cartApi.checkout(this.data.ids)
        .then((res) => {
          this.setData({ items: withBg(res.items), totalAmount: res.totalAmount, payAmount: res.totalAmount, selectedCoupon: null });
          this.loadCoupons();
        })
        .catch(() => {});
    } else {
      const { goodsId, quantity, spec } = this.data.buy;
      goodsApi.detail(goodsId)
        .then((g) => {
          // 立即购买：按所选真实 SKU 价格计价（不能取商品基础价）
          const skus = (g.skus && g.skus.length) ? g.skus : [{ name: g.unit || '默认', price: g.price, stock: g.stock }];
          const sku = skus.find((s) => s.name === spec) || skus[0];
          const price = sku.price;
          const item = { goodsId, goodsName: g.name, image: g.image, emoji: g.emoji, category: g.category, price, spec, quantity };
          const total = Number((price * quantity).toFixed(2));
          this.setData({ items: withBg([item]), totalAmount: total, payAmount: total, selectedCoupon: null });
          this.loadCoupons();
        })
        .catch(() => {});
    }
  },
  loadCoupons() {
    couponApi.list()
      .then((list) => this.setData({ coupons: list }))
      .catch(() => {});
  },
  chooseAddress() {
    wx.navigateTo({ url: '/pages/address/list?select=1' });
  },
  chooseCoupon() {
    const usable = this.data.coupons.filter((c) => c.claimed && c.threshold <= this.data.totalAmount);
    if (!usable.length) { wx.showToast({ title: '暂无可用优惠券', icon: 'none' }); return; }
    const labels = usable.map((c) => c.name + ' 减' + c.amount);
    wx.showActionSheet({
      itemList: labels,
      success: (r) => {
        const c = usable[r.tapIndex];
        // 金额做两位小数处理，避免 16.9 - 3 = 13.899999999999999 的浮点精度问题
        this.setData({ selectedCoupon: c, payAmount: Math.max(0, Number((this.data.totalAmount - c.amount).toFixed(2))) });
      }
    });
  },
  onDelivery(e) {
    const opt = this.data.deliveryOptions[e.currentTarget.dataset.i];
    // 选“指定时段”弹出底部时段选择，其它项直接设定并清空已选时段
    if (opt === '指定时段') {
      this.setData({ deliveryTime: opt, showSlotModal: true });
    } else {
      this.setData({ deliveryTime: opt, showSlotModal: false });
    }
  },
  onPickSlot(e) {
    const s = this.data.timeSlots[e.currentTarget.dataset.idx];
    if (!s) return;
    this.setData({ selectedSlot: s.value, selectedSlotLabel: s.label, showSlotModal: false });
  },
  openSlotModal() {
    // 重新计算时段，保证进入弹层时是最新的可选时段
    this.setData({ timeSlots: buildTimeSlots(), showSlotModal: true });
  },
  closeSlotModal() {
    this.setData({ showSlotModal: false });
  },
  onRemark(e) {
    this.setData({ remark: e.detail.value });
  },
  onSubmit() {
    if (!this.data.address) { wx.showToast({ title: '请先选择收货地址', icon: 'none' }); return; }
    // 指定时段需选具体时段
    let deliveryTime = this.data.deliveryTime;
    if (deliveryTime === '指定时段') {
      if (!this.data.selectedSlot) { wx.showToast({ title: '请选择配送时段', icon: 'none' }); return; }
      deliveryTime = this.data.selectedSlotLabel;
    }
    const payload = {
      items: this.data.items.map((i) => ({ goodsId: i.goodsId, quantity: i.quantity, spec: i.spec, price: i.price })),
      addressId: this.data.address.id,
      couponId: this.data.selectedCoupon ? this.data.selectedCoupon.id : null,
      remark: this.data.remark,
      deliveryTime: deliveryTime
    };
    wx.showLoading({ title: '提交中' });
    orderApi.create(payload)
      .then((res) => {
        wx.hideLoading();
        wx.showModal({
          title: '下单成功',
          content: '应付 ¥' + this.data.payAmount + '，是否立即支付？',
          confirmText: '立即支付',
          success: (r) => {
            if (r.confirm) {
              orderApi.pay(res.orderNo)
                .then(() => {
                  wx.showToast({ title: '支付成功', icon: 'success' });
                  setTimeout(() => wx.redirectTo({ url: '/pages/order/list?status=paid' }), 700);
                })
                .catch(() => {});
            } else {
              wx.redirectTo({ url: '/pages/order/list?status=pending_payment' });
            }
          }
        });
      })
      .catch(() => wx.hideLoading());
  }
});
