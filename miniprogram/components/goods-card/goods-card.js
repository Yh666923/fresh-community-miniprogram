Component({
  properties: {
    goods: { type: Object, value: {} }
  },
  data: {
    hasDiscount: false
  },
  observers: {
    'goods': function (g) {
      if (!g) return;
      this.setData({
        hasDiscount: !!(g.originalPrice && g.originalPrice > g.price)
      });
    }
  },
  methods: {
    onTap() {
      const id = this.data.goods.id;
      if (id) wx.navigateTo({ url: '/pages/goods/detail?id=' + id });
    }
  }
});