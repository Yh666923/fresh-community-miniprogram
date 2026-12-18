const userApi = require('../../apis/user');

Page({
  data: {
    mode: 'login', // login=登录 | register=注册
    account: '',
    password: '',
    username: '',
    phone: '',
    nickname: '',
    loading: false
  },

  switchMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode });
  },

  onInput(e) {
    this.setData({ [e.currentTarget.dataset.f]: e.detail.value });
  },

  submit() {
    if (this.data.loading) return;
    if (this.data.mode === 'login') this.doLogin();
    else this.doRegister();
  },

  doLogin() {
    const account = (this.data.account || '').trim();
    const password = this.data.password || '';
    if (!account) return wx.showToast({ title: '请输入账号或手机号', icon: 'none' });
    if (!password) return wx.showToast({ title: '请输入密码', icon: 'none' });
    this.setData({ loading: true });
    userApi.login(account, password)
      .then((data) => this.afterLogin(data, '登录成功'))
      .catch(() => {})
      .then(() => this.setData({ loading: false }));
  },

  doRegister() {
    const username = (this.data.username || '').trim();
    const phone = (this.data.phone || '').trim();
    const password = this.data.password || '';
    const nickname = (this.data.nickname || '').trim();
    if (!username) return wx.showToast({ title: '请输入账号名', icon: 'none' });
    if (!/^1[3-9]\d{9}$/.test(phone)) return wx.showToast({ title: '手机号格式不正确', icon: 'none' });
    if (password.length < 6) return wx.showToast({ title: '密码至少 6 位', icon: 'none' });
    this.setData({ loading: true });
    userApi.register({ username, phone, password, nickname })
      .then((data) => this.afterLogin(data, '注册成功'))
      .catch(() => {})
      .then(() => this.setData({ loading: false }));
  },

  // 跳转管理员登录
  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/login' });
  },

  afterLogin(data, tip) {
    if (!data || !data.token) return;
    wx.setStorageSync('token', data.token);
    wx.setStorageSync('userInfo', data.userInfo);
    const app = getApp();
    if (app) {
      app.globalData.token = data.token;
      app.globalData.userInfo = data.userInfo;
    }
    wx.showToast({ title: tip, icon: 'success' });
    setTimeout(() => {
      const pages = getCurrentPages();
      if (pages.length > 1) wx.navigateBack();
      else wx.switchTab({ url: '/pages/index/index' });
    }, 700);
  }
});
