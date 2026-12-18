const http = require('./request');

module.exports = {
  list: () => http.get('/address/list'),
  add: (data) => http.post('/address', data),
  update: (id, data) => http.put('/address/' + id, data),
  remove: (id) => http.del('/address/' + id)
};
