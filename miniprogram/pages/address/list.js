const addressApi = require('../../apis/address');

Page({
  data: {
    list: [],
    select: false
  },
  onLoad(options) {
    this.setData({ select: !!options.select });
  },
  onShow() {
    this.load();
  },
  load() {
    addressApi.list()
      .then((list) => this.setData({ list }))
      .catch(() => {});
  },
  onAdd() {
    wx.navigateTo({ url: '/pages/address/edit' });
  },
  onEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/address/edit?id=' + id });
  },
  onSelect(e) {
    if (!this.data.select) return;
    const id = e.currentTarget.dataset.id;
    wx.setStorageSync('selectedAddressId', id);
    wx.navigateBack();
  },
  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除',
      content: '确认删除该地址？',
      success: (r) => {
        if (r.confirm) addressApi.remove(id).then(() => this.load()).catch(() => {});
      }
    });
  }
});
