// 全局配置：后端接口地址。
// 根据小程序运行环境自动切换，避免每次真机/体验版演示都要手动改地址。
//
// envVersion 取值（来自 wx.getAccountInfoSync().miniProgram.envVersion）：
//   develop -> 开发者工具 / 模拟器
//   trial   -> 体验版
//   release -> 正式版
//
// 微信正式环境强制要求：HTTPS + 在小程序后台配置 request 合法域名。
// localhost 仅限开发者工具/模拟器；真机调试请改用电脑局域网 IP 或内网穿透地址。

// ===== 可编辑区：按你的服务器填写 =====
const ENVIRONMENTS = {
  // 开发版：开发者工具/模拟器。真机调试时把 localhost 换成电脑局域网 IP，如 http://192.168.1.10:3000/api
  develop: 'http://localhost:3000/api',
  // 体验版：替换为你的测试环境 HTTPS 域名（需在小程序后台「开发管理-服务器域名-request合法域名」配置）
  trial: 'https://your-test-domain.com/api',
  // 正式版：替换为你的生产环境 HTTPS 域名
  release: 'https://your-prod-domain.com/api'
};
// =====================================

function resolveEnv() {
  let env = 'develop';
  try {
    env = (wx.getAccountInfoSync().miniProgram.envVersion) || 'develop'; // develop | trial | release
  } catch (e) {
    // 非小程序运行时（如被 Node 引用）或接口异常，回退到 develop
    env = 'develop';
  }
  return {
    env,
    baseUrl: ENVIRONMENTS[env] || ENVIRONMENTS.develop
  };
}

const config = resolveEnv();
module.exports = config;
