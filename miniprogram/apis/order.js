const http = require('./request');

module.exports = {
  create: (data) => http.post('/order/create', data),
  list: (status) => http.get('/order/list?status=' + (status || 'all')),
  detail: (orderNo) => http.get('/order/detail/' + orderNo),
  pay: (orderNo) => http.post('/order/pay/' + orderNo),
  // 取消订单：带取消原因
  cancel: (orderNo, reason) => http.post('/order/cancel/' + orderNo, { reason: reason || '' }),
  confirm: (orderNo) => http.post('/order/confirm/' + orderNo),
  // 申请售后：{ reason, desc, type }
  aftersale: (orderNo, data) => http.post('/order/aftersale/' + orderNo, data || {})
};
