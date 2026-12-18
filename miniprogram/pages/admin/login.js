const adminApi = require('../../apis/admin');

Page({
  data: {
    username: 'admin',
    password: 'admin123'
  },
  onInputUser(e) { this.setData({ username: e.detail.value }); },
  onInputPwd(e) { this.setData({ password: e.detail.value }); },
  onLogin() {
    const { username, password } = this.data;
    if (!username || !password) {
      wx.showToast({ title: '请输入账号和密码', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '登录中' });
    adminApi.login(username, password)
      .then((d) => {
        wx.hideLoading();
        wx.setStorageSync('token', d.token);
        wx.setStorageSync('userInfo', d.userInfo);
        getApp().globalData.token = d.token;
        getApp().globalData.userInfo = d.userInfo;
        wx.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => { wx.reLaunch({ url: '/pages/admin/index' }); }, 600);
      })
      .catch(() => { wx.hideLoading(); });
  },
  goUser() {
    wx.reLaunch({ url: '/pages/index/index' });
  }
});
