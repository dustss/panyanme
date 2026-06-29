const { openGuestWebview } = require('../../utils/session')

Page({
  onLoad() {
    const app = getApp()
    if (!app.globalData.exchangeToken) {
      openGuestWebview()
      return
    }
    wx.redirectTo({ url: '/pages/bootstrap/bootstrap?step=profile' })
  },
})
