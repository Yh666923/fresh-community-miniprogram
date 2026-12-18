const adminApi = require('../../apis/admin');

const STATUS_LABEL = {
  pending_payment: '待支付', paid: '待发货', shipped: '待收货',
  completed: '已完成', cancelled: '已取消', after_sale: '售后中'
};

Page({
  data: {
    list: [],
    tab: 'all',
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'paid', label: '待发货' },
      { key: 'shipped', label: '待收货' },
      { key: 'completed', label: '已完成' },
      { key: 'cancelled', label: '已取消' }
    ],
    statusLabel: STATUS_LABEL
  },
  onShow() { this.guard(); },
  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') { wx.reLaunch({ url: '/pages/admin/login' }); return; }
    this.load();
  },
  load() {
    adminApi.ordersList({ status: this.data.tab })
      .then((list) => this.setData({ list }))
      .catch(() => {});
  },
  onTab(e) {
    const tab = e.currentTarget.dataset.key;
    if (tab === this.data.tab) return;
    this.setData({ tab }, () => this.load());
  },
  ship(e) {
    const orderNo = e.currentTarget.dataset.no;
    wx.showModal({
      title: '发货',
      content: '确认将该订单标记为已发货？',
      success: (r) => { if (r.confirm) adminApi.orderShip(orderNo).then(() => this.load()).catch(() => {}); }
    });
  },
  complete(e) {
    const orderNo = e.currentTarget.dataset.no;
    adminApi.orderStatus(orderNo, 'completed')
      .then(() => this.load())
      .catch(() => {});
  },
  noop() {}
});
