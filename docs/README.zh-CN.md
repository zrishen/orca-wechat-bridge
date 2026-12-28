# 微信连接器

[English](../README.md) | **简体中文**

这是一个非官方第三方 Orca 插件，和 Orca、腾讯都没有关联，也没有得到它们的认可。

在手机微信里直接和 Orca Bot 聊天。扫一次二维码，选一个已经在 Orca 里打开的 Bot 聊天，消息就能双向流转。所有功能都在 Orca 里运行，不需要 Python，不需要计划任务，也没有单独的桥接程序。

![微信连接器面板：已连接并显示 Orca Bot 聊天列表](screenshot.png)

## 快速开始

**环境要求：** Orca 1.4.316 或更新版本（Windows、macOS 或 Linux）。主要在 Windows 上用 Orca 1.4.319 验证过。

在 Orca 插件中心安装（设置 → 插件，搜索 **微信** 或 **WeChat**），或者用命令行安装：

```sh
orca plugin install zrishen/orca-wechat-bridge
orca plugin open zrishen.wechat-panel --panel wechat-panel
```

如果 Orca 要求授权，用同一条安装命令加上 `--approve <指纹>` 再执行一次。

然后：

1. 从 Orca 右侧栏打开 **微信连接器（非官方第三方）**。
2. 点 **「登录微信」** 扫码。面板里的二维码不好扫时，可以在系统查看器里打开二维码，或者复制登录链接。
3. 在 **「绑定的聊天」** 列表里选择一个已有的 Orca Bot 和聊天。
4. 用微信给已绑定的账号发一条消息。Bot 的回复会回到微信，桌面端看到的是同一段对话。

从旧版 `orca-im-bridge` 过来的话，先停掉旧计划任务再登录。详见[从 orca-im-bridge 迁移](#从-orca-im-bridge-迁移)。

## 功能

- **在微信里跟任意已打开的 Orca Bot 聊天。** 面板列出已有 Bot 和它们没关闭的聊天，用真实的 Orca 头像。点一下就能切换，也可以在微信里用 `/bot`、`/chat`。连接器不会新建 Bot 或聊天。
- **桌面和手机共用一段对话。** 微信和 Orca 桌面用同一个聊天和上下文。在微信里发 `/model`、`/effort` 可以修改 Bot 的默认模型和推理强度，对后续新聊天生效。
- **在手机上跟进桌面的任务。** 桌面聊天里新完成的回复可以同步到微信。旧历史不会回放，微信发起的对话也不会重复发。
- **图片、文件、视频和语音双向传。** 你在微信里发的媒体会交给 Bot。Bot 在回复里写 `[WX_FILE:<绝对路径>]` 就能把文件发回给你。文件必须放在连接器的 `outbox` 目录（默认是 `%LOCALAPPDATA%\orca-wechat-bridge\outbox`），或者在 `attachmentDirs` 里加过白名单的目录。
- **中英双语界面。** 默认跟随 Orca 界面语言，也可以在面板里用 `中文` / `EN` 切换。
- **安静、像 Orca 自带的面板。** 右侧栏面板的样子贴近 Orca 原生的 Bot 列表，状态栏只占一小块。只有真出错时才显示提示。
- **默认保护隐私。** 登录令牌存在 Orca 的加密密钥存储或本机私有文件里。面板、状态栏和日志只显示脱敏后的 ID。

## 微信命令

不是命令的消息会直接送进当前选中的聊天。命令请用已登录主人的私聊发送，连接器会自己回复，不会转给 Bot。

| 命令 | 作用 |
| --- | --- |
| `/help`（或 `/start`） | 显示这个列表。 |
| `/status` | 查看连接状态、当前 Bot 和聊天、Bot 默认模型/推理强度，以及运行状态。 |
| **切换聊天** | |
| `/bot`（或 `/b`） | 列出 Orca Bot、当前聊天和未关闭的聊天数。 |
| `/bot <序号\|名称> [首句]` | 切换到该 Bot 的主聊天，可以顺便发第一句话（比如 `/bot 2 你好`）。 |
| `/chat`（或 `/chats`） | 列出当前 Bot 下所有未关闭的聊天。 |
| `/chat <序号\|名称\|home> [首句]` | 切换到指定聊天，可以顺便发第一句话。 |
| **模型与推理强度** | |
| `/model`（或 `/m`） | 查看当前 Bot 的 Agent 可用模型。 |
| `/model <序号\|id> [effort]` | 设置 Bot 的默认模型和默认推理强度。只影响后续新聊天和使用默认设置的聊天，不会改单个聊天自己的设置。 |
| `/effort <low\|medium\|high\|xhigh\|max>` | 设置 Bot 的默认推理强度。 |
| **同步与历史** | |
| `/sync` | 查看当前聊天有没有开启桌面到微信的同步。 |
| `/sync on` / `/sync off` | 打开或关闭当前聊天的桌面到微信同步。 |
| `/history [N]` | 查看当前聊天最近 `N` 条文字消息（默认 `10`，最多 `30`）。只读。 |
| **上下文与队列** | |
| `/compact` | 压缩当前聊天的上下文。只支持不带参数；要附带说明请在 Orca 桌面端操作。 |
| `/stop` | 清空微信待发队列，不会取消正在跑的回合；要停止请到 Orca 桌面端操作。跑完后最终结果仍会返回微信。 |

`/clear`、`/new`、`/reset` 都不支持：公开的 Orca CLI 不能清空远程聊天，连接器也不会新建聊天。清空上下文请在 Orca 桌面端操作，切换聊天用 `/chat` 和 `/bot`。只接受已登录主人的私聊；群聊和其它发送者会被忽略。

## 设置

打开 **设置 → 插件 → 微信连接器（非官方第三方）**：

| 设置项 | 默认值 | 说明 |
| --- | --- | --- |
| `language` | `auto` | 界面语言：`auto` 跟随 Orca，`zh-CN` 简体中文，`en` English。 |
| `dataDir` | 空（Windows 为 `%LOCALAPPDATA%\orca-wechat-bridge`，其它系统为 `~/.orca-wechat-bridge`） | 保存登录数据、媒体缓存、`outbox` 目录和状态的目录。 |
| `attachmentDirs` | 空（只允许 outbox） | 额外允许通过 `[WX_FILE:<路径>]` 发到微信的绝对路径目录，每行一个。`dataDir\outbox` 里的文件始终允许。 |

## 注意事项

- **非官方，本身也容易受微信改动影响。** 连接器依赖未公开的微信 ClawBot / iLink 机器人通道，微信随时可能调整，登录、收发消息或媒体功能可能需要跟着更新。
- **公开 API 的限制。** `/clear` 用不了；`/compact` 只支持不带参数；`/stop` 没法取消正在跑的回合。连接器也不会新建聊天。清空上下文或停止正在跑的回合请在 Orca 桌面端操作。
- **同步只发最终文字。** 登录并选好聊天后，桌面端新完成的回复会同步到微信；思考过程、工具调用、报错和失败/取消的回合会跳过。旧历史不会回放，需要时用 `/history`。可以在微信里用 `/sync`、`/sync on`、`/sync off`，或者用面板上的开关控制。
- **附件限制。** 每条消息最多 10 个入站媒体，单文件 101 MiB，单批 200 MiB，出站 100 MiB。不在 outbox 或白名单目录里的文件会被拒绝。语音消息会附上转写文字，引用消息会作为上下文一起传入。
- **面板位置。** Orca 1.4.316 的插件接口不支持从状态栏打开面板，请从右侧栏打开。更新插件后重新加载或重新启用一下，Orca 才会用新版本。
- **面板里的二维码。** Orca 的代码块自带一点间距，有些手机扫码器不太好识别面板里的二维码。遇到这种情况，用 **「在系统查看器中打开二维码」** 或复制登录链接。

## 从 orca-im-bridge 迁移

`orca-im-bridge` 是旧版的 Python 桥，Windows 上通常装成计划任务 `com.orca.bot.im-bridge.weixin`。这个插件用 Orca 原生的方式替代它。

**同一个微信登录态只能有一个桥。** 不要让两个桥同时登录同一个微信账号，否则可能丢消息。

1. 先停掉旧任务（暂时别删）：

   ```powershell
   schtasks /End /TN "com.orca.bot.im-bridge.weixin"
   ```

2. 安装这个插件并打开面板。如果面板找到了能读的旧登录，会提供 **「从旧版 orca-im-bridge 导入登录态（免扫码）」**；否则点 **「登录微信」** 重新扫码。旧登录令牌没法提前验证，过期了重新扫就行。
3. 选一个已有的 Bot 和聊天，然后在微信里试试 `/help`、`/status`、普通消息，以及发一个文件。
4. 用几天确认没问题后，删掉旧任务：

   ```powershell
   schtasks /Delete /TN "com.orca.bot.im-bridge.weixin" /F
   ```

**回滚：** 在面板里退出登录，或者禁用/卸载这个插件，然后重新启用并启动旧任务。如果你扫过新的二维码，旧登录可能已经失效，需要按旧桥的方式重新登录。

## 隐私

- 插件只申请自己的设置和自己的密钥，访问不了你的工作区、终端或其他插件的数据。
- 系统密钥环可用时，微信令牌存在 Orca 的加密密钥存储里；不可用就退回本机私有文件。面板、状态栏和日志只显示脱敏后的 ID，没有遥测上报。
- 登录二维码在登录期间只放在内存里，不写进 `state.json`。如果你在系统查看器里打开过二维码，`login-qr.png` 会在二维码失效或退出登录时删除。
- 插件只使用公开的 Orca 接口：公开的 `orca` CLI 和公开的插件 Host API，不会导入 Orca 内部模块，也不会读取 `app.asar`。

## 开发

Orca 直接加载 `.ts` / `.tsx` 源码，没有构建步骤。`.orca/` 下的类型定义由 `orca plugin types .` 生成，不提交到仓库。

```sh
npm run validate        # orca plugin validate .
npm run typecheck       # tsc -p .
npm test                # orca plugin test .（14 个测试文件、189 个测试）
orca plugin check .     # 渲染全部面板场景
orca plugin inspect . --json
```

测试不会碰真实微信、真实 Orca 运行时或 `orca-im-bridge` 目录。架构、安全校验和实现说明见 [docs/design-v2.md](design-v2.md)。

## 致谢与许可

- 微信连接代码是原创 TypeScript，行为参考 **`orca-im-bridge`**（作者 less55093-collab，<https://github.com/less55093-collab/orca-im-bridge>，MIT License）和公开的协议资料。不包含也不运行任何 Python 代码。
- `src/qr.ts` 的二维码编码器按 **ISO/IEC 18004** 实现；Reed-Solomon 分块表和 mask 罚分规则与 MIT 许可的 **`qrcode-generator`**（Kazuhiko Arase）和 **`node-qrcode`**（Soldair）一致。仓库没有内嵌第三方代码；PNG 兜底只用 Node 的 `node:zlib` 和原创的 CRC32 实现。
- **内置 Bot 头像（MIT License）：** `assets/mascots/*.webp` 来自 [stablyai/orca](https://github.com/stablyai/orca)（`src/shared/bot-mascots/`），© 2026 Lovecast Inc.，完整许可见 [`assets/mascots/LICENSE`](../assets/mascots/LICENSE)。
- Orca 是独立产品；微信 / Weixin 是腾讯的商标。这个插件是第三方非官方连接器。
- [MIT License](../LICENSE) © 2026 zrishen
