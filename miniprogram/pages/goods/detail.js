const goodsApi = require('../../apis/goods');
const cartApi = require('../../apis/cart');
const favoriteApi = require('../../apis/favorite');

Page({
  data: {
    id: '',
    goods: null,
    quantity: 1,
    skus: [],
    skuIndex: 0,
    currentPrice: 0,
    currentStock: 0,
    hasSku: false,
    hasDiscount: false,
    favorited: false,
    loggedIn: false
  },

  onLoad(options) {
    const id = options.id;
    this.setData({ id });
    goodsApi.detail(id)
      .then((g) => {
        const skus = (g.skus && g.skus.length)
          ? g.skus
          : [{ name: g.unit || '默认', price: g.price, stock: g.stock }];
        const first = skus[0];
        const loggedIn = !!wx.getStorageSync('token');
        this.setData({
          goods: g,
          skus,
          skuIndex: 0,
          hasSku: !!(g.skus && g.skus.length),
          currentPrice: first.price,
          currentStock: first.stock,
          hasDiscount: !!(g.originalPrice && g.originalPrice > first.price),
          loggedIn
        });
        if (loggedIn) {
          favoriteApi.check(g.id)
            .then((r) => this.setData({ favorited: !!r.favorited }))
            .catch(() => {});
        }
      })
      .catch(() => {});
  },

  // 选择规格（真实 SKU，按规格改价）
  onSpec(e) {
    const idx = e.currentTarget.dataset.index;
    const sku = this.data.skus[idx];
    this.setData({
      skuIndex: idx,
      currentPrice: sku.price,
      currentStock: sku.stock,
      hasDiscount: !!(this.data.goods.originalPrice && this.data.goods.originalPrice > sku.price),
      quantity: Math.min(this.data.quantity, sku.stock || 99) || 1
    });
  },

  // 收藏 / 取消收藏（后端化）
  onToggleFav() {
    if (!this.data.goods) return;
    if (!this.data.loggedIn) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => wx.navigateTo({ url: '/pages/login/login' }), 600);
      return;
    }
    favoriteApi.toggle(this.data.id)
      .then((r) => {
        this.setData({ favorited: r.favorited });
        wx.showToast({ title: r.favorited ? '已加入收藏' : '已取消收藏', icon: 'none' });
      })
      .catch(() => {});
  },

  onMinus() {
    if (this.data.quantity > 1) this.setData({ quantity: this.data.quantity - 1 });
  },
  onPlus() {
    const max = this.data.currentStock || 99;
    if (this.data.quantity >= max) {
      wx.showToast({ title: max > 0 ? '已达库存上限' : '已售罄', icon: 'none' });
      return;
    }
    if (this.data.quantity >= 99) {
      wx.showToast({ title: '最多购买99件', icon: 'none' });
      return;
    }
    this.setData({ quantity: this.data.quantity + 1 });
  },
  onAddCart() {
    const spec = this.data.skus[this.data.skuIndex].name;
    cartApi.add(this.data.id, this.data.quantity, spec)
      .then(() => wx.showToast({ title: '已加入购物车', icon: 'success' }))
      .catch(() => {});
  },
  onBuy() {
    const spec = this.data.skus[this.data.skuIndex].name;
    const { id, quantity } = this.data;
    wx.navigateTo({
      url: `/pages/order/confirm?buyNow=1&goodsId=${id}&quantity=${quantity}&spec=${encodeURIComponent(spec)}`
    });
  }
});
