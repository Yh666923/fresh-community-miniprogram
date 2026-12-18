const userApi = require('../../apis/user');

// 内置头像（本地图片，离线可用）
const AVATARS = [
  '/images/avatars/avatar-1.png',
  '/images/avatars/avatar-2.png',
  '/images/avatars/avatar-3.png',
  '/images/avatars/avatar-4.png',
  '/images/avatars/avatar-5.png',
  '/images/avatars/avatar-6.png',
  '/images/avatars/avatar-7.png',
  '/images/avatars/avatar-8.png'
];

Page({
  data: {
    avatars: AVATARS,
    genders: [{ v: 1, l: '男' }, { v: 2, l: '女' }, { v: 0, l: '保密' }],
    username: '',
    phone: '',
    form: { nickname: '', avatarUrl: '', gender: 0, birthday: '' },
    today: '',
    saving: false
  },

  onLoad() {
    this.setData({ today: new Date().toISOString().slice(0, 10) });
  },

  onShow() {
    this.load();
  },

  load() {
    userApi.getProfile()
      .then((u) => {
        this.setData({
          username: u.username || '',
          phone: u.phone || '',
          form: {
            nickname: u.nickname || '',
            avatarUrl: u.avatarUrl || AVATARS[0],
            gender: Number(u.gender) || 0,
            birthday: u.birthday || ''
          }
        });
      })
      .catch(() => {});
  },

  // 点选内置头像（给出明显反馈）
  pickAvatar(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    this.setData({ 'form.avatarUrl': url });
    if (wx.vibrateShort) wx.vibrateShort({ type: 'light' });
    wx.showToast({ title: '已选择该头像', icon: 'none', duration: 800 });
  },

  // 从微信头像 / 相册选择（微信官方能力）
  onChooseAvatar(e) {
    const tmp = e.detail && e.detail.avatarUrl;
    if (!tmp) return;
    // 保存到本地持久路径，避免临时文件失效后头像变空
    wx.getFileSystemManager().saveFile({
      tempFilePath: tmp,
      success: (r) => {
        this.setData({ 'form.avatarUrl': r.savedFilePath });
        wx.showToast({ title: '已选择头像', icon: 'none' });
      },
      fail: () => {
        this.setData({ 'form.avatarUrl': tmp });
        wx.showToast({ title: '已选择头像', icon: 'none' });
      }
    });
  },

  onNick(e) { this.setData({ 'form.nickname': e.detail.value }); },
  pickGender(e) { this.setData({ 'form.gender': Number(e.currentTarget.dataset.v) }); },
  onBirthday(e) { this.setData({ 'form.birthday': e.detail.value }); },

  save() {
    if (this.data.saving) return;
    const f = this.data.form;
    if (!(f.nickname || '').trim()) return wx.showToast({ title: '请填写昵称', icon: 'none' });
    this.setData({ saving: true });
    userApi.updateProfile({
      nickname: f.nickname.trim(),
      avatarUrl: f.avatarUrl,
      gender: f.gender,
      birthday: f.birthday
    })
      .then((u) => {
        wx.setStorageSync('userInfo', u);
        const app = getApp();
        if (app) app.globalData.userInfo = u;
        wx.showToast({ title: '已保存', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 600);
      })
      .catch(() => {})
      .then(() => this.setData({ saving: false }));
  },

  // 修改手机号
  editPhone() {
    wx.showModal({
      title: '修改手机号',
      editable: true,
      placeholderText: '请输入新手机号',
      content: this.data.phone || '',
      success: (r) => {
        if (!r.confirm) return;
        const phone = (r.content || '').trim();
        if (!/^1[3-9]\d{9}$/.test(phone)) {
          wx.showToast({ title: '手机号格式不正确', icon: 'none' });
          return;
        }
        userApi.bindPhone(phone)
          .then((u) => {
            wx.setStorageSync('userInfo', u);
            const app = getApp();
            if (app) app.globalData.userInfo = u;
            this.setData({ phone });
            wx.showToast({ title: '已更新', icon: 'success' });
          })
          .catch(() => {});
      }
    });
  }
});
