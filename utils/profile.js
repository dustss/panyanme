const { apiBase } = require('./config')

function parseUploadResponse(res) {
  let data = res.data
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch (_e) {
      data = null
    }
  }
  if (res.statusCode === 200 && data && data.ok !== false) {
    return
  }
  const detail =
    (data && (data.detail || data.message)) || `保存失败（HTTP ${res.statusCode}）`
  throw new Error(typeof detail === 'string' ? detail : '保存失败')
}

/**
 * 用 exchange_token 上传微信头像/昵称（进入 WebView 前）
 * @param {{ exchangeToken: string, nickname?: string, avatarPath?: string }} opts
 */
async function submitWechatProfile(opts) {
  const { exchangeToken, nickname, avatarPath } = opts
  const trimmedNickname = (nickname || '').trim()

  if (avatarPath && /^https?:\/\//i.test(avatarPath)) {
    return postProfileForm({
      exchange_token: exchangeToken,
      nickname: trimmedNickname,
      avatar_url: avatarPath,
    })
  }

  if (avatarPath) {
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${apiBase}/auth/wechat/miniprogram/profile`,
        filePath: avatarPath,
        name: 'file',
        formData: {
          exchange_token: exchangeToken,
          nickname: trimmedNickname,
        },
        success(res) {
          try {
            parseUploadResponse(res)
            resolve()
          } catch (err) {
            reject(err)
          }
        },
        fail(err) {
          reject(new Error(err.errMsg || '头像上传失败'))
        },
      })
    })
  }

  if (!trimmedNickname) {
    return Promise.reject(new Error('请填写昵称或选择头像'))
  }

  return postProfileForm({
    exchange_token: exchangeToken,
    nickname: trimmedNickname,
  })
}

function postProfileForm(data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${apiBase}/auth/wechat/miniprogram/profile`,
      method: 'POST',
      header: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data,
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.ok !== false) {
          resolve()
          return
        }
        const detail =
          (res.data && (res.data.detail || res.data.message)) ||
          `保存失败（HTTP ${res.statusCode}）`
        reject(new Error(typeof detail === 'string' ? detail : '保存失败'))
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      },
    })
  })
}

module.exports = {
  submitWechatProfile,
}
