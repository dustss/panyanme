const { trySilentLogin } = require('../../utils/autoLogin')
const {
  getGuestH5Url,
  buildAuthH5Url,
  extractH5Path,
  DEFAULT_GUEST_PATH,
} = require('../../utils/session')
const { appendMpShellToPath, appendMpShellToUrl } = require('../../utils/mpShell')
const { h5Base } = require('../../utils/config')
const { reportEvent, getPlatform, isAndroid } = require('../../utils/analytics')

const VISIT_COUNT_KEY = 'panyanme_visit_count'
const ADD_TIP_SHOWN_KEY = 'panyanme_add_tip_shown'
const ANDROID_RETRY_BLANK_MS = 120

function isMpBootstrapUrl(url) {
  return !!url && url.includes('/mp-bootstrap')
}

function buildGuestUrlForPath(targetPath) {
  return appendMpShellToUrl(`${h5Base}${appendMpShellToPath(targetPath || DEFAULT_GUEST_PATH)}`)
}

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
    const guestUrl = pending || (sharedPath
      ? appendMpShellToUrl(`${h5Base}${appendMpShellToPath(sharedPath)}`)
      : getGuestH5Url())
    const targetPath = sharedPath
      ? appendMpShellToPath(sharedPath)
      : extractH5Path(guestUrl)
    this._targetPath = targetPath
    this._fromShare = !!sharedPath
    this._loadStartAt = Date.now()
    this._h5Loaded = false
    this._authUpgraded = false
    this._canonicalGuestUrl = ''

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
    this._loadStartAt = Date.now()
    this._h5Loaded = false
    this.setData({ h5Url: pending, loading: true, loadError: false })
  },

  async resolveInitialUrl(guestUrl) {
    const android = isAndroid()
    let authUrl = null

    if (android) {
      this.setData({ h5Url: guestUrl })
    }

    try {
      const token = await trySilentLogin()
      if (token) {
        const app = getApp()
        app.globalData.exchangeToken = token
        authUrl = buildAuthH5Url(token, this._targetPath)
      }
    } catch (_err) {
      /* 保持游客 URL */
    }

    if (authUrl) {
      const needsReload = android && this._h5Loaded && this.data.h5Url !== authUrl
      if (needsReload) {
        this._loadStartAt = Date.now()
        this._h5Loaded = false
      }
      this.setData({ h5Url: authUrl, loading: needsReload || this.data.loading })
      this._authUpgraded = true
      return
    }

    if (!android) {
      this.setData({ h5Url: guestUrl })
    }
  },

  onWebViewLoad() {
    this._h5Loaded = true
    this.setData({ loading: false, loadError: false })
    const durationMs = Date.now() - (this._loadStartAt || Date.now())
    const path = this._targetPath || appendMpShellToPath(DEFAULT_GUEST_PATH)
    reportEvent('webview_load', {
      platform: getPlatform(),
      duration_ms: durationMs,
      path,
      auth_upgraded: this._authUpgraded ? '1' : '0',
    })
    if (path.includes('/gyms') || path.includes('/gym')) {
      reportEvent('gym_view', {
        path,
        from_share: this._fromShare ? '1' : '0',
        platform: getPlatform(),
      })
    }
  },

  onWebViewMessage(e) {
    const messages = e.detail.data || []
    for (let i = 0; i < messages.length; i += 1) {
      const msg = messages[i]
      if (!msg || typeof msg !== 'object') continue
      if (msg.type === 'sharePath' && msg.path) {
        const path = String(msg.path)
        this._targetPath = appendMpShellToPath(path.startsWith('/') ? path : `/${path}`)
        this._canonicalGuestUrl = buildGuestUrlForPath(this._targetPath)
      }
      if (msg.type === 'sessionClear') {
        app.clearExchangeSession()
      }
      if (msg.type === 'shareTitle' && msg.title) {
        this._shareTitle = String(msg.title)
      }
      if (msg.type === 'shareClick') {
        reportEvent('share', {
          channel: 'h5_button',
          path: this._targetPath || appendMpShellToPath(DEFAULT_GUEST_PATH),
        })
      }
      if (msg.type === 'loginClick') {
        reportEvent('login_click', { source: 'h5_button' })
      }
      if (msg.type === 'gymView' && msg.path) {
        reportEvent('gym_view', {
          path: String(msg.path),
          from_share: this._fromShare ? '1' : '0',
          platform: getPlatform(),
        })
      }
    }
  },

  onWebViewError() {
    const durationMs = Date.now() - (this._loadStartAt || Date.now())
    reportEvent('webview_load', {
      platform: getPlatform(),
      duration_ms: durationMs,
      path: this._targetPath || '',
      error: '1',
    })
    this.setData({ loading: false, loadError: true })
  },

  onRetryLoad() {
    if (isMpBootstrapUrl(this.data.h5Url)) {
      const guestUrl = this._canonicalGuestUrl || buildGuestUrlForPath(this._targetPath)
      this._loadStartAt = Date.now()
      this._h5Loaded = false
      this._authUpgraded = false
      this.setData({ loading: true, loadError: false, h5Url: '' })
      this.resolveInitialUrl(guestUrl)
      return
    }

    const current = this.data.h5Url
    const blankMs = isAndroid() ? ANDROID_RETRY_BLANK_MS : 50
    this._loadStartAt = Date.now()
    this._h5Loaded = false
    this.setData({ loading: true, loadError: false, h5Url: '' })
    setTimeout(() => {
      this.setData({ h5Url: current || getGuestH5Url() })
    }, blankMs)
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
    const path = encodeURIComponent(this._targetPath || appendMpShellToPath(DEFAULT_GUEST_PATH))
    reportEvent('share', {
      channel: 'message',
      path: this._targetPath || appendMpShellToPath(DEFAULT_GUEST_PATH),
    })
    return {
      title: this._shareTitle || '攀岩么 - 发现身边的攀岩馆',
      path: `/pages/webview/webview?path=${path}`,
    }
  },

  onShareTimeline() {
    const path = encodeURIComponent(this._targetPath || appendMpShellToPath(DEFAULT_GUEST_PATH))
    reportEvent('share', {
      channel: 'timeline',
      path: this._targetPath || appendMpShellToPath(DEFAULT_GUEST_PATH),
    })
    return {
      title: this._shareTitle || '攀岩么 - 发现身边的攀岩馆',
      query: `path=${path}`,
    }
  },
})
