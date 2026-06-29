const { apiBase } = require('./config')
const { takeWarmLoginCode } = require('./warmLogin')

function wxLoginCode() {
  const warm = takeWarmLoginCode()
  if (warm) return Promise.resolve(warm)
  return new Promise((resolve, reject) => {
    wx.login({
      success(res) {
        if (res.code) resolve(res.code)
        else reject(new Error('微信登录失败：未获取 code'))
      },
      fail(err) {
        reject(new Error(err.errMsg || 'wx.login 失败'))
      },
    })
  })
}

function postExchange(path, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${apiBase}/auth/wechat/miniprogram/${path}`,
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data,
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.exchange_token) {
          resolve({
            exchangeToken: res.data.exchange_token,
            needsProfile: !!res.data.needs_profile,
          })
          return
        }
        const detail =
          (res.data && (res.data.detail || res.data.message)) ||
          `请求失败（HTTP ${res.statusCode}）`
        reject(new Error(typeof detail === 'string' ? detail : '请求失败'))
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      },
    })
  })
}

async function loginAndGetExchangeToken() {
  const code = await wxLoginCode()
  return postExchange('login', { code })
}

async function bindAndGetExchangeToken(username, password) {
  const code = await wxLoginCode()
  return postExchange('bind', {
    code,
    username: (username || '').trim(),
    password: password || '',
  })
}

module.exports = {
  loginAndGetExchangeToken,
  bindAndGetExchangeToken,
}
