/**
 * 微信数据分析自定义事件（需在公众平台配置事件名与参数）。
 * 所有上报均静默失败，不影响主流程。
 */

function sanitizeParams(data) {
  const out = {}
  if (!data || typeof data !== 'object') return out
  Object.keys(data).forEach((key) => {
    const val = data[key]
    if (val == null || val === '') return
    out[key] = String(val).slice(0, 200)
  })
  return out
}

function reportEvent(name, data) {
  if (!name || typeof wx.reportEvent !== 'function') return
  try {
    wx.reportEvent(name, sanitizeParams(data))
  } catch (_err) {
    /* ignore */
  }
}

function getPlatform() {
  try {
    const info = wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync()
    return info.platform || 'unknown'
  } catch (_err) {
    return 'unknown'
  }
}

function isAndroid() {
  return getPlatform() === 'android'
}

module.exports = {
  reportEvent,
  getPlatform,
  isAndroid,
}
