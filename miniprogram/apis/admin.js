// 管理端 API（需 admin 角色，由后端鉴权）
const http = require('./request');

module.exports = {
  login: (username, password) => http.post('/admin/login', { username, password }),
  stats: () => http.get('/admin/stats'),

  // 商品
  goodsList: (params) => http.get('/admin/goods', params),
  // 上传图片（dataUrl: data:image/png;base64,...）→ { url }
  upload: (dataUrl) => http.post('/admin/upload', { data: dataUrl }),
  goodsCreate: (data) => http.post('/admin/goods', data),
  goodsUpdate: (id, data) => http.put('/admin/goods/' + id, data),
  goodsDelete: (id) => http.del('/admin/goods/' + id),

  // 订单
  ordersList: (params) => http.get('/admin/orders', params),
  orderShip: (orderNo) => http.post('/admin/order/ship/' + orderNo, {}),
  orderStatus: (orderNo, status) => http.post('/admin/order/status/' + orderNo, { status }),

  // 售后处理
  aftersales: () => http.get('/admin/aftersales'),
  aftersaleHandle: (orderNo, action, reply) => http.post('/admin/aftersale/' + orderNo + '/handle', { action, reply }),

  // 用户
  usersList: () => http.get('/admin/users'),
  userUpdate: (id, data) => http.put('/admin/user/' + id, data),
  userDelete: (id) => http.del('/admin/user/' + id),

  // 优惠券
  couponsList: () => http.get('/admin/coupons'),
  couponCreate: (data) => http.post('/admin/coupon', data),
  couponUpdate: (id, data) => http.put('/admin/coupon/' + id, data),
  couponDelete: (id) => http.del('/admin/coupon/' + id),

  // 反馈 / 需求
  feedbacks: (params) => http.get('/admin/feedbacks', params),
  feedbackReply: (id, reply) => http.post('/admin/feedback/' + id + '/reply', { reply })
};
