// 价格与时间格式化工具
function formatPrice(n) {
  const num = Number(n || 0);
  return num.toFixed(2);
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const pad = (x) => (x < 10 ? '0' + x : x);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function statusText(status) {
  const map = {
    pending_payment: '待支付',
    paid: '待发货',
    shipped: '待收货',
    completed: '已完成',
    cancelled: '已取消',
    after_sale: '售后中',
    refunded: '已退款'
  };
  return map[status] || status;
}

module.exports = { formatPrice, formatTime, statusText };
