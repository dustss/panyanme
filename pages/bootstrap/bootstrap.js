const {
  wechatLoginAndExchange,
  bindAccountAndExchange,
  completeProfileAndEnter,
} = require('../../utils/loginFlow')
const { openGuestWebview, proceedAfterExchange } = require('../../utils/session')
const {
  PRIVACY_AGREE_BUTTON_ID,
  queryPrivacySetting,
  openPrivacyContract,
} = require('../../utils/privacy')

Page({
  data: {
    mode: 'home',
    profilePhase: 'authorize',
    needPrivacyAuthorization: false,
    showPrivacyPopup: false,
    privacyContractName: '',
    avatarUrl: '',
    nickname: '',
    nicknameFocus: false,
    username: '',
    password: '',
    loading: false,
    submitting: false,
    error: null,
  },

  onLoad(options) {
    const app = getApp()
    this._privacyHandler = (resolve) => {
      this._privacyResolve = resolve
      if (this.data.mode === 'profile') {
        this.setData({ showPrivacyPopup: true })
      }
    }
    app.globalData.privacyHandler = this._privacyHandler

    if (options.mode === 'bind') {
      this.setData({ mode: 'bind' })
      return
    }
    if (options.from === 'webview') {
      const app = getApp()
      app.globalData.returnToWebview = true
      if (options.resume) {
        try {
          app.globalData.resumeH5Path = decodeURIComponent(options.resume)
        } catch (_e) {
          app.globalData.resumeH5Path = ''
        }
      }
    }
    if (options.step === 'profile') {
      this.startProfileFlow()
      return
    }
    if (options.auto === '1') {
      this.wechatLogin()
    }
  },

  onUnload() {
    const app = getApp()
    if (app.globalData.privacyHandler === this._privacyHandler) {
      app.globalData.privacyHandler = null
    }
  },

  onWechatLoginTap() {
    this.wechatLogin()
  },

  onShowBindTap() {
    this.setData({ mode: 'bind', error: null })
  },

  onBackHomeTap() {
    this.setData({ mode: 'home', error: null })
  },

  onBrowseTap() {
    openGuestWebview()
  },

  onUsernameInput(e) {
    this.setData({ username: (e.detail && e.detail.value) || '' })
  },

  onPasswordInput(e) {
    this.setData({ password: (e.detail && e.detail.value) || '' })
  },

  async wechatLogin() {
    this.setData({ mode: 'loading', loading: true, error: null })
    try {
      const result = await wechatLoginAndExchange()
      this.setData({ loading: false })
      proceedAfterExchange(result)
    } catch (err) {
      this.setData({
        mode: 'error',
        loading: false,
        error: (err && err.message) || '登录失败，请重试',
      })
    }
  },

  async onBindSubmitTap() {
    if (this.data.submitting) return

    const username = this.data.username.trim()
    const password = this.data.password
    if (!username || !password) {
      this.setData({ error: '请输入用户名和密码' })
      return
    }

    this.setData({ submitting: true, error: null })
    try {
      const result = await bindAccountAndExchange(username, password)
      this.setData({ submitting: false })
      proceedAfterExchange(result)
    } catch (err) {
      this.setData({
        submitting: false,
        error: (err && err.message) || '绑定失败，请重试',
      })
    }
  },

  startProfileFlow() {
    if (!getApp().globalData.exchangeToken) {
      this.setData({ mode: 'home' })
      return
    }
    this.setData({
      mode: 'profile',
      profilePhase: 'authorize',
      avatarUrl: '',
      nickname: '',
      nicknameFocus: false,
      loading: false,
      submitting: false,
      error: null,
    })
    this.initProfilePrivacy()
  },

  async initProfilePrivacy() {
    try {
      const { needAuthorization, privacyContractName } = await queryPrivacySetting()
      this.setData({
        needPrivacyAuthorization: needAuthorization,
        privacyContractName,
      })
    } catch (_err) {
      this.setData({ needPrivacyAuthorization: true })
    }
  },

  finishPrivacyAuthorization(agreed) {
    if (this._privacyResolve) {
      this._privacyResolve(
        agreed
          ? { buttonId: PRIVACY_AGREE_BUTTON_ID, event: 'agree' }
          : { event: 'disagree' }
      )
      this._privacyResolve = null
    }
    this.setData({ showPrivacyPopup: false })
  },

  onDeferredPrivacyAgree() {
    this.finishPrivacyAuthorization(true)
  },

  onDeferredPrivacyDisagree() {
    this.finishPrivacyAuthorization(false)
    this.setData({ error: '需同意隐私指引后才能使用头像功能' })
  },

  onOpenPrivacyContract() {
    openPrivacyContract()
  },

  onAuthRefuse() {
    this.finishPrivacyAuthorization(false)
    this.enterCustomProfile('请手动选择头像并设置昵称')
  },

  onSkipProfileTap() {
    this.finishPrivacyAuthorization(false)
    const app = getApp()
    app.globalData.exchangeToken = null
    openGuestWebview()
  },

  /** 微信头像：chooseAvatar 回调拿到临时路径（官方唯一途径） */
  onWechatAvatarChosen(e) {
    const avatarUrl = (e.detail && e.detail.avatarUrl) || ''
    if (!avatarUrl) return
    this.setData({ avatarUrl, error: null, nicknameFocus: true })
    this.trySubmitWechatProfile()
  },

  onNicknameInput(e) {
    this.setData({ nickname: (e.detail && e.detail.value) || '' })
  },

  onNicknameBlur(e) {
    this.setData({ nickname: (e.detail && e.detail.value) || '' })
    this.trySubmitWechatProfile()
  },

  /** 昵称：type=nickname 输入框 + 用户点选键盘上方微信昵称；安全检测通过后自动提交 */
  onNicknameReview(e) {
    const { pass } = e.detail || {}
    if (pass === false) {
      this.setData({
        nickname: '',
        error: '昵称未通过安全检测，请重新点选微信昵称',
      })
      return
    }
    if (pass === true) {
      this.setData({ error: null })
      this.trySubmitWechatProfile()
    }
  },

  trySubmitWechatProfile() {
    if (this.data.submitting || this.data.profilePhase !== 'authorize') return
    const avatarUrl = this.data.avatarUrl || ''
    const nickname = (this.data.nickname || '').trim()
    if (!avatarUrl || !nickname) return
    this.submitWechatProfile()
  },

  async submitWechatProfile() {
    if (this.data.submitting) return
    const exchangeToken = this.getExchangeToken()
    if (!exchangeToken) return

    const nickname = (this.data.nickname || '').trim()
    const avatarPath = this.data.avatarUrl || ''
    if (!nickname || !avatarPath) return

    this.setData({ submitting: true, error: null })
    try {
      await completeProfileAndEnter({ exchangeToken, nickname, avatarPath })
    } catch (err) {
      this.setData({
        submitting: false,
        error: (err && err.message) || '登录失败，请重试',
      })
    }
  },

  enterCustomProfile(error) {
    this.setData({
      profilePhase: 'custom',
      avatarUrl: '',
      nickname: '',
      error: error || null,
    })
  },

  onChooseCustomAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file || !file.tempFilePath) return
        this.setData({ avatarUrl: file.tempFilePath, error: null })
      },
    })
  },

  onCustomNicknameInput(e) {
    this.setData({ nickname: (e.detail && e.detail.value) || '' })
  },

  async onCustomConfirmTap() {
    if (this.data.submitting) return
    const nickname = this.data.nickname.trim()
    if (!nickname) {
      this.setData({ error: '请填写昵称' })
      return
    }
    await this.submitCustomProfile()
  },

  async submitCustomProfile() {
    if (this.data.submitting) return
    const exchangeToken = this.getExchangeToken()
    if (!exchangeToken) return

    const nickname = this.data.nickname.trim()
    const avatarPath = this.data.avatarUrl || ''
    if (!nickname || !avatarPath) {
      this.setData({ error: '请先选择头像并填写昵称' })
      return
    }

    this.setData({ submitting: true, error: null })
    try {
      await completeProfileAndEnter({
        exchangeToken,
        nickname,
        avatarPath,
      })
    } catch (err) {
      this.setData({
        submitting: false,
        error: (err && err.message) || '注册失败，请重试',
      })
    }
  },

  getExchangeToken() {
    const exchangeToken = getApp().globalData.exchangeToken
    if (!exchangeToken) {
      this.setData({ mode: 'home' })
      return null
    }
    return exchangeToken
  },
})
