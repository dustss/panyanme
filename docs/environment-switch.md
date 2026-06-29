# 小程序环境切换（prod / dev / local）

本文说明如何在 **生产（prod）**、**测试站（dev）**、**本地联调（local）** 之间切换 API / H5 根地址。

## 环境一览

| 环境 | 开关 | API 根地址 | H5 根地址 | 说明 |
|------|------|------------|-----------|------|
| **prod** | `useDevSite: false` 且 `useDevServer: false` | `https://climbing.dusts.me/api` | `https://climbing.dusts.me` | 正式生产站 |
| **dev** | `useDevSite: true` 且 `useDevServer: false` | `https://dev.climbing.dusts.me/api` | `https://dev.climbing.dusts.me` | 测试站（staging） |
| **local** | `useDevServer: true` | `http://127.0.0.1:8000/api` | `http://127.0.0.1:5173` | 开发者工具本地后端 |

优先级：`useDevServer` > `useDevSite` > 默认 prod。

## 涉及文件

| 文件 | 是否随上传包发布 | 作用 |
|------|------------------|------|
| `utils/env.js` | **是** | 上传微信后的默认环境；无 `project.private.config.json` 时以此为准 |
| `project.private.config.json` | **否** | 仅本地开发者工具生效，可覆盖 `env.js` |
| `utils/config.js` | 是 | 读取上述配置并解析最终 `apiBase` / `h5Base`（一般无需手改） |

## 切换到 dev（测试站）

1. 编辑 `utils/env.js`：

```js
module.exports = {
  useDevSite: true,
  useDevServer: false,
}
```

2. 编辑 `project.private.config.json`（本地联调保持一致）：

```json
"useDevSite": true,
"useDevServer": false
```

3. 重新编译 / 预览小程序。

## 切换到 prod（生产）

1. 编辑 `utils/env.js`：

```js
module.exports = {
  useDevSite: false,
  useDevServer: false,
}
```

2. 编辑 `project.private.config.json`：

```json
"useDevSite": false,
"useDevServer": false
```

3. 重新编译 / 预览小程序。

## 切换到 local（本地后端）

仅本地开发时使用；**不要**把 `useDevServer: true` 写入 `utils/env.js`（会随包上传）。

在 `project.private.config.json` 中设置：

```json
"useDevSite": false,
"useDevServer": true
```

并在开发者工具中关闭或按需调整「不校验合法域名」等本地调试选项。

## 当前状态（维护时请同步更新）

- **当前环境**：dev（`useDevSite: true`）
- 最后更新：2026-06-29

## 微信后台域名

- **prod**：`climbing.dusts.me` — request 合法域名 + 业务域名
- **dev**：`dev.climbing.dusts.me` — request 合法域名 + 业务域名

真机预览或体验版若未配置对应域名，请求会被微信拦截。

## 给 AI / 协作者的快速指令

- 「切到 dev」→ 两处 `useDevSite: true`，`useDevServer: false`
- 「切到 prod」→ 两处 `useDevSite: false`，`useDevServer: false`
- 「切到 local」→ 仅 `project.private.config.json` 设 `useDevServer: true`

详细逻辑见 `utils/config.js` 中 `resolveEndpoints()`。
