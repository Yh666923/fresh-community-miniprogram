const adminApi = require('../../apis/admin');

Page({
  data: {
    list: [],
    showForm: false,
    editing: null,
    form: {}
  },
  onShow() { this.guard(); },
  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') { wx.reLaunch({ url: '/pages/admin/login' }); return; }
    this.load();
  },
  load() {
    adminApi.couponsList()
      .then((list) => this.setData({ list }))
      .catch(() => {});
  },
  blank() { return { name: '', amount: '', threshold: '', total: '' }; },
  openAdd() { this.setData({ showForm: true, editing: null, form: this.blank() }); },
  openEdit(e) {
    const c = this.data.list.find((x) => x.id === e.currentTarget.dataset.id);
    this.setData({ showForm: true, editing: c.id, form: { name: c.name, amount: String(c.amount), threshold: String(c.threshold), total: String(c.total) } });
  },
  onField(e) {
    const f = e.currentTarget.dataset.f;
    this.setData({ ['form.' + f]: e.detail.value });
  },
  save() {
    const f = this.data.form;
    if (!f.name) { wx.showToast({ title: '请填写名称', icon: 'none' }); return; }
    const payload = {
      name: f.name,
      amount: Number(f.amount) || 0,
      threshold: Number(f.threshold) || 0,
      total: parseInt(f.total) || 0
    };
    const p = this.data.editing ? adminApi.couponUpdate(this.data.editing, payload) : adminApi.couponCreate(payload);
    wx.showLoading({ title: '保存中' });
    p.then(() => {
      wx.hideLoading();
      this.setData({ showForm: false });
      this.load();
      wx.showToast({ title: '已保存', icon: 'success' });
    }).catch(() => wx.hideLoading());
  },
  remove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定删除该优惠券？删除后不可恢复。',
      success: (r) => {
        if (!r.confirm) return;
        adminApi.couponDelete(id)
          .then(() => {
            this.load();
            wx.showToast({ title: '已删除', icon: 'success' });
          })
          .catch(() => {});
      }
    });
  },
  closeForm() { this.setData({ showForm: false }); },
  noop() {}
});
