const http = require('./request');

module.exports = {
  list: () => http.get('/coupon/list'),
  claim: (id) => http.post('/coupon/claim/' + id)
};
