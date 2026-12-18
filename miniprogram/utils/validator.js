// 表单校验工具
function isPhone(v) {
  return /^1[3-9]\d{9}$/.test(v || '');
}

function isNotEmpty(v) {
  return !!(v && String(v).trim());
}

module.exports = { isPhone, isNotEmpty };
