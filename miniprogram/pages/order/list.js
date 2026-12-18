const orderApi = require('../../apis/order');
const { statusText } = require('../../utils/format');

// 取消原因（与售后原因分列）
const CANCEL_REASONS = ['不想要了', '下错单了', '重复下单', '地址填错', '配送太慢', '其他'];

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

Page({
  data: {
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'pending_payment', label: '待支付' },
      { key: 'paid', label: '待收货' },
      { key: 'completed', label: '已完成' },
      { key: 'after_sale', label: '售后' }
    ],
    current: 'all',
    list: []
  },
  onLoad(options) {
    if (options.status) this.setData({ current: options.status });
  },
  onShow() {
    this.load();
  },
  switchTab(e) {
    this.setData({ current: e.currentTarget.dataset.key });
    this.load();
  },
  goDetail(e) {
    const no = e.currentTarget.dataset.no;
    if (no) wx.navigateTo({ url: '/pages/order/detail?orderNo=' + no });
  },
  load() {
    orderApi.list(this.data.current)
      .then((list) => {
        list.forEach((o) => {
          o.statusText = statusText(o.status);
          (o.items || []).forEach((g) => {
            g.bg = CAT_BG[g.category] || DEFAULT_BG;
            if (!g.emoji) g.emoji = '🛒';
          });
        });
        this.setData({ list });
      })
      .catch(() => {});
  },
  onPay(e) {
    const no = e.currentTarget.dataset.no;
    wx.showModal({
      title: '支付', content: '确认支付该订单？',
      success: (r) => {
        if (r.confirm) orderApi.pay(no).then(() => { wx.showToast({ title: '支付成功' }); this.load(); }).catch(() => {});
      }
    });
  },
  // 取消订单：先选原因，再提交
  onCancel(e) {
    const no = e.currentTarget.dataset.no;
    wx.showActionSheet({
      itemList: CANCEL_REASONS,
      success: (res) => {
        const reason = CANCEL_REASONS[res.tapIndex];
        orderApi.cancel(no, reason)
          .then(() => { wx.showToast({ title: '已取消' }); this.load(); })
          .catch(() => {});
      }
    });
  },
  onConfirm(e) {
    const no = e.currentTarget.dataset.no;
    orderApi.confirm(no).then(() => { wx.showToast({ title: '已确认收货' }); this.load(); }).catch(() => {});
  },
  // 申请售后：跳转售后申请页（选原因 + 描述）
  onAftersale(e) {
    const no = e.currentTarget.dataset.no;
    if (no) wx.navigateTo({ url: '/pages/order/aftersale?orderNo=' + no });
  }
});
