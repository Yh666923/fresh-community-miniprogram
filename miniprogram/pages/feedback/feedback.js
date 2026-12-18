const feedbackApi = require('../../apis/feedback');

const TYPES = ['需求建议', '功能异常', '服务投诉', '其他'];

Page({
  data: {
    types: TYPES,
    type: '需求建议',
    content: '',
    list: [],
    submitting: false
  },

  onShow() {
    this.load();
  },

  load() {
    feedbackApi.list()
      .then((list) => this.setData({ list: list || [] }))
      .catch(() => {});
  },

  pickType(e) { this.setData({ type: e.currentTarget.dataset.t }); },
  onInput(e) { this.setData({ content: e.detail.value }); },

  submit() {
    if (this.data.submitting) return;
    const content = (this.data.content || '').trim();
    if (!content) return wx.showToast({ title: '请填写内容', icon: 'none' });
    this.setData({ submitting: true });
    feedbackApi.create({ type: this.data.type, content })
      .then(() => {
        wx.showToast({ title: '已提交，感谢反馈', icon: 'success' });
        this.setData({ content: '' });
        this.load();
      })
      .catch(() => {})
      .then(() => this.setData({ submitting: false }));
  }
});
