const http = require('./request');

module.exports = {
  categories: () => http.get('/goods/categories'),
  list: (params) => http.get('/goods/list', params),
  detail: (id) => http.get('/goods/detail/' + id),
  recommend: () => http.get('/goods/recommend')
};
