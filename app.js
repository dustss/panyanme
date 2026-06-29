App({
  globalData: {
    exchangeToken: null,
    pendingH5Url: '',
    returnToWebview: false,
    resumeH5Path: '',
    privacyHandler: null,
  },

  onLaunch() {
    if (!wx.onNeedPrivacyAuthorization) return
    wx.onNeedPrivacyAuthorization((resolve, eventInfo) => {
      const handler = this.globalData.privacyHandler
      if (typeof handler === 'function') {
        handler(resolve, eventInfo)
      }
    })
  },

  relaunchLogin() {
    wx.reLaunch({ url: '/pages/bootstrap/bootstrap' })
  },
})
