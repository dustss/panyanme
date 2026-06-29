/** onLaunch 预拉 wx.login code，缩短静默登录首包等待（code 约 5 分钟有效） */
const MAX_AGE_MS = 4 * 60 * 1000

function warmWxLoginCode() {
  wx.login({
    success(res) {
      if (!res.code) return
      const app = getApp()
      app.globalData.warmLoginCode = res.code
      app.globalData.warmLoginAt = Date.now()
    },
  })
}

function takeWarmLoginCode() {
  const app = getApp()
  const code = app.globalData.warmLoginCode
  const at = app.globalData.warmLoginAt
  if (!code || !at) return null
  if (Date.now() - at > MAX_AGE_MS) {
    app.globalData.warmLoginCode = ''
    app.globalData.warmLoginAt = 0
    return null
  }
  app.globalData.warmLoginCode = ''
  app.globalData.warmLoginAt = 0
  return code
}

module.exports = { warmWxLoginCode, takeWarmLoginCode }
