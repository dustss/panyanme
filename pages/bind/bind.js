const { openGuestWebview } = require('../../utils/session')

Page({
  onLoad() {
    wx.redirectTo({ url: '/pages/bootstrap/bootstrap?mode=bind' })
  },

  onBrowseTap() {
    openGuestWebview()
  },
})
