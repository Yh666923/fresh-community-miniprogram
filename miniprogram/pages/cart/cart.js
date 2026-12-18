const cartApi = require('../../apis/cart');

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
    list: [],
    allSelected: false,
    total: 0,
    totalCount: 0,
    openId: '',
    loggedIn: false
  },
  onShow() {
    this.setData({ loggedIn: !!wx.getStorageSync('token') });
    this.load();
  },
  load() {
    // 未登录：展示本地缓存的购物车（只读），退出后东西不再“消失”
    if (!wx.getStorageSync('token')) {
      this.renderList(wx.getStorageSync('cartCache') || []);
      return;
    }
    cartApi.list()
      .then((raw) => {
        const list = (raw || []).map((i) =>
          Object.assign({}, i, { bg: CAT_BG[i.category] || DEFAULT_BG, emoji: i.emoji || '🛒' })
        );
        wx.setStorageSync('cartCache', list); // 登录态下缓存最新，供退出后兜底展示
        this.renderList(list);
      })
      .catch(() => {
        // 接口异常时兜底用缓存，避免页面变空
        this.renderList(wx.getStorageSync('cartCache') || []);
      });
  },
  renderList(list) {
    const allSelected = list.length > 0 && list.every((i) => i.selected);
    const total = list.filter((i) => i.selected).reduce((s, i) => s + i.price * i.quantity, 0);
    const totalCount = list.filter((i) => i.selected).reduce((s, i) => i.quantity, 0);
    this.setData({ list, allSelected, total: Number(total.toFixed(2)), totalCount });
  },
  // 需登录的操作：未登录提示并跳登录页
  needLogin() {
    if (!wx.getStorageSync('token')) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => wx.navigateTo({ url: '/pages/login/login' }), 600);
      return true;
    }
    return false;
  },
  onToggleItem(e) {
    if (this.needLogin()) return;
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find((i) => i.id === id);
    if (!item) return;
    cartApi.update(id, { selected: item.selected ? 0 : 1 })
      .then(() => this.load())
      .catch(() => {});
  },
  onToggleAll() {
    if (this.needLogin()) return;
    const sel = this.data.allSelected ? 0 : 1;
    const tasks = this.data.list.map((i) => cartApi.update(i.id, { selected: sel }));
    Promise.all(tasks).then(() => this.load()).catch(() => {});
  },
  onMinus(e) {
    if (this.needLogin()) return;
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find((i) => i.id === id);
    if (item && item.quantity > 1) cartApi.update(id, { quantity: item.quantity - 1 }).then(() => this.load()).catch(() => {});
  },
  onPlus(e) {
    if (this.needLogin()) return;
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find((i) => i.id === id);
    if (item) cartApi.update(id, { quantity: item.quantity + 1 }).then(() => this.load()).catch(() => {});
  },
  onDelete(e) {
    if (this.needLogin()) return;
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定删除该商品？',
      success: (r) => {
        if (r.confirm) {
          cartApi.remove(id)
            .then(() => { this.setData({ openId: '' }); this.load(); })
            .catch(() => {});
        }
      }
    });
  },
  onCheckout() {
    if (this.needLogin()) return;
    const ids = this.data.list.filter((i) => i.selected).map((i) => i.id);
    if (!ids.length) { wx.showToast({ title: '请选择商品', icon: 'none' }); return; }
    wx.navigateTo({ url: '/pages/order/confirm?ids=' + ids.join(',') });
  },
  onTouchStart(e) {
    this.startX = e.touches[0].clientX;
    this.currentId = e.currentTarget.dataset.id;
  },
  onTouchMove(e) {
    const dx = e.touches[0].clientX - this.startX;
    if (dx < -20) this.setData({ openId: this.currentId });
    else if (dx > 20) this.setData({ openId: '' });
  }
});
