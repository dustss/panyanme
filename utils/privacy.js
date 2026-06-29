const PRIVACY_AGREE_BUTTON_ID = 'privacy-agree-btn'

/**
 * 查询用户是否还有待同意的隐私政策。
 * @see https://developers.weixin.qq.com/miniprogram/dev/framework/user-privacy/PrivacyAuthorize.html
 */
function queryPrivacySetting() {
  return new Promise((resolve) => {
    if (!wx.getPrivacySetting) {
      resolve({ needAuthorization: false, privacyContractName: '' })
      return
    }
    wx.getPrivacySetting({
      success: (res) => {
        resolve({
          needAuthorization: !!res.needAuthorization,
          privacyContractName: res.privacyContractName || '',
        })
      },
      fail: () => {
        resolve({ needAuthorization: true, privacyContractName: '' })
      },
    })
  })
}

function openPrivacyContract() {
  if (!wx.openPrivacyContract) return
  wx.openPrivacyContract({})
}

module.exports = {
  PRIVACY_AGREE_BUTTON_ID,
  queryPrivacySetting,
  openPrivacyContract,
}
