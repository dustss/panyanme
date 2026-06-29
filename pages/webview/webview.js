const { trySilentLogin } = require('../../utils/autoLogin')
const {
  getGuestH5Url,
  buildAuthH5Url,
  extractH5Path,
  DEFAULT_GUEST_PATH,
} = require('../../utils/session')
const { h5Base } = require('../../utils/config')

const VISIT_COUNT_KEY = 'panyanme_visit_count'
const ADD_TIP_SHOWN_KEY = 'panyanme_add_tip_shown'

Page({
  data: {
    h5Url: '',
    loading: true,
    loadError: false,
  },

  onLoad(options) {
    const app = getApp()
    const sharedPath = options.path ? decodeURIComponent(options.path) : ''
    const pending = app.globalData.pendingH5Url
    const guestUrl = pending || (sharedPath ? `${h5Base}${sharedPath}` : getGuestH5Url())
    this._targetPath = sharedPath || extractH5Path(guestUrl)

    app.globalData.pendingH5Url = ''
    this._shareTitle = ''
    this.setData({ h5Url: '', loading: true, loadError: false })

    this.resolveInitialUrl(guestUrl)
    this.trackVisitAndMaybePromptAdd()
  },

  onShow() {
    const app = getApp()
    const pending = app.globalData.pendingH5Url
    if (!pending || pending === this.data.h5Url) return
    app.globalData.pendingH5Url = ''
    this._targetPath = extractH5Path(pending)
    this.setData({ h5Url: pending, loading: true, loadError: false })
  },

  /** 先尝试静默登录，避免先加载游客页再切 auth URL 造成二次白屏 */
  async resolveInitialUrl(guestUrl) {
    try {
      const token = await trySilentLogin()
      if (token) {
        const app = getApp()
        app.globalData.exchangeToken = token
        this.setData({ h5Url: buildAuthH5Url(token, this._targetPath) })
        return
      }
    } catch (_err) {
      /* 保持游客 URL */
    }
    this.setData({ h5Url: guestUrl })
  },

  onWebViewLoad() {
    this.setData({ loading: false, loadError: false })
  },

  onWebViewMessage(e) {
    const messages = e.detail.data || []
    for (let i = 0; i < messages.length; i += 1) {
      const msg = messages[i]
      if (!msg || typeof msg !== 'object') continue
      if (msg.type === 'sharePath' && msg.path) {
        const path = String(msg.path)
        this._targetPath = path.startsWith('/') ? path : `/${path}`
      }
      if (msg.type === 'shareTitle' && msg.title) {
        this._shareTitle = String(msg.title)
      }
    }
  },

  onWebViewError() {
    this.setData({ loading: false, loadError: true })
  },

  onRetryLoad() {
    const current = this.data.h5Url
    this.setData({ loading: true, loadError: false, h5Url: '' })
    setTimeout(() => {
      this.setData({ h5Url: current || getGuestH5Url() })
    }, 50)
  },

  trackVisitAndMaybePromptAdd() {
    const count = (wx.getStorageSync(VISIT_COUNT_KEY) || 0) + 1
    wx.setStorageSync(VISIT_COUNT_KEY, count)
    if (count < 2 || wx.getStorageSync(ADD_TIP_SHOWN_KEY)) return
    if (!wx.checkIsAddedToMyMiniProgram) return

    wx.checkIsAddedToMyMiniProgram({
      success: (res) => {
        if (res.added) return
        setTimeout(() => {
          if (wx.getStorageSync(ADD_TIP_SHOWN_KEY)) return
          wx.setStorageSync(ADD_TIP_SHOWN_KEY, true)
          wx.showModal({
            title: '添加到我的小程序',
            content: '点击右上角「···」，选择「添加到我的小程序」，下次可快速打开岩馆地图。',
            confirmText: '知道了',
            showCancel: false,
          })
        }, 12000)
      },
    })
  },

  onShareAppMessage() {
    const path = encodeURIComponent(this._targetPath || DEFAULT_GUEST_PATH)
    return {
      title: this._shareTitle || '攀岩么 - 发现身边的攀岩馆',
      path: `/pages/webview/webview?path=${path}`,
    }
  },

  onShareTimeline() {
    const path = encodeURIComponent(this._targetPath || DEFAULT_GUEST_PATH)
    return {
      title: this._shareTitle || '攀岩么 - 发现身边的攀岩馆',
      query: `path=${path}`,
    }
  },
})
