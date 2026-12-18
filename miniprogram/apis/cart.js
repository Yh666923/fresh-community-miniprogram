const http = require('./request');

module.exports = {
  list: () => http.get('/cart/list'),
  add: (goodsId, quantity, spec, price) => http.post('/cart/add', { goodsId, quantity, spec, price }),
  update: (id, data) => http.put('/cart/update', Object.assign({ id }, data)),
  remove: (id) => http.del('/cart/delete/' + id),
  checkout: (ids) => http.post('/cart/checkout', { ids })
};
