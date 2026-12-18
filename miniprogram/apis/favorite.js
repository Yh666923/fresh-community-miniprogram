// 收藏 API（后端化，需登录）
const http = require('./request');

module.exports = {
  list: () => http.get('/favorites'),
  toggle: (goodsId) => http.post('/favorites/toggle', { goodsId }),
  remove: (goodsId) => http.del('/favorites/' + goodsId),
  check: (goodsId) => http.get('/favorites/check?goodsId=' + goodsId)
};
