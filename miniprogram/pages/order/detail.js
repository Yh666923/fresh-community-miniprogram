const orderApi = require('../../apis/order');
const { formatTime, statusText } = require('../../utils/format');

// 不同状态下的顶部提示语
const STATUS_TIP = {
  pending_payment: '请在 30 分钟内完成支付，超时订单自动取消',
  paid: '商家正在拣货，预计今日送达',
  shipped: '骑手已取货，正在配送途中',
  completed: '订单已完成，感谢您的支持',
  cancelled: '订单已取消，库存已退回',
  after_sale: '售后申请已提交，客服将在 24 小时内处理',
  refunded: '退款已完成，请注意查收'
};

// 取消原因（与订单列表保持一致）
const CANCEL_REASONS = ['不想要了', '下错单了', '重复下单', '地址填错', '配送太慢', '其他'];

Page({
  data: {
    order: null,
    loading: true,
    statusText: '',
    statusTip: '',
    createdText: '',
    canPay: false,
    canCancel: false,
    canConfirm: false,
    canAftersale: false
  },

  onLoad(options) {
    this.orderNo = options.orderNo || '';
    this.from = options.from || '';
  },

  onShow() {
    // 支付等操作返回后需要刷新状态
    this.load();
  },

  onPullDownRefresh() {
    this.load(() => wx.stopPullDownRefresh());
  },

  load(cb) {
    if (!this.orderNo) {
      this.setData({ loading: false });
      if (cb) cb();
      return;
    }
    this.setData({ loading: true });
    orderApi.detail(this.orderNo)
      .then((o) => {
        if (!o) return;
        // 逐项小计
        (o.items || []).forEach((it) => {
          it.subtotal = Number((it.price * it.quantity).toFixed(2));
        });
        const st = o.status;
        this.setData({
          order: o,
          loading: false,
          statusText: o.statusText || statusText(st),
          statusTip: STATUS_TIP[st] || '',
          createdText: formatTime(o.createdAt),
          canPay: st === 'pending_payment',
          canCancel: st === 'pending_payment',
          canConfirm: st === 'paid' || st === 'shipped',
          canAftersale: st === 'completed'
        });
        wx.setNavigationBarTitle({ title: '订单详情' });
      })
      .catch((e) => {
        this.setData({ loading: false });
        wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
      })
      .then(() => {
        if (cb) cb();
      });
  },

  // 复制订单号
  copyOrderNo() {
    if (!this.data.order) return;
    wx.setClipboardData({
      data: this.data.order.orderNo,
      success: () => wx.showToast({ title: '订单号已复制', icon: 'none' })
    });
  },

  onTapGoods(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/goods/detail?id=' + id });
  },

  // 去支付（模拟）
  onPay() {
    const o = this.data.order;
    if (!o) return;
    wx.showModal({
      title: '模拟支付',
      content: '需支付 ¥' + o.totalAmount + '，确认支付？',
      confirmText: '确认支付',
      success: (r) => {
        if (!r.confirm) return;
        orderApi.pay(o.orderNo)
          .then(() => {
            wx.showToast({ title: '支付成功' });
            this.load();
          })
          .catch(() => {});
      }
    });
  },

  onCancel() {
    const o = this.data.order;
    if (!o) return;
    wx.showActionSheet({
      itemList: CANCEL_REASONS,
      success: (res) => {
        orderApi.cancel(o.orderNo, CANCEL_REASONS[res.tapIndex])
          .then(() => {
            wx.showToast({ title: '已取消', icon: 'none' });
            this.load();
          })
          .catch(() => {});
      }
    });
  },

  onConfirm() {
    const o = this.data.order;
    if (!o) return;
    wx.showModal({
      title: '确认收货',
      content: '确认已收到全部商品？',
      success: (r) => {
        if (!r.confirm) return;
        orderApi.confirm(o.orderNo)
          .then(() => {
            wx.showToast({ title: '已确认收货' });
            this.load();
          })
          .catch(() => {});
      }
    });
  },

  onAftersale() {
    const o = this.data.order;
    if (!o) return;
    wx.navigateTo({ url: '/pages/order/aftersale?orderNo=' + o.orderNo });
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
