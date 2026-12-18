// 本地缓存封装（基于 wx.setStorage）
function set(key, value) {
  try { wx.setStorageSync(key, value); } catch (e) {}
}
function get(key) {
  try { return wx.getStorageSync(key); } catch (e) { return ''; }
}
function remove(key) {
  try { wx.removeStorageSync(key); } catch (e) {}
}
module.exports = { set, get, remove };
