const { loginAndGetExchangeToken } = require('./auth')

/**
 * 静默微信登录：成功则返回 exchangeToken（含需补资料的新用户）；
 * 网络失败返回 null，不打断游客浏览。
 */
async function trySilentLogin() {
  try {
    const result = await loginAndGetExchangeToken()
    return result.exchangeToken
  } catch (_err) {
    return null
  }
}

module.exports = { trySilentLogin }
