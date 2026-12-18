const goodsApi = require('../../apis/goods');
const couponApi = require('../../apis/coupon');

// 可切换的社区店
const STORES = ['幸福社区店', '阳光花园店', '翠湖天地店', '金桂园店'];
// 首页新人券 id
const NEW_USER_COUPON_ID = 1;

// 分类图标与底色
const CAT_META = {
  '蔬菜': { emoji: '🥬', bg: '#eafaf0' },
  '水果': { emoji: '🍎', bg: '#fff0f0' },
  '肉类': { emoji: '🥩', bg: '#fdeee9' },
  '蛋奶': { emoji: '🥚', bg: '#fff9e8' },
  '水产': { emoji: '🦐', bg: '#e9f4ff' },
  '粮油': { emoji: '🍚', bg: '#fdf6e8' }
};

// 分类渐变（秒杀区卡片用）
const CAT_BG = {
  '蔬菜': 'linear-gradient(135deg,#eafaf0,#c6f0d8)',
  '水果': 'linear-gradient(135deg,#fff0f0,#ffd6d6)',
  '肉类': 'linear-gradient(135deg,#fdeee9,#f8d2c4)',
  '蛋奶': 'linear-gradient(135deg,#fff9e8,#ffeab8)',
  '水产': 'linear-gradient(135deg,#e9f4ff,#c8e2ff)',
  '粮油': 'linear-gradient(135deg,#fdf6e8,#f3e2bd)'
};
const DEFAULT_BG = 'linear-gradient(135deg,#f5f7f5,#e8ece8)';

function pad(n) { return n < 10 ? '0' + n : '' + n; }

Page({
  data: {
    keyword: '',
    banners: [
      { id: 1, title: '新鲜直达社区', sub: '满30减5 限时领', image: '/images/banner/banner-1.png', link: '/pages/coupon/list' },
      { id: 2, title: '当季时令水果', sub: '新人无门槛3元', image: '/images/banner/banner-2.png', link: '/pages/goods/list?category=' + encodeURIComponent('水果') },
      { id: 3, title: '肉禽蛋奶直供', sub: '产地直发更新鲜', image: '/images/banner/banner-3.png', link: '/pages/goods/list?category=' + encodeURIComponent('肉类') }
    ],
    history: [],
    hotWords: ['苹果', '西红柿', '鸡蛋', '大虾', '牛奶', '小白菜'],
    categories: [],
    recommend: [],
    seckill: [],
    storeName: STORES[0],
    couponId: NEW_USER_COUPON_ID,
    couponText: '新人无门槛券 立领3元',
    couponClaimed: false,
    timer: { hh: '02', mm: '00', ss: '00' }
  },

  onLoad() {
    this.loadStore();
    this.loadHistory();
    this.loadData();
    this.loadCouponState();
    this.startTimer();
  },
  onUnload() {
    if (this._timer) clearInterval(this._timer);
  },
  onShow() {
    if (!this.data.recommend.length) this.loadData();
    this.loadCouponState(); // 登录/领取后返回首页及时刷新按钮状态
  },

  // 社区店：读取本地缓存
  loadStore() {
    const name = wx.getStorageSync('storeName');
    if (name) this.setData({ storeName: name });
  },
  // 切换社区店
  onSwitchStore() {
    wx.showActionSheet({
      itemList: STORES,
      success: (res) => {
        const name = STORES[res.tapIndex];
        if (!name || name === this.data.storeName) return;
        wx.setStorageSync('storeName', name);
        this.setData({ storeName: name });
        wx.showToast({ title: '已切换到 ' + name, icon: 'none' });
      }
    });
  },

  // 点击 Banner 跳转对应页面
  onTapBanner(e) {
    const link = e.currentTarget.dataset.link;
    if (!link) return;
    wx.navigateTo({
      url: link,
      fail: () => {
        // 若目标是 tabBar 页面则改用 switchTab
        wx.switchTab({ url: link.split('?')[0], fail: () => {} });
      }
    });
  },

  // 新人券领取状态：未登录不查询（避免 401 打扰）
  loadCouponState() {
    if (!wx.getStorageSync('token')) {
      this.setData({ couponClaimed: false });
      return;
    }
    couponApi.list()
      .then((list) => {
        const c = (list || []).find((x) => x.id === this.data.couponId);
        this.setData({ couponClaimed: !!(c && c.claimed) });
      })
      .catch(() => {});
  },
  onPullDownRefresh() {
    this.loadData(() => wx.stopPullDownRefresh());
  },

  loadData(cb) {
    goodsApi.categories()
      .then((cats) => {
        const list = (cats || []).map((name) => {
          const meta = CAT_META[name] || { emoji: '🛒', bg: '#f5f5f5' };
          return { name: name, emoji: meta.emoji, bg: meta.bg };
        });
        this.setData({ categories: list });
      })
      .catch(() => {});

    goodsApi.recommend()
      .then((list) => {
        const arr = list || [];
        const seckill = arr.slice(0, 6).map((g) =>
          Object.assign({}, g, { bg: CAT_BG[g.category] || DEFAULT_BG })
        );
        this.setData({ recommend: arr, seckill: seckill });
      })
      .catch(() => {});

    if (cb) cb();
  },

  // 限时秒杀倒计时（2 小时一轮）
  startTimer() {
    const end = Date.now() + 2 * 3600 * 1000;
    const tick = () => {
      const left = Math.max(0, end - Date.now());
      this.setData({
        timer: {
          hh: pad(Math.floor(left / 3600000)),
          mm: pad(Math.floor((left % 3600000) / 60000)),
          ss: pad(Math.floor((left % 60000) / 1000))
        }
      });
    };
    tick();
    this._timer = setInterval(tick, 1000);
  },

  onInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  // 搜索历史（本地缓存，最多 8 条）
  loadHistory() {
    const h = wx.getStorageSync('searchHistory');
    this.setData({ history: Array.isArray(h) ? h.slice(0, 8) : [] });
  },
  saveHistory(kw) {
    const arr = (this.data.history || []).filter((x) => x !== kw);
    arr.unshift(kw);
    const next = arr.slice(0, 8);
    wx.setStorageSync('searchHistory', next);
    this.setData({ history: next });
  },
  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定要清空搜索历史吗？',
      success: (r) => {
        if (!r.confirm) return;
        wx.removeStorageSync('searchHistory');
        this.setData({ history: [] });
      }
    });
  },
  onTapWord(e) {
    const kw = e.currentTarget.dataset.kw;
    if (!kw) return;
    this.setData({ keyword: kw });
    this.saveHistory(kw);
    wx.navigateTo({ url: '/pages/goods/list?keyword=' + encodeURIComponent(kw) });
  },
  onSearch() {
    const kw = (this.data.keyword || '').trim();
    if (!kw) {
      wx.showToast({ title: '请输入关键词', icon: 'none' });
      return;
    }
    this.saveHistory(kw);
    wx.navigateTo({ url: '/pages/goods/list?keyword=' + encodeURIComponent(kw) });
  },
  onTapCategory(e) {
    const cat = e.currentTarget.dataset.cat;
    wx.navigateTo({ url: '/pages/goods/list?category=' + encodeURIComponent(cat) });
  },
  onTapCoupon() {
    // 已领取 → 进券包查看
    if (this.data.couponClaimed) {
      wx.navigateTo({ url: '/pages/coupon/list' });
      return;
    }
    // 未登录 → 引导登录
    if (!wx.getStorageSync('token')) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => wx.navigateTo({ url: '/pages/login/login' }), 700);
      return;
    }
    couponApi.claim(this.data.couponId)
      .then(() => {
        wx.showToast({ title: '领取成功', icon: 'success' });
        this.setData({ couponClaimed: true });
      })
      .catch(() => this.loadCouponState());
  },
  onTapGoods(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/goods/detail?id=' + id });
  },
  onTapMore() {
    wx.switchTab({ url: '/pages/category/category' });
  }
});
