App({
  globalData: {
    exchangeToken: null,
    pendingH5Url: '',
    returnToWebview: false,
    resumeH5Path: '',
    privacyHandler: null,
    warmLoginCode: '',
    warmLoginAt: 0,
  },

  onLaunch() {
    const { warmWxLoginCode } = require('./utils/warmLogin')
    warmWxLoginCode()

    if (!wx.onNeedPrivacyAuthorization) return
    wx.onNeedPrivacyAuthorization((resolve, eventInfo) => {
      const handler = this.globalData.privacyHandler
      if (typeof handler === 'function') {
        handler(resolve, eventInfo)
      }
    })
  },

  relaunchLogin() {
    this.clearExchangeSession()
    wx.reLaunch({ url: '/pages/bootstrap/bootstrap' })
  },

  clearExchangeSession() {
    this.globalData.exchangeToken = null
    this.globalData.pendingH5Url = ''
  },
})
