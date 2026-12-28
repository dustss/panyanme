# 攀岩么 · 微信小程序

把岩馆里的线路发给朋友时，可以让目标岩点保留原色，让旁边几条线退到灰色背景里。岩友打开小程序就能看图、记录尝试、分享解法。

**[免登录体验岩点高亮](https://dustss.github.io/panyanme-community/)**　·　[完整社区源码](https://github.com/dustss/panyanme-community)　·　[用自己的照片生成线路图](https://github.com/dustss/rock-sam-highlighter)

[![攀岩么岩点高亮。左侧点选七颗粉色岩点，右侧只留下所选线路的颜色。](docs/hold-preview.png)](https://dustss.github.io/panyanme-community/)

可以先试试[同一面墙上的黑线](https://dustss.github.io/panyanme-community/#ink)和[爱心线](https://dustss.github.io/panyanme-community/#heart)。长按保存或下载高亮图，欢迎发给岩友交流，也欢迎把自己做的工具和改进分享回来。

## 接入自己的社区

本仓提供微信登录、账号绑定、WebView、位置和分享入口。岩点分割和线路管理在 [Web 与视觉服务](https://github.com/dustss/panyanme-community) 中运行。

1. 先启动自己的社区服务，再用微信开发者工具导入本仓。请换成你自己的 AppID 和业务域名。
2. 在 [utils/config.js](utils/config.js) 填入自己的 API、H5 地址。开发者工具本地调试可把 `project.private.config.json.example` 复制为 `project.private.config.json`，设 `useDevServer` 为 `true`。环境切换见[配置说明](docs/environment-switch.md)。
3. 在自己的后端配置 `WECHAT_MINIPROGRAM_APP_ID` 和 `WECHAT_MINIPROGRAM_APP_SECRET`。AppSecret 只放服务端。用自己的测试账号验证登录、打开线路、位置授权及分享后返回。
4. 真机预览或上传前，核对 `utils/env.js`、请求域名和业务域名。请勿把本地覆盖配置、登录凭据或用户照片提交到仓库。

原创代码采用 [MIT](LICENSE)。欢迎 Fork、改造和分享。反馈小程序兼容性问题时，请附系统版本、微信版本和操作步骤。[交流与反馈](https://github.com/dustss/panyanme/issues/new/choose) · [贡献指南](CONTRIBUTING.md)

示范素材、商标和第三方组件的说明见 [NOTICE.md](NOTICE.md)。
