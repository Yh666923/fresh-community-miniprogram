const adminApi = require('../../apis/admin');
const goodsApi = require('../../apis/goods');
const IMAGE_LIBRARY = require('../../utils/image-library');

Page({
  data: {
    list: [],
    keyword: '',
    showForm: false,
    editing: null,
    form: {},
    categories: [],
    // 内置图库（按分类分组，来自现有商品图）
    showPreset: false,
    presetTabs: ['全部'],
    presetCat: '全部',
    presetAll: [],
    presetGroups: {},
    presetImages: []
  },
  onShow() {
    this.guard();
  },
  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') { wx.reLaunch({ url: '/pages/admin/login' }); return; }
    this.load();
    this.loadCategories();
  },
  load() {
    adminApi.goodsList({ keyword: this.data.keyword })
      .then((list) => {
        this.setData({ list });
        this.buildPreset();
      })
      .catch(() => {});
  },
  // 分类 = 后端动态分类（种子 + 商品已用）∪ 本机自定义过的分类
  loadCategories() {
    goodsApi.categories()
      .then((list) => {
        const extra = wx.getStorageSync('adminCategories') || [];
        const all = [];
        (list || []).concat(extra).forEach((c) => { if (c && !all.includes(c)) all.push(c); });
        this.setData({ categories: all });
      })
      .catch(() => {});
  },
  onSearch(e) { this.setData({ keyword: e.detail.value }); },
  onSearchConfirm() { this.load(); },
  blank() {
    return { name: '', category: '', price: '', originalPrice: '', stock: '', unit: '份', origin: '', tag: '', description: '', emoji: '🛒', isRecommend: false, image: '' };
  },
  toForm(g) {
    return {
      name: g.name, category: g.category, price: String(g.price), originalPrice: String(g.originalPrice || ''),
      stock: String(g.stock), unit: g.unit || '份', origin: g.origin || '', tag: g.tag || '',
      description: g.description || '', emoji: g.emoji || '🛒', isRecommend: g.isRecommend === 1,
      image: g.image || ''
    };
  },
  openAdd() {
    const form = this.blank();
    if (this.data.categories.length) form.category = this.data.categories[0];
    this.setData({ showForm: true, editing: null, form, showPreset: false });
  },
  openEdit(e) {
    const g = this.data.list.find((x) => x.id === e.currentTarget.dataset.id);
    this.setData({ showForm: true, editing: g.id, form: this.toForm(g), showPreset: false });
  },
  onField(e) {
    const f = e.currentTarget.dataset.f;
    this.setData({ ['form.' + f]: e.detail.value });
  },
  onCat(e) { this.setData({ 'form.category': this.data.categories[e.currentTarget.dataset.i] }); },

  // 新增自定义分类（保存后用户端分类页同步显示）
  addCategory() {
    wx.showModal({
      title: '新增分类',
      editable: true,
      placeholderText: '如 熟食 / 半成品菜',
      success: (r) => {
        if (!r.confirm) return;
        const name = (r.content || '').trim();
        if (!name) { wx.showToast({ title: '请输入分类名', icon: 'none' }); return; }
        const cats = this.data.categories.slice();
        if (cats.includes(name)) { this.setData({ 'form.category': name }); return; }
        cats.push(name);
        this.setData({ categories: cats, 'form.category': name });
        const extra = (wx.getStorageSync('adminCategories') || []);
        if (!extra.includes(name)) {
          extra.push(name);
          wx.setStorageSync('adminCategories', extra);
        }
        wx.showToast({ title: '已添加 ' + name, icon: 'none' });
      }
    });
  },

  onRecommend(e) { this.setData({ 'form.isRecommend': e.detail.value }); },

  // ===== 内置图库（按分类分组 = 商品图 ∪ 通用食材素材） =====
  buildPreset() {
    const groups = {};
    const cats = [];
    const all = [];
    const put = (cat, item) => {
      all.push(item);
      if (!groups[cat]) { groups[cat] = []; cats.push(cat); }
      groups[cat].push(item);
    };
    // 1) 现有商品图
    (this.data.list || []).forEach((g) => {
      if (!g.image) return;
      put(g.category, { url: g.image, name: g.name });
    });
    // 2) 通用食材素材（榴莲/李子/蟹 等，覆盖各大类）
    (IMAGE_LIBRARY || []).forEach((grp) => {
      (grp.items || []).forEach((it) => put(grp.category, it));
    });

    this.setData({
      presetTabs: ['全部'].concat(cats),
      presetAll: all,
      presetGroups: groups
    });
    this.applyPresetFilter();
  },
  applyPresetFilter() {
    const c = this.data.presetCat;
    const imgs = (c === '全部') ? this.data.presetAll : (this.data.presetGroups[c] || []);
    this.setData({ presetImages: imgs });
  },
  pickPresetCat(e) {
    this.setData({ presetCat: e.currentTarget.dataset.c });
    this.applyPresetFilter();
  },
  togglePreset() { this.setData({ showPreset: !this.data.showPreset }); },
  pickPreset(e) {
    this.setData({ 'form.image': e.currentTarget.dataset.url, showPreset: false });
    wx.showToast({ title: '已选择图片', icon: 'none' });
  },

  // ===== 从相册/相机上传 =====
  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (r) => {
        const tmp = r.tempFiles && r.tempFiles[0] && r.tempFiles[0].tempFilePath;
        if (!tmp) return;
        wx.showLoading({ title: '上传中' });
        wx.getFileSystemManager().readFile({
          filePath: tmp,
          encoding: 'base64',
          success: (fr) => {
            adminApi.upload('data:image/png;base64,' + fr.data)
              .then((res) => {
                wx.hideLoading();
                this.setData({ 'form.image': res.url, showPreset: false });
                wx.showToast({ title: '图片已就绪', icon: 'success' });
              })
              .catch(() => wx.hideLoading());
          },
          fail: () => {
            wx.hideLoading();
            wx.showToast({ title: '读取图片失败', icon: 'none' });
          }
        });
      }
    });
  },

  save() {
    const f = this.data.form;
    if (!f.name) { wx.showToast({ title: '请填写商品名称', icon: 'none' }); return; }
    if (!f.category) { wx.showToast({ title: '请选择分类', icon: 'none' }); return; }
    const payload = {
      name: f.name, category: f.category,
      price: Number(f.price) || 0, originalPrice: Number(f.originalPrice) || 0,
      stock: parseInt(f.stock) || 0, unit: f.unit, origin: f.origin, tag: f.tag,
      description: f.description, emoji: f.emoji || '🛒', isRecommend: f.isRecommend ? 1 : 0,
      image: f.image
    };
    const p = this.data.editing ? adminApi.goodsUpdate(this.data.editing, payload) : adminApi.goodsCreate(payload);
    wx.showLoading({ title: '保存中' });
    p.then(() => {
      wx.hideLoading();
      this.setData({ showForm: false });
      this.load();
      this.loadCategories();
      wx.showToast({ title: '已保存', icon: 'success' });
    }).catch(() => wx.hideLoading());
  },
  remove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除商品',
      content: '确定删除该商品？',
      success: (r) => { if (r.confirm) adminApi.goodsDelete(id).then(() => this.load()).catch(() => {}); }
    });
  },
  closeForm() { this.setData({ showForm: false, showPreset: false }); },
  noop() {}
});
