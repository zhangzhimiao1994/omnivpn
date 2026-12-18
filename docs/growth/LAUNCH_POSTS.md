# OmniVPN 全渠道首发引流文案包（可直接复制发布）

> **使用说明**：发布前请将文中的 `[你的TestFlight公开链接]` 和 https://t.me/omnivpn_official 替换为真实地址；如暂未开通，可直接删去对应行或保留 GitHub Discussions 链接。**建议配图**：1 张「8 平台 AI 解锁红绿点实测海报（直接用软件内置的分享海报功能生成！）」+ 1 张「Android 通知栏实时网速卡/电脑总览界面截图」。

---

## 渠道一：Linux.do 首发帖（P0 首推 · 主打 AI 8 平台真解锁 + iOS TestFlight）

### 标题候选（三选一）
1. `【开源自荐】我做了一款六端全协议代理客户端 OmniVPN：导入节点免连接自动测 Claude/ChatGPT/Gemini 8 平台真解锁 + iOS TestFlight 开放公测`
2. `受够了连着香港节点上 Claude 报错，我撸了一款开源六端客户端：导入即测 8 平台解锁 + 防错乱自动兜底 + 免费加密同步`
3. `【开源免费】OmniVPN v1.0.16：内置 8 平台 AI 真解锁探测 + 微信 0ms 自动绕过 + 六端扫码加密同步（Win/Mac/Linux/Android/iOS/鸿蒙）`

### 正文（直接复制）

各位 L 站大佬好，平时经常在 Claude、ChatGPT、Gemini 和各端设备之间来回切换，一直被几个老痛点折磨得不行：

1. **传统客户端只测延迟，不测真解锁**：导入几十个节点，看着 30ms 很香，结果点开 Claude/ChatGPT 直接报错、YouTube 送中、Netflix 仅自制剧，只能挨个手动试。
2. **开分流容易触发风控/微信卡顿**：很多规则要么随机切节点漂移 IP 导致 AI 弹验证，要么把微信/国内 App 拖慢。
3. **多设备极其割裂**：电脑 Clash Verge、安卓 v2rayNG/FlClash、iOS 买小火箭、NAS 用 Docker，换个订阅每台设备折腾一遍。

于是自己花时间写了一款开源跨平台客户端 **OmniVPN（全维智联）**，目前已经迭代到 `v1.0.16`，把平时分散的工具整合成了一套六端共享代码库，来 L 站汇报并求大佬们轻喷和提建议：

### 核心解决的几个痛点
- **导入节点即「免连接自动实测」8 平台真实解锁**：
  不需要先连 VPN，后台用端口隔离的临时测速核自动跑出真实延迟与 **Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix / TikTok** 解锁状态（区分全解锁 / Netflix 仅自制剧 / YouTube 送中 / 地区码），节点页支持一键筛「AI 可用」「流媒体解锁」，还能**一键生成脱敏解锁测评海报**（自动隐去 IP/域名/密钥）发群里晒图。
- **防应用错乱同源单出口分流 + 微信 0ms 绕过**：
  默认海外流量统一走当前主节点不乱漂 IP；只有当主节点（比如香港）明确无法访问 Claude/ChatGPT 时，才自动固定兜底到单一已解锁节点。Android 默认内核级绕过微信/支付宝/淘宝等 35 款国内常用 App，支持国产 ROM 完整读取已装应用自定义勾选。
- **真·六端覆盖 + 零成本端到端加密同步**：
  Windows / macOS（Apple Developer ID 官方签名）/ Linux / Android（28MB 精简包 + 通知栏网速卡 + 悬浮球 + 快捷磁贴 + 切网不断流）/ **iOS（内置 Libbox 1.14.9 + 50MB 防崩 + 原生扫码 + On-Demand 保活）** / HarmonyOS NEXT + Docker/OpenWrt。
  配置通过 **GitHub Gist（免费）** 或 **WebDAV（坚果云/群晖）** 本地 AES-256-GCM 加密同步，手机一扫配对码全端搞定。
- **20+ 全协议 + 内置 Sub-Store + AI 管家**：
  支持 VLESS Reality / Hysteria2 / TUIC / AnyTLS / ShadowTLS / WireGuard / AmneziaWG / OpenVPN / NaiveProxy 等；支持填自己的 DeepSeek / Gemini / OpenAI / Ollama Key，用大白话让 AI 帮你写分流规则和排障。

### 下载与开源地址
- 极速下载官网（含国内加速镜像）：https://zhangzhimiao1994.github.io/omnivpn/
- GitHub 开源仓库：https://github.com/zhangzhimiao1994/omnivpn
- iOS TestFlight 免费公测：`[你的TestFlight公开链接]`（暂用指南：https://github.com/zhangzhimiao1994/omnivpn/blob/main/docs/IOS_GUIDE.md）
- 反馈交流：https://t.me/omnivpn_official / GitHub Discussions

> **声明**：纯开源网络客户端（AGPL-3.0 + 官方 Release 免费版），**不内置也不售卖任何节点/机场**。

欢迎各位大佬试用拍砖！评论区反馈的 Bug 我这周高强度在线跟进，尽量 24 小时内发版修复。觉得顺手的话也求个免费的 GitHub Star ⭐ 支持一下！

---

## 渠道二：NodeSeek 首发帖（P0 · 主打 VPS 玩家 + 20+ 全协议 + 一键 SSH 自托管 + 真解锁）

### 标题候选
1. `【开源分享】整合 42 款客户端痛点：OmniVPN 六端全协议客户端（Reality/Hy2/TUIC/AWG/OpenVPN + 免连测 8 平台解锁 + 一键 SSH 自建服务端）`
2. `【自荐】写了个支持 20+ 协议的六端开源客户端：内置 Sub-Store + 自动测 Claude/Netflix 真解锁 + SSH 一键建服`

### 正文（直接复制）

MJJ 们好，平时手上鸡多，各种协议混着跑（VLESS Reality、Hysteria2、TUIC v5、AmneziaWG、OpenVPN、NaiveProxy），电脑、手机、软路由换来换去实在太累了，干脆自己整合做了一套开源跨端工具 **OmniVPN（全维智联）**，现在已经发到 `v1.0.16`，来 NS 交个作业：

### 针对 VPS / 多协议玩家的硬核能力
1. **20+ 协议全格式万能导入**：
   底层多核编排 `sing-box` / `Mihomo` / `Xray` / `AmneziaWG` / `OpenVPN`，直接粘贴 Clash YAML（含 `proxy-providers`）、sing-box JSON、Xray JSON、Surge/圈X INI、`.conf`、`.ovpn` 或 Base64 URI 都能自动识别；内置 Sub-Store 清洗（指纹去重、国旗倍率提取、反导出 Clash/Surge）。
2. **免连接自动实测 8 平台真解锁 + 脱敏测评海报**：
   加完鸡不用手动切节点，独立端口测速核后台自动跑真实延迟 + **Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix（区分完整/仅自制剧） / TikTok** 解锁与地区码，支持一键导出**脱敏测评海报 PNG / 文字报告**（自动隐去 IP/域名/密钥），发群晒鸡测解锁非常方便。
3. **内置一键 SSH 自托管多协议服务端**：
   支持在本机或填 VPS SSH 信息一键生成/部署多协议共存服务端，直接签发多用户订阅链接和二维码，省得再单独装一套面板。
4. **可视化链式代理（前置中转 + 落地家宽）**：
   界面拖拽组合「中转前置 + 落地鸡」，自动防环编译。
5. **六端统一 + 零成本端到端加密同步**：
   Win / Mac（官方签名） / Linux / Android（28MB 精简 APK） / iOS（内置 `Libbox 1.14.9` + 50MB OOM 防护 + TestFlight） / 鸿蒙 / Docker 软路由。用 GitHub Gist 或 WebDAV 本地 AES-256-GCM 加密同步，扫码即用。

- 官网下载（带国内加速线路）：https://zhangzhimiao1994.github.io/omnivpn/
- GitHub：https://github.com/zhangzhimiao1994/omnivpn
- Docker 一键部署面板 + 同步服：`git clone https://github.com/zhangzhimiao1994/omnivpn.git && cd omnivpn && docker compose up -d`

纯客户端工具，不卖鸡不带节点，欢迎各位大佬实测提 Issue！

---

## 渠道三：V2EX（`/go/share` 分享创造）首发帖（偏独立开发者工程复盘，低营销味）

### 标题
`做了个六端共享大脑的开源网络代理客户端 OmniVPN：一套 React+TS 核心封装 Win/Mac/Linux/Android/iOS/鸿蒙`

### 正文（直接复制）

之前一直苦恼于不同设备上的代理客户端体验完全割裂（桌面、Android、iOS、NAS 各管各的，规则不同步、切节点不测真解锁、开了代理国内 App 卡顿），于是用业余时间从零重构了一套开源跨端项目 **OmniVPN**，目前刚发完 `v1.0.16`，分享一下架构思路和几个踩过的硬坑：

### 1. 架构取舍：薄原生壳 + 共享纯 TS 核心
- `packages/core`：纯 TypeScript、零平台依赖，统一处理 20+ 协议解析、中间节点 IR、多内核配置编译（`sing-box` / `Mihomo` / `Xray` / `AWG` / `OpenVPN`）、Sub-Store 清洗、8 平台解锁探测和 PBKDF2 + AES-256-GCM 端到端加密同步。
- `packages/ui`：一套 React + Vite + Tailwind 界面同步打包给 Desktop (Electron)、Linux Daemon (Web)、Android (Kotlin + WebView)、iOS (SwiftUI + WKWebView) 和 HarmonyOS NEXT (ArkTS)。

### 2. 实际解决的几个恶心工程问题
- **iOS NetworkExtension 50MB 内存硬上限**：内置 `sing-box 1.14.9` `Libbox.xcframework`，启用 `with_low_memory` + `oomKillerEnabled` + 离线精确 `.srs` 规则集并自动剔除超大广告库，同时补齐了 `NEOnDemandRuleConnect` 锁屏/切网保活与原生 `AVCaptureSession` 扫码。
- **Android 切网断流 & 国产 ROM 隐私权限**：接入 `NetworkCallback` 绑定底层网络防 Wi-Fi/5G 切换断流；针对 OriginOS/MIUI 等拦截读取应用列表的问题，做了三路合并异步读取与权限引导，内核级默认绕过微信/支付宝等 35 款国内 App。
- **免连接 8 平台真实解锁 + 脱敏测评海报**：后台起端口隔离临时内核实测 Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix / TikTok，并支持生成自动剔除 IP/域名的 Canvas 高清分享海报。
- **防死系统代理与 Windows TUN 提权**：内核启动改为轮询 Clash API `/version` 真就绪确认，异常退出自动清理注册表系统代理；非管理员开 TUN 自动弹 UAC 重启引导。

### 传送门
- 下载着陆页（自动识别系统 + 镜像分流）：https://zhangzhimiao1994.github.io/omnivpn/
- GitHub 仓库（AGPL-3.0）：https://github.com/zhangzhimiao1994/omnivpn
- iOS 说明 / TestFlight：https://github.com/zhangzhimiao1994/omnivpn/blob/main/docs/IOS_GUIDE.md

项目还在持续迭代，欢迎 V 友体验和提架构/体验上的建议！

---

## 渠道四：X (Twitter) & Reddit 国际社区文案

### X (Twitter) 中文推文串（配 15 秒解锁动图 / 海报截图）

**Tweet 1：**
受够了在电脑、手机、软路由之间来回切换四五款互不兼容的代理客户端，我开源了一款六端全协议智能客户端 **OmniVPN** 🚀

最爽的 3 个功能：
1️⃣ 导入节点免连接自动测 **Claude / ChatGPT / Gemini / Grok / YouTube / Netflix / TikTok / X** 8 平台真解锁，还能一键出脱敏测评海报
2️⃣ 防应用错乱分流 + 微信 0ms 自动绕过
3️⃣ GitHub Gist / WebDAV 免费端到端加密同步，扫码全端搞定

开源地址 👇
https://github.com/zhangzhimiao1994/omnivpn

**Tweet 2（回复楼）：**
全平台安装包已就绪（v1.0.16）：
🪟 Windows（内置 sing-box + TUN 一键提权）
🍎 macOS（Apple Developer ID 官方签名）
🤖 Android（28MB 精简包 + 通知栏实时网速 + 快捷磁贴）
📱 iOS（内置 Libbox 1.14.9 + 50MB 防崩 + TestFlight）
🐧 Linux / Docker / OpenWrt / HarmonyOS NEXT

极速下载页：https://zhangzhimiao1994.github.io/omnivpn/
#OpenSource #BuildInPublic #singbox #AI

---

### X (Twitter) 英文推文
Tired of juggling 5 different proxy/VPN clients across desktop, mobile & NAS?

I built **OmniVPN** — an open-source, 6-platform multi-core client (`sing-box` / `Mihomo` / `Xray` / `WireGuard` / `AmneziaWG` / `OpenVPN`):
- Zero-click 8-platform AI & streaming real unlock probe (Claude, ChatGPT, Gemini, Grok, YouTube, Netflix, TikTok, X) + privacy-masked report posters
- Built-in Sub-Store pipeline & SSH multi-protocol self-hosting
- Free AES-256-GCM E2EE sync via GitHub Gist / WebDAV + QR pairing

GitHub: https://github.com/zhangzhimiao1994/omnivpn
Download: https://zhangzhimiao1994.github.io/omnivpn/
#opensource #selfhosted #singbox #wireguard

---

### Reddit 英文帖（适合 `r/selfhosted` / `r/singbox`）
**Title:** `OmniVPN (Open-Source): Unified 6-Platform Multi-Core Proxy & Self-Hosted VPN Manager (sing-box / WireGuard / AmneziaWG / OpenVPN + E2EE Gist/WebDAV Sync)`

**Body:**
Hi everyone, I built an open-source cross-platform tool called **OmniVPN** (AGPL-3.0) to unify multi-protocol proxy/VPN management across Windows, macOS, Linux/Docker, Android, iOS, and HarmonyOS NEXT using a single shared TypeScript core and React UI.

Key features:
- **Multi-core orchestration**: `sing-box`, `Mihomo`, `Xray`, `WireGuard`, `AmneziaWG`, `OpenVPN`, and `Tailscale` integration.
- **Self-hosted server management**: One-click Docker Compose (`linux-daemon` + `sync-server`) or SSH multi-protocol VPS deployment with per-user subscription/QR issuance.
- **Zero-click latency & 8-platform unlock probing**: Uses an isolated ephemeral core to verify real latency and AI/streaming availability without disconnecting your active tunnel, plus exportable privacy-masked PNG reports.
- **Zero-knowledge E2EE multi-device sync**: Local PBKDF2 + AES-256-GCM encryption synced via your own private GitHub Gist, WebDAV (Nextcloud/Synology), or self-hosted sync server.

Repo: https://github.com/zhangzhimiao1994/omnivpn
Download / Docs: https://zhangzhimiao1994.github.io/omnivpn/

Feedback and PRs are very welcome!

---

## 渠道五：国内平台安全合规技术文框架（掘金 / 少数派 / B站专栏）

> **合规铁律**：在国内平台**绝对不要出现**“翻墙 / 梯子 / 科学上网 / 机场 / 解锁外网”等词！完全聚焦**开源跨端架构、私有组网（WireGuard / Tailscale）、NAS 远程访问、Electron / Kotlin / SwiftUI / 鸿蒙 ArkTS 统一 Bridge 工程实战**，既安全又能吸引大量高质量开发者去 GitHub 点 Star。

### 推荐标题
`《开源实战：我如何用一套 React + TypeScript 核心，同时封装 Windows / macOS / Linux / Android / iOS / 纯血鸿蒙六端原生网络应用》`

### 核心章节大纲（可直接扩写）
1. **背景**：多端私有组网与网络调试工具（WireGuard / Tailscale / OpenVPN / Docker NAS 面板）在各平台维护成本太高，决定探索「一套纯 TS 大脑 + 薄原生壳」架构。
2. **核心架构设计**：Monorepo 拆分（`packages/core` 无平台依赖 + `packages/ui` 六端同步分发脚本 + 5 大原生宿主 `PlatformBridge` 契约自动化测试）。
3. **四个最硬核的跨端避坑实录**：
   - iOS `NetworkExtension` 50MB 内存红线怎么压住；
   - Android 国产 ROM 读取应用列表权限适配与切网不断流；
   - macOS `Developer ID` 签名与 GitHub Actions 并行在线公证提速 50%；
   - 基于 GitHub Gist / WebDAV 的零成本端到端加密（PBKDF2 + AES-256-GCM）多端同步实现。
4. **开源地址与欢迎交流**：附上 GitHub 仓库链接，邀请大家一起探讨跨端与鸿蒙 Stage Model 适配。
