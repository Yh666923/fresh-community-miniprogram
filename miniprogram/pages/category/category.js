const goodsApi = require('../../apis/goods');

const ICONS = { '蔬菜': '🥬', '水果': '🍎', '肉类': '🥩', '蛋奶': '🥚', '水产': '🦐', '粮油': '🍚' };
const BGS = {
  '蔬菜': '#eafaf0', '水果': '#fff0f0', '肉类': '#fdeee9',
  '蛋奶': '#fff9e8', '水产': '#e9f4ff', '粮油': '#fdf6e8'
};

Page({
  data: { categories: [] },
  onLoad() {
    goodsApi.categories()
      .then((cats) => {
        const list = cats.map((c) => ({ name: c, icon: ICONS[c] || '🛒', bg: BGS[c] || '#f5f5f5' }));
        this.setData({ categories: list });
      })
      .catch(() => {});
  },
  onTap(e) {
    const cat = e.currentTarget.dataset.cat;
    wx.navigateTo({ url: '/pages/goods/list?category=' + encodeURIComponent(cat) });
  }
});
