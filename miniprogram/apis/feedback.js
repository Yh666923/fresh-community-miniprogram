const http = require('./request');

module.exports = {
  // 提交反馈/需求：{ type, content }
  create: (data) => http.post('/feedback', data),
  // 我的反馈列表
  list: () => http.get('/feedback')
};
