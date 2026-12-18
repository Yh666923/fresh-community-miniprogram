const http = require('./request');

module.exports = {
  // 注册：{ username, phone, password, nickname }
  register: (data) => http.post('/user/register', data),
  // 登录：账号名或手机号 + 密码
  login: (account, password) => http.post('/user/login', { account, password }),
  getProfile: () => http.get('/user/profile'),
  updateProfile: (data) => http.put('/user/profile', data),
  bindPhone: (phone) => http.post('/user/bindPhone', { phone })
};
