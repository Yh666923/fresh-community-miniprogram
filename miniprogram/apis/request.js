// wx.request 统一封装：自动注入 token、统一解析 {code,message,data}、401 跳登录、
// 超时控制、网络失败自动重试。
const { baseUrl } = require('../config');

const DEFAULT_TIMEOUT = 10000; // 请求超时 10s
const MAX_RETRY = 2;           // 网络层失败最多重试 2 次
const RETRY_DELAY = 600;       // 重试基础间隔(ms)，按次数递增

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// options: { timeout, silent }
//   timeout: 自定义超时(ms)
//   silent : true 时不弹 toast（用于后台静默校验，如收藏状态、库存探测）
function request(path, method, data, options) {
  options = options || {};
  const timeout = options.timeout || DEFAULT_TIMEOUT;
  const silent = options.silent === true;
  const token = wx.getStorageSync('token');
  const header = { 'Content-Type': 'application/json' };
  if (token) header.Authorization = 'Bearer ' + token;

  let attempt = 0;

  function doRequest() {
    return new Promise((resolve, reject) => {
      wx.request({
        url: baseUrl + path,
        method: method || 'GET',
        data: data || {},
        header,
        timeout,
        success(res) {
          const body = res.data;
          if (body && body.code === 0) {
            resolve(body.data);
          } else if (body && body.code === 401) {
            // 未登录 / 凭据错误：清登录态；不在登录页时才跳登录（避免登录失败反复跳转）
            wx.removeStorageSync('token');
            const msg = (body && body.message) || '请先登录';
            if (!silent) wx.showToast({ title: msg, icon: 'none' });
            let cur = '';
            try {
              const pages = getCurrentPages();
              cur = pages.length ? pages[pages.length - 1].route : '';
            } catch (e) { cur = ''; }
            if (cur !== 'pages/login/login' && cur !== 'pages/admin/login') {
              setTimeout(() => {
                wx.navigateTo({ url: '/pages/login/login' });
              }, 800);
            }
            reject(body);
          } else {
            // 业务错误（code !== 0）
            if (!silent) wx.showToast({ title: (body && body.message) || '请求失败', icon: 'none' });
            reject(body);
          }
        },
        fail() {
          // 网络层失败：超时 / DNS 解析失败 / 断网（wx.request 的 fail 不含 HTTP 状态码）
          reject({ code: -1, message: 'network error' });
        }
      });
    });
  }

  // 重试封装：仅网络层失败(code === -1)重试；业务错误直接抛出不重试
  async function withRetry() {
    while (true) {
      try {
        return await doRequest();
      } catch (err) {
        const isNetworkError = err && err.code === -1;
        if (isNetworkError && attempt < MAX_RETRY) {
          attempt += 1;
          if (!silent) wx.showToast({ title: '网络不佳，重试中(' + attempt + '/' + MAX_RETRY + ')', icon: 'none' });
          await sleep(RETRY_DELAY * attempt);
          continue;
        }
        if (isNetworkError && !silent) {
          wx.showToast({ title: '网络异常，请检查网络后重试', icon: 'none' });
        }
        throw err;
      }
    }
  }

  return withRetry();
}

module.exports = {
  request,
  get: (p, q, o) => request(p + (q ? '?' + objectToQuery(q) : ''), 'GET', undefined, o),
  post: (p, d, o) => request(p, 'POST', d, o),
  put: (p, d, o) => request(p, 'PUT', d, o),
  del: (p, o) => request(p, 'DELETE', undefined, o)
};

function objectToQuery(obj) {
  return Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]))
    .join('&');
}
