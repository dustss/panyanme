/** 小程序 API / H5 根地址配置 */

const PROD = {
  apiBase: 'https://climbing.dusts.me/api',
  h5Base: 'https://climbing.dusts.me',
}

/** 测试站：微信后台需同时配置 request / 业务域名 */
const STAGING = {
  apiBase: 'https://dev.climbing.dusts.me/api',
  h5Base: 'https://dev.climbing.dusts.me',
}

// 开发者工具本地联调：project.private.config.json 设 "useDevServer": true
const LOCAL = {
  apiBase: 'http://127.0.0.1:8000/api',
  h5Base: 'http://127.0.0.1:5173',
}

function readEnvConfig() {
  const base = require('./env')
  try {
    const local = require('../project.private.config.json')
    return { ...base, ...local }
  } catch (_e) {
    return base
  }
}

function resolveEndpoints() {
  const cfg = readEnvConfig()
  if (cfg.useDevServer) {
    return { ...LOCAL, mode: 'local' }
  }
  // 仅显式 useDevSite:true 走 dev；上传包无 private 配置时默认 prod
  if (cfg.useDevSite === true) {
    return { ...STAGING, mode: 'staging' }
  }
  return { ...PROD, mode: 'prod' }
}

const endpoints = resolveEndpoints()

module.exports = {
  apiBase: endpoints.apiBase,
  h5Base: endpoints.h5Base,
  mode: endpoints.mode,
  isDev: endpoints.mode === 'local',
}
