# WeChat Bridge

**English** | [简体中文](docs/README.zh-CN.md)

An unofficial third-party plugin for Orca. Not affiliated with or endorsed by Orca or Tencent.

Chat with Orca Bots from WeChat on your phone. Scan a QR code once, choose a Bot chat that is already open in Orca, and messages go both ways. Everything runs inside Orca: no Python, no scheduled task, no separate bridge app.

![WeChat Bridge panel with a connected bridge and the Orca Bot chat list](docs/screenshot.png)

## Quick start

**Requirements:** Orca 1.4.316 or newer on Windows, macOS, or Linux. Mostly tested on Windows, with Orca 1.4.319.

Install from Orca's plugin browser (Settings → Plugins, search for **WeChat**) or from the CLI:

```sh
orca plugin install zrishen/orca-wechat-bridge
orca plugin open zrishen.wechat-panel --panel wechat-panel
```

If Orca asks you to approve the plugin, run the install command again with `--approve <fingerprint>`.

Then:

1. Open **WeChat Bridge (Unofficial Third-Party)** from Orca's right sidebar.
2. Click **Sign in with WeChat** and scan the QR code. If the panel QR code is hard to scan, open it in your system viewer or copy the login link.
3. Pick an existing Orca Bot and chat in the **Bound chat** list.
4. Send a message from WeChat to the account you linked. The Bot's reply comes back to WeChat, and the desktop shows the same conversation.

Coming from the older `orca-im-bridge`? Stop its scheduled task before signing in here. See [Switching from orca-im-bridge](#switching-from-orca-im-bridge).

## Features

- **Chat with any open Orca Bot chat.** The panel lists your existing Bots and their open chats, with real Orca avatars. Switch with a click, or with `/bot` and `/chat` in WeChat. The bridge never creates a Bot or a chat.
- **One conversation across desktop and phone.** WeChat and Orca desktop share the same chat and context. From WeChat, `/model` and `/effort` change the Bot's default model and reasoning effort for future chats.
- **Follow desktop work from your phone.** New completed replies from the desktop chat can be mirrored to WeChat. Old history is not replayed, and replies to messages sent from WeChat are not duplicated.
- **Photos, files, video, and voice.** Send media from WeChat to the Bot. The Bot can send files back by writing `[WX_FILE:<absolute path>]` in a reply. Files must be in the bridge's `outbox` folder (`%LOCALAPPDATA%\orca-wechat-bridge\outbox` by default) or a folder you allowlist in `attachmentDirs`.
- **Chinese and English UI.** Follows Orca's interface language by default, with a `中文` / `EN` switch in the panel.
- **Quiet and native-looking.** A right-sidebar panel that fits Orca's own Bot list, plus a compact status bar item. Notices only appear for real errors.
- **Private by default.** Sign-in tokens stay in Orca's encrypted secret store or a private local file. The panel, status bar, and logs only show masked IDs.

## WeChat commands

Any message that isn't a command goes straight to the selected chat. Send commands as a direct message from the owner who signed in; the bridge answers them itself instead of forwarding them to the Bot.

| Command | What it does |
| --- | --- |
| `/help` (or `/start`) | Show this list. |
| `/status` | Show connection, current Bot and chat, Bot default model/effort, and running state. |
| **Switch chats** | |
| `/bot` (or `/b`) | List your Orca Bots, their current chat, and how many chats are open. |
| `/bot <number\|name> [message]` | Switch to that Bot's Home chat, optionally sending a message right away (for example `/bot 2 hello`). |
| `/chat` (or `/chats`) | List every open chat under the current Bot. |
| `/chat <number\|title\|home> [message]` | Switch to an open chat, optionally sending a message right away. |
| **Model and effort** | |
| `/model` (or `/m`) | List the models available for the current Bot's Agent. |
| `/model <number\|id> [effort]` | Set the Bot's default model and optional default effort. Applies to future chats and chats using defaults, not a chat's own settings. |
| `/effort <low\|medium\|high\|xhigh\|max>` | Set the Bot's default reasoning effort. |
| **Sync and history** | |
| `/sync` | Show whether desktop-to-WeChat sync is on for the current chat. |
| `/sync on` / `/sync off` | Turn desktop-to-WeChat sync on or off. |
| `/history [N]` | Show the latest `N` text messages from the current chat (default `10`, max `30`). Read-only. |
| **Context and queue** | |
| `/compact` | Compact the current chat's context. Only works without arguments; use Orca desktop for custom instructions. |
| `/stop` | Clear the pending WeChat send queue. It does not cancel a running turn; stop that in Orca desktop. The final result still comes back when it finishes. |

`/clear`, `/new`, and `/reset` are not available: the public Orca CLI cannot clear a remote chat, and the bridge never creates chats. Clear context in Orca desktop, or switch with `/chat` and `/bot`. Only direct messages from the signed-in owner are accepted; group messages and other senders are ignored.

## Settings

Open **Settings → Plugins → WeChat Bridge Panel (Unofficial Third-Party)**:

| Setting | Default | What it does |
| --- | --- | --- |
| `language` | `auto` | Interface language: `auto` follows Orca, `zh-CN` is Simplified Chinese, `en` is English. |
| `dataDir` | empty (`%LOCALAPPDATA%\orca-wechat-bridge` on Windows; `~/.orca-wechat-bridge` elsewhere) | Where sign-in data, cached media, the `outbox` folder, and state are kept. |
| `attachmentDirs` | empty (outbox only) | Extra absolute folders whose files may be sent to WeChat with `[WX_FILE:<path>]`. Put one folder per line. Files in `dataDir\outbox` are always allowed. |

## Good to know

- **Unofficial and fragile by nature.** This relies on the undocumented WeChat ClawBot / iLink bot channel, so WeChat can change things at any time. Sign-in, messaging, or media may need updates.
- **Public API limits.** `/clear` is unavailable, `/compact` only works without arguments, and `/stop` cannot cancel a running turn. The bridge also never creates chats. Use Orca desktop to clear context or stop a running turn.
- **Sync sends final text only.** While you are signed in and have selected a chat, new completed replies from the desktop are mirrored to WeChat. Reasoning, tool calls, errors, and failed or cancelled turns are skipped. Old history is not replayed; use `/history` if you need it. Control sync with `/sync`, `/sync on`, and `/sync off`, or the switch in the panel.
- **Attachment limits.** Up to 10 incoming media items per message, 101 MiB per incoming file, 200 MiB per batch, and 100 MiB outbound. Files outside the outbox or allowlisted folders are refused. Voice messages include their transcribed text, and quoted messages are passed along as context.
- **Panel location.** On Orca 1.4.316, the plugin SDK does not support opening the panel from the status bar item. Open it from the right sidebar. After updating, reload or re-enable the plugin so Orca starts the new version.
- **QR codes in the panel.** Orca's code block adds small gaps, so some phone scanners struggle with the QR code inside the panel. Use **Open QR code in system viewer** or copy the login link if that happens.

## Switching from orca-im-bridge

`orca-im-bridge` is an older Python bridge, usually installed as the Windows scheduled task `com.orca.bot.im-bridge.weixin`. This plugin replaces it with an Orca-native bridge.

**One WeChat login, one bridge.** Do not run both bridges on the same WeChat account at the same time, or messages can be lost.

1. Stop the old task (do not delete it yet):

   ```powershell
   schtasks /End /TN "com.orca.bot.im-bridge.weixin"
   ```

2. Install this plugin and open the panel. If it finds a readable old login, it offers **Import sign-in from legacy orca-im-bridge (no scan)**. Otherwise click **Sign in with WeChat** and scan a new QR code. The old login token cannot be checked in advance; if it has expired, scan again.
3. Pick an existing Bot and chat, then try `/help`, `/status`, a normal message, and a file from WeChat.
4. After a few days without problems, remove the old task:

   ```powershell
   schtasks /Delete /TN "com.orca.bot.im-bridge.weixin" /F
   ```

**Rolling back:** sign out in the panel or disable/remove this plugin, then re-enable and start the old task. If you scanned a new QR code, the old login may have expired, so you may need to sign in to the old bridge again.

## Privacy

- The plugin only asks for its own settings and its own secrets. It cannot access your workspaces, terminals, or other plugins' data.
- WeChat tokens are stored in Orca's encrypted secret store when the OS keyring is available, with a private local file as fallback. The panel, status bar, and logs only show masked IDs, and there is no telemetry.
- The login QR code stays in memory during sign-in and is not written to `state.json`. If you open it in your system viewer, `login-qr.png` is deleted when the QR code expires or you sign out.
- The plugin uses only public Orca interfaces: the public `orca` CLI and the public plugin Host API. It does not import Orca internals or read `app.asar`.

## Development

Orca loads the `.ts` / `.tsx` sources directly, so there is no build step. Type definitions under `.orca/` are generated by `orca plugin types .` and are not committed.

```sh
npm run validate        # orca plugin validate .
npm run typecheck       # tsc -p .
npm test                # orca plugin test . (14 test files, 189 tests)
orca plugin check .     # render every panel scenario
orca plugin inspect . --json
```

Tests do not touch WeChat, a real Orca runtime, or an `orca-im-bridge` folder. For architecture, security checks, and implementation notes, see [docs/design-v2.md](docs/design-v2.md).

## Credits and license

- The WeChat connection code is original TypeScript based on the behavior of **`orca-im-bridge`** by less55093-collab (<https://github.com/less55093-collab/orca-im-bridge>, MIT License) and publicly available protocol details. No Python code is included or run.
- The QR encoder in `src/qr.ts` implements **ISO/IEC 18004**; its Reed-Solomon tables and mask penalty rules match the MIT-licensed **`qrcode-generator`** (Kazuhiko Arase) and **`node-qrcode`** (Soldair) implementations. No third-party code is vendored; the PNG fallback uses only Node's `node:zlib` and an original CRC32 implementation.
- **Bundled Bot avatars (MIT License):** `assets/mascots/*.webp` are copied from [stablyai/orca](https://github.com/stablyai/orca) (`src/shared/bot-mascots/`), © 2026 Lovecast Inc. See [`assets/mascots/LICENSE`](assets/mascots/LICENSE).
- Orca is a separate product; WeChat / Weixin is a trademark of Tencent. This plugin is an unofficial third-party connector.
- [MIT License](LICENSE) © 2026 zrishen
