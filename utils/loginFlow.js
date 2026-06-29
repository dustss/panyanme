const { loginAndGetExchangeToken, bindAndGetExchangeToken } = require('./auth')
const { submitWechatProfile } = require('./profile')
const { openWebview, resumeWebviewAfterAuth, DEFAULT_GUEST_PATH } = require('./session')
const { appendMpShellToPath } = require('./mpShell')

async function wechatLoginAndExchange() {
  return loginAndGetExchangeToken()
}

async function bindAccountAndExchange(username, password) {
  return bindAndGetExchangeToken(username, password)
}

async function completeProfileAndEnter({ exchangeToken, nickname, avatarPath }) {
  await submitWechatProfile({
    exchangeToken,
    nickname,
    avatarPath: avatarPath || undefined,
  })
  const app = getApp()
  const resumePath = appendMpShellToPath(app.globalData.resumeH5Path || DEFAULT_GUEST_PATH)
  if (app.globalData.returnToWebview) {
    resumeWebviewAfterAuth(exchangeToken, resumePath)
    return
  }
  openWebview(exchangeToken, resumePath)
}

module.exports = {
  wechatLoginAndExchange,
  bindAccountAndExchange,
  completeProfileAndEnter,
}
