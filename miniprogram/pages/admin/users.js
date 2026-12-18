const adminApi = require('../../apis/admin');

Page({
  data: { list: [] },
  onShow() { this.guard(); },
  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') { wx.reLaunch({ url: '/pages/admin/login' }); return; }
    this.load();
  },
  load() {
    adminApi.usersList()
      .then((list) => this.setData({ list }))
      .catch(() => {});
  },
  // 修改昵称
  edit(e) {
    const u = this.data.list.find((x) => x.id === e.currentTarget.dataset.id);
    if (!u) return;
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入新昵称',
      content: u.nickname,
      success: (r) => {
        if (!r.confirm) return;
        const nickname = (r.content || '').trim();
        if (!nickname) return;
        adminApi.userUpdate(u.id, { nickname })
          .then(() => { wx.showToast({ title: '已保存' }); this.load(); })
          .catch(() => {});
      }
    });
  },
  // 删除用户
  remove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除用户',
      content: '确定删除该用户？删除后不可恢复。',
      success: (r) => {
        if (!r.confirm) return;
        adminApi.userDelete(id)
          .then(() => { wx.showToast({ title: '已删除', icon: 'success' }); this.load(); })
          .catch(() => {});
      }
    });
  },
  noop() {}
});
