const { toGcj02 } = require('../../utils/coordConvert')

Page({
  data: {
    mapOpened: false,
  },

  onLoad(options) {
    const name = options.name ? decodeURIComponent(options.name) : '目的地'
    const address = options.address ? decodeURIComponent(options.address) : ''
    const mode = options.mode || ''

    if (mode === 'copy' || !options.lat || !options.lng) {
      this.copyAddressAndExit(address || name)
      return
    }

    const lat = Number(options.lat)
    const lng = Number(options.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      this.copyAddressAndExit(address || name)
      return
    }

    const coordType = options.coordType || 'bd09ll'
    const gcj = toGcj02(lat, lng, coordType)

    wx.openLocation({
      latitude: gcj.latitude,
      longitude: gcj.longitude,
      name,
      address: address || name,
      scale: 16,
      success: () => {
        this.setData({ mapOpened: true })
      },
      fail: () => {
        wx.showToast({ title: '打开地图失败', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
      },
    })
  },

  onShow() {
    if (this.data.mapOpened) {
      wx.navigateBack()
    }
  },

  copyAddressAndExit(text) {
    const value = (text || '').trim()
    if (!value) {
      wx.showToast({ title: '暂无导航信息', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    wx.setClipboardData({
      data: value,
      success: () => {
        wx.showModal({
          title: '暂无精确坐标',
          content: `地址已复制：${value}\n请打开地图 App 搜索导航`,
          showCancel: false,
          success: () => wx.navigateBack(),
        })
      },
      fail: () => {
        wx.showToast({ title: '复制失败', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
      },
    })
  },
})
