const adminApi = require('../../apis/admin');

Page({
  data: {
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'pending', label: '待处理' },
      { key: 'handled', label: '已处理' }
    ],
    current: 'all',
    list: []
  },

  onShow() { this.guard(); },

  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') { wx.reLaunch({ url: '/pages/admin/login' }); return; }
    this.load();
  },

  switchTab(e) {
    this.setData({ current: e.currentTarget.dataset.key });
    this.load();
  },

  load() {
    Promise.all([
      adminApi.feedbacks({ status: this.data.current }),
      adminApi.usersList()
    ])
      .then(([list, users]) => {
        const map = {};
        (users || []).forEach((u) => { map[u.id] = u.nickname; });
        (list || []).forEach((f) => { f.userName = map[f.userId] || ('用户#' + f.userId); });
        this.setData({ list: list || [] });
      })
      .catch(() => {});
  },

  reply(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find((x) => x.id === id) || {};
    wx.showModal({
      title: '回复用户',
      editable: true,
      placeholderText: '请输入回复内容',
      content: item.reply || '',
      success: (r) => {
        if (!r.confirm) return;
        if (!r.content || !r.content.trim()) { wx.showToast({ title: '请填写回复内容', icon: 'none' }); return; }
        adminApi.feedbackReply(id, r.content.trim())
          .then(() => { wx.showToast({ title: '已回复', icon: 'success' }); this.load(); })
          .catch(() => {});
      }
    });
  }
});
