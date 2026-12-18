const orderApi = require('../../apis/order');

const TYPES = [
  { key: 'refund', label: '仅退款' },
  { key: 'return', label: '退货退款' },
  { key: 'exchange', label: '换货' }
];
const REASONS = ['商品不新鲜', '商品与描述不符', '缺斤少两', '包装破损', '配送超时', '商品损坏', '其他'];

Page({
  data: {
    orderNo: '',
    order: null,
    types: TYPES,
    reasons: REASONS,
    type: 'refund',
    reason: '',
    desc: '',
    submitting: false
  },

  onLoad(options) {
    this.orderNo = options.orderNo || '';
    if (this.orderNo) {
      orderApi.detail(this.orderNo)
        .then((o) => {
          (o.items || []).forEach((it) => { it.subtotal = Number((it.price * it.quantity).toFixed(2)); });
          this.setData({ order: o });
        })
        .catch(() => {});
    }
  },

  pickType(e) { this.setData({ type: e.currentTarget.dataset.key }); },
  pickReason(e) { this.setData({ reason: e.currentTarget.dataset.r }); },
  onDesc(e) { this.setData({ desc: e.detail.value }); },

  submit() {
    if (this.data.submitting) return;
    if (!this.data.reason) return wx.showToast({ title: '请选择售后原因', icon: 'none' });
    this.setData({ submitting: true });
    orderApi.aftersale(this.orderNo, { reason: this.data.reason, desc: this.data.desc, type: this.data.type })
      .then(() => {
        wx.showToast({ title: '售后已提交', icon: 'success' });
        setTimeout(() => {
          const pages = getCurrentPages();
          if (pages.length > 1) wx.navigateBack();
          else wx.redirectTo({ url: '/pages/order/detail?orderNo=' + this.orderNo });
        }, 700);
      })
      .catch(() => {})
      .then(() => this.setData({ submitting: false }));
  }
});
