const adminApi = require('../../apis/admin');

const TYPE_LABEL = { refund: '仅退款', return: '退货退款', exchange: '换货' };

Page({
  data: { list: [], loading: true },

  onShow() { this.guard(); },

  guard() {
    const role = (wx.getStorageSync('userInfo') || {}).role;
    if (role !== 'admin') { wx.reLaunch({ url: '/pages/admin/login' }); return; }
    this.load();
  },

  load() {
    adminApi.aftersales()
      .then((list) => {
        (list || []).forEach((o) => {
          const a = o.aftersale || {};
          o.typeLabel = TYPE_LABEL[a.type] || '售后';
          o.reason = a.reason || '';
          o.desc = a.desc || '';
        });
        this.setData({ list: list || [], loading: false });
      })
      .catch(() => this.setData({ loading: false }));
  },

  // 同意退款
  approve(e) {
    const orderNo = e.currentTarget.dataset.no;
    wx.showModal({
      title: '同意退款',
      editable: true,
      placeholderText: '回复用户（选填）',
      success: (r) => {
        if (!r.confirm) return;
        this.handle(orderNo, 'approve', r.content || '');
      }
    });
  },

  // 驳回申请
  reject(e) {
    const orderNo = e.currentTarget.dataset.no;
    wx.showModal({
      title: '驳回申请',
      editable: true,
      placeholderText: '请输入驳回原因',
      success: (r) => {
        if (!r.confirm) return;
        if (!r.content || !r.content.trim()) { wx.showToast({ title: '请填写驳回原因', icon: 'none' }); return; }
        this.handle(orderNo, 'reject', r.content.trim());
      }
    });
  },

  handle(orderNo, action, reply) {
    adminApi.aftersaleHandle(orderNo, action, reply)
      .then(() => {
        wx.showToast({ title: action === 'approve' ? '已同意退款' : '已驳回', icon: 'success' });
        this.load();
      })
      .catch(() => {});
  },

  goOrder(e) {
    const no = e.currentTarget.dataset.no;
    if (no) wx.navigateTo({ url: '/pages/order/detail?orderNo=' + no });
  }
});
