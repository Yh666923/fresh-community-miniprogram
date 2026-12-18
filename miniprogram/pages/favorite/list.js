const favoriteApi = require('../../apis/favorite');

Page({
  data: {
    list: [],
    editing: false
  },

  onShow() {
    this.load();
  },

  onPullDownRefresh() {
    this.load();
    wx.stopPullDownRefresh();
  },

  load() {
    favoriteApi.list()
      .then((list) => this.setData({ list }))
      .catch(() => {});
  },

  onTapGoods(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/goods/detail?id=' + id });
  },

  onRemove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '取消收藏',
      content: '确定要移除该商品吗？',
      success: (r) => {
        if (!r.confirm) return;
        favoriteApi.remove(id)
          .then(() => {
            this.load();
            wx.showToast({ title: '已取消收藏', icon: 'none' });
          })
          .catch(() => {});
      }
    });
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
