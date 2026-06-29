const {
  wechatLoginAndExchange,
  bindAccountAndExchange,
  completeProfileAndEnter,
} = require('../../utils/loginFlow')
const {
  openGuestWebview,
  proceedAfterExchange,
  openWebview,
  appendProfileHint,
  DEFAULT_GUEST_PATH,
} = require('../../utils/session')
const {
  PRIVACY_AGREE_BUTTON_ID,
  queryPrivacySetting,
  openPrivacyContract,
} = require('../../utils/privacy')
const { reportEvent } = require('../../utils/analytics')
const { trySilentLogin } = require('../../utils/autoLogin')

Page({
  data: {
    mode: 'home',
    profilePhase: 'setup',
    profileEdit: false,
    profileFocus: '',
    profileTitle: '设置头像与昵称',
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
      void this.startProfileFlow({
        focus: options.focus,
        edit: options.edit === '1',
      })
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
    reportEvent('login_click', { source: 'wechat' })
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
    const app = getApp()
    app.clearExchangeSession()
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

    reportEvent('login_click', { source: 'bind' })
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

  async startProfileFlow(opts = {}) {
    const app = getApp()
    let exchangeToken = app.globalData.exchangeToken
    if (!exchangeToken) {
      try {
        exchangeToken = await trySilentLogin()
        if (exchangeToken) app.globalData.exchangeToken = exchangeToken
      } catch (_err) {
        /* ignore */
      }
    }
    if (!exchangeToken) {
      this.setData({ mode: 'home', error: '请先登录后再编辑资料' })
      return
    }

    const focus =
      opts.focus === 'avatar' || opts.focus === 'nickname' ? opts.focus : ''
    const profileEdit = !!opts.edit
    let profileTitle = '设置头像与昵称'
    if (profileEdit && focus === 'avatar') profileTitle = '更换头像'
    else if (profileEdit && focus === 'nickname') profileTitle = '修改昵称'
    else if (profileEdit) profileTitle = '编辑资料'

    this.setData({
      mode: 'profile',
      profilePhase: 'setup',
      profileEdit,
      profileFocus: focus,
      profileTitle,
      avatarUrl: '',
      nickname: '',
      nicknameFocus: focus === 'nickname',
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

  /** 稍后再说：保持已登录态进入 H5，由 H5 轻量引导补资料 */
  onSkipProfileTap() {
    if (this.data.submitting) return
    if (this.data.profileEdit) {
      this.onCancelProfileEdit()
      return
    }
    this.finishPrivacyAuthorization(false)
    const app = getApp()
    const token = app.globalData.exchangeToken
    if (!token) {
      openGuestWebview()
      return
    }
    const resumePath = app.globalData.resumeH5Path || DEFAULT_GUEST_PATH
    openWebview(token, appendProfileHint(resumePath))
  },

  onCancelProfileEdit() {
    if (this.data.submitting) return
    const app = getApp()
    if (app.globalData.returnToWebview) {
      wx.navigateBack()
      return
    }
    wx.reLaunch({ url: '/pages/webview/webview' })
  },

  onWechatAvatarChosen(e) {
    const avatarUrl = (e.detail && e.detail.avatarUrl) || ''
    if (!avatarUrl) return
    const shouldFocusNickname =
      !this.data.profileEdit && this.data.profileFocus !== 'avatar'
    this.setData({ avatarUrl, error: null, nicknameFocus: shouldFocusNickname })
    this.tryAutoSubmitProfile()
  },

  onPickCustomAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file || !file.tempFilePath) return
        this.setData({ avatarUrl: file.tempFilePath, error: null, nicknameFocus: false })
      },
    })
  },

  onProfileNicknameInput(e) {
    this.setData({ nickname: (e.detail && e.detail.value) || '' })
  },

  onProfileNicknameBlur(e) {
    this.setData({ nickname: (e.detail && e.detail.value) || '' })
    this.tryAutoSubmitProfile()
  },

  onProfileNicknameReview(e) {
    const { pass } = e.detail || {}
    if (pass === false) {
      this.setData({
        nickname: '',
        error: '昵称未通过安全检测，请换一个昵称',
      })
      return
    }
    if (pass === true) {
      this.setData({ error: null })
      this.tryAutoSubmitProfile()
    }
  },

  tryAutoSubmitProfile() {
    if (this.data.submitting || this.data.profilePhase !== 'setup') return
    if (this.data.profileEdit) return
    const avatarUrl = this.data.avatarUrl || ''
    const nickname = (this.data.nickname || '').trim()
    if (!avatarUrl || !nickname) return
    this.submitProfile()
  },

  onConfirmProfileTap() {
    if (this.data.submitting) return
    const nickname = (this.data.nickname || '').trim()
    const avatarPath = this.data.avatarUrl || ''
    const { profileEdit, profileFocus } = this.data

    if (profileEdit && profileFocus === 'avatar') {
      if (!avatarPath) {
        this.setData({ error: '请先选择头像' })
        return
      }
      this.submitProfile()
      return
    }
    if (profileEdit && profileFocus === 'nickname') {
      if (!nickname) {
        this.setData({ error: '请填写昵称', nicknameFocus: true })
        return
      }
      this.submitProfile()
      return
    }
    if (!avatarPath) {
      this.setData({ error: '请先选择头像' })
      return
    }
    if (!nickname) {
      this.setData({ error: '请填写昵称', nicknameFocus: true })
      return
    }
    this.submitProfile()
  },

  async submitProfile() {
    if (this.data.submitting) return
    const exchangeToken = this.getExchangeToken()
    if (!exchangeToken) return

    const nickname = (this.data.nickname || '').trim()
    const avatarPath = this.data.avatarUrl || ''
    const { profileEdit, profileFocus } = this.data

    if (profileEdit && profileFocus === 'avatar' && !avatarPath) return
    if (profileEdit && profileFocus === 'nickname' && !nickname) return
    if (!profileEdit && (!nickname || !avatarPath)) return

    this.setData({ submitting: true, error: null })
    try {
      await completeProfileAndEnter({
        exchangeToken,
        nickname: profileEdit && profileFocus === 'avatar' ? undefined : nickname,
        avatarPath: profileEdit && profileFocus === 'nickname' ? undefined : avatarPath,
      })
    } catch (err) {
      this.setData({
        submitting: false,
        error: (err && err.message) || '保存失败，请重试',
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
