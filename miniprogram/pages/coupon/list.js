const couponApi = require('../../apis/coupon');

// 券的展示文案（后端只存 name/amount/threshold）
function decorate(c) {
  return Object.assign({}, c, {
    thresholdText: c.threshold > 0 ? '满' + c.threshold + '元可用' : '无门槛使用',
    validText: '自领取之日起 30 天内有效'
  });
}

Page({
  data: {
    tab: 'all', // all=可领取 | mine=我的券包
    all: [],
    mine: [],
    loading: true
  },

  onLoad() {
    this.load();
  },

  onShow() {
    this.load();
  },

  onPullDownRefresh() {
    this.load(() => wx.stopPullDownRefresh());
  },

  load(cb) {
    couponApi.list()
      .then((list) => {
        const arr = (list || []).map(decorate);
        this.setData({ all: arr, mine: arr.filter((c) => c.claimed && !c.used), loading: false });
      })
      .catch(() => {
        this.setData({ loading: false });
      })
      .then(() => {
        if (cb) cb();
      });
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },

  claim(e) {
    const id = e.currentTarget.dataset.id;
    couponApi.claim(id)
      .then(() => {
        wx.showToast({ title: '领取成功' });
        this.load();
      })
      .catch(() => {});
  },

  // 去使用：回首页挑商品
  useCoupon() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
