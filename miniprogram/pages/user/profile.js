const userApi = require('../../apis/user');
const couponApi = require('../../apis/coupon');
const favoriteApi = require('../../apis/favorite');

Page({
  data: {
    userInfo: null,
    coupons: [],
    couponCount: 0,
    favCount: 0
  },
  onShow() {
    this.setData({ userInfo: wx.getStorageSync('userInfo') || null });
    if (wx.getStorageSync('token')) {
      couponApi.list()
        .then((list) => {
          const mine = (list || []).filter((c) => c.claimed && !c.used);
          this.setData({ coupons: mine, couponCount: mine.length });
        })
        .catch(() => {});
      favoriteApi.list()
        .then((list) => this.setData({ favCount: (list || []).length }))
        .catch(() => {});
    } else {
      this.setData({ coupons: [], couponCount: 0, favCount: 0 });
    }
  },
  goOrders(e) {
    const status = e.currentTarget.dataset.status || '';
    wx.navigateTo({ url: '/pages/order/list?status=' + status });
  },
  goAddress() {
    wx.navigateTo({ url: '/pages/address/list' });
  },
  goCoupon() {
    wx.navigateTo({ url: '/pages/coupon/list' });
  },
  goFavorite() {
    wx.navigateTo({ url: '/pages/favorite/list' });
  },
  goFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  },
  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/login' });
  },
  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },
  // 点击头像 / 昵称 → 个人信息编辑页
  goEdit() {
    if (!this.data.userInfo) { this.goLogin(); return; }
    wx.navigateTo({
      url: '/pages/user/edit',
      fail: (err) => {
        // 常见于页面未注册/未重新编译
        wx.showToast({ title: '打开失败：' + ((err && err.errMsg) || ''), icon: 'none', duration: 2500 });
      }
    });
  },
  bindPhone() {
    wx.showModal({
      title: '绑定手机号',
      editable: true,
      placeholderText: '请输入手机号',
      success: (r) => {
        const phone = (r.content || '').trim();
        if (r.confirm && /^1[3-9]\d{9}$/.test(phone)) {
          userApi.bindPhone(phone)
            .then((d) => {
              wx.setStorageSync('userInfo', d);
              this.setData({ userInfo: d });
              wx.showToast({ title: '已绑定' });
            })
            .catch(() => {});
        } else if (r.confirm) {
          wx.showToast({ title: '手机号格式不正确', icon: 'none' });
        }
      }
    });
  },
  logout() {
    wx.removeStorageSync('token');
    wx.removeStorageSync('userInfo');
    wx.removeStorageSync('selectedAddressId');
    this.setData({ userInfo: null });
    wx.switchTab({ url: '/pages/index/index' });
  }
});
