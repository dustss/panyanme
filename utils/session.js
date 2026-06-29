const { h5Base } = require('./config')

/** 未登录默认入口：岩馆 Tab · 地图视图（H5 /gyms?view=map） */
const DEFAULT_GUEST_PATH = '/gyms?view=map'

function getGuestH5Url() {
  return `${h5Base}${DEFAULT_GUEST_PATH}`
}

function launchWebview(h5Url) {
  const app = getApp()
  app.globalData.pendingH5Url = h5Url
  wx.reLaunch({ url: '/pages/webview/webview' })
}

function buildAuthH5Url(exchangeToken, nextPath) {
  const encoded = encodeURIComponent(exchangeToken)
  const next = encodeURIComponent(nextPath || DEFAULT_GUEST_PATH)
  return `${h5Base}/mp-bootstrap?exchange=${encoded}&next=${next}`
}

function extractH5Path(h5Url) {
  if (!h5Url || !h5Base) return DEFAULT_GUEST_PATH
  if (h5Url.startsWith(h5Base)) {
    const path = h5Url.slice(h5Base.length)
    return path.startsWith('/') ? path : `/${path}`
  }
  return DEFAULT_GUEST_PATH
}

function findWebviewPageIndex() {
  const pages = getCurrentPages()
  for (let i = pages.length - 1; i >= 0; i -= 1) {
    if (pages[i].route === 'pages/webview/webview') {
      return i
    }
  }
  return -1
}

/** 登录完成后回到已有 WebView（保留浏览上下文，避免 reLaunch 清空栈） */
function resumeWebviewAfterAuth(exchangeToken, nextPath) {
  const app = getApp()
  const h5Url = buildAuthH5Url(exchangeToken, nextPath)
  app.globalData.exchangeToken = exchangeToken
  app.globalData.pendingH5Url = h5Url
  app.globalData.returnToWebview = false
  app.globalData.resumeH5Path = ''

  const webviewIdx = findWebviewPageIndex()
  const pages = getCurrentPages()
  if (webviewIdx >= 0 && pages.length > webviewIdx + 1) {
    wx.navigateBack({ delta: pages.length - 1 - webviewIdx })
    return
  }
  if (webviewIdx === 0 && pages.length === 1) {
    const webview = pages[0]
    if (webview && typeof webview.setData === 'function') {
      webview._targetPath = nextPath || DEFAULT_GUEST_PATH
      webview.setData({ h5Url, loading: true, loadError: false })
      return
    }
  }
  launchWebview(h5Url)
}

function openWebview(exchangeToken, nextPath) {
  const app = getApp()
  if (app.globalData.returnToWebview) {
    resumeWebviewAfterAuth(exchangeToken, nextPath)
    return
  }
  const h5Url = buildAuthH5Url(exchangeToken, nextPath)
  app.globalData.exchangeToken = exchangeToken
  launchWebview(h5Url)
}

function openGuestWebview() {
  launchWebview(getGuestH5Url())
}

function appendProfileHint(path) {
  if (!path) return `${DEFAULT_GUEST_PATH}?mp_profile=1`
  if (path.includes('mp_profile=')) return path
  return path.includes('?') ? `${path}&mp_profile=1` : `${path}?mp_profile=1`
}

function proceedAfterExchange({ exchangeToken, needsProfile }) {
  const app = getApp()
  app.globalData.exchangeToken = exchangeToken
  const resumePath = app.globalData.resumeH5Path || DEFAULT_GUEST_PATH
  const nextPath = needsProfile ? appendProfileHint(resumePath) : resumePath
  openWebview(exchangeToken, nextPath)
}

module.exports = {
  DEFAULT_GUEST_PATH,
  getGuestH5Url,
  buildAuthH5Url,
  extractH5Path,
  resumeWebviewAfterAuth,
  openWebview,
  openGuestWebview,
  proceedAfterExchange,
}
