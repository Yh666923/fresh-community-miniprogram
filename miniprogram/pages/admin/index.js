const adminApi = require('../../apis/admin');

Page({
  data: {
    stats: null,
    statusList: [
      { key: 'pending_payment', label: '待支付' },
      { key: 'paid', label: '待发货' },
      { key: 'shipped', label: '待收货' },
      { key: 'completed', label: '已完成' },
      { key: 'cancelled', label: '已取消' },
      { key: 'after_sale', label: '售后中' },
      { key: 'refunded', label: '已退款' }
    ]
  },
  onShow() {
    this.guard();
  },
  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') {
      wx.reLaunch({ url: '/pages/admin/login' });
      return;
    }
    this.loadStats();
  },
  loadStats() {
    adminApi.stats()
      .then((s) => this.setData({ stats: s }))
      .catch(() => {});
  },
  go(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url });
  },
  logout() {
    wx.removeStorageSync('token');
    wx.removeStorageSync('userInfo');
    getApp().globalData.token = '';
    getApp().globalData.userInfo = null;
    wx.reLaunch({ url: '/pages/admin/login' });
  }
});
