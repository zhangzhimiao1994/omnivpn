<div align="center">

![OmniVPN](./docs/assets/banner.svg)

**简体中文** · [English](./README.en.md)

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](./LICENSE)
[![CI](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Downloads](https://img.shields.io/github/downloads/zhangzhimiao1994/omnivpn/total)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green.svg)](https://nodejs.org/)
[![Discussions](https://img.shields.io/github/discussions/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/discussions)

<br />

**[🚀 极速下载官网（含国内加速镜像）](https://zhangzhimiao1994.github.io/omnivpn/)** · **[📦 GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases/latest)** · **[✈️ Telegram 官方](https://t.me/omnivpn_official)** · **[📱 iOS TestFlight 指南](./docs/IOS_GUIDE.md)** · **[⚡ 3 分钟快速上手](./docs/QUICKSTART.md)**

<br />

![OmniVPN 8-Platform Unlock & Six-Platform Showcase](./docs/assets/unlock-showcase.svg)

</div>

---

OmniVPN（全维智联）将平时分散在 40+ 工具里的核心能力整合到同一套代码库里：**多内核代理客户端、Sub-Store 订阅清洗、添加即免连接实测（含 8 平台 AI/流媒体真实解锁与一键生成脱敏测评海报）、防应用错乱智能分流、微信 0ms 自动绕过、链式代理、AI 智能管家、自托管多协议服务端与六端端到端加密同步**，彻底告别在电脑、手机、NAS 和软路由之间反复切换互不兼容软件的痛苦。

## 三大核心差异化亮点

1. **导入即测 8 平台 AI/流媒体真实解锁 + 防错乱分流 + 分享海报**
   - 添加或导入订阅后无需先连接 VPN，后台通过端口隔离的临时测速核自动实测真实延迟与 **Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix / TikTok** 8 平台解锁状态（区分全解锁 / Netflix 仅自制剧 / YouTube 送中 / 地区码）。
   - 默认启用 **「防应用错乱同源单出口」** 策略：日常流量统一走当前主节点不漂移 IP；当主节点（如香港）访问 Claude / ChatGPT 受限时，自动固定兜底至已解锁节点。
   - 节点页支持 **「AI 可用 / 流媒体解锁」** 一键筛选，并支持 **一键生成脱敏 8 平台解锁测评高清海报（PNG / 文字）**（自动剔除 IP/域名/密钥）直接分享到交流群或社区。
2. **真·六端统一体验 + 零成本端到端加密同步**
   - 覆盖 **Windows / macOS（Apple Developer ID 官方签名）/ Linux / Android（28MB 精简包）/ iOS（内置 Libbox 1.14.9 + TestFlight 自动分发）/ HarmonyOS NEXT + Docker / OpenWrt**。
   - 支持 **GitHub Gist（免费零成本）**、**WebDAV（坚果云 / 群晖 / Nextcloud）** 或自建 Sync Server，本机 PBKDF2 + AES-256-GCM 加密后上传，手机扫个码全配置秒同步。
3. **20+ 协议全覆盖 + 微信 0ms 绕过 + AI 智能管家 + 一键自托管**
   - 统一调度 `sing-box` / `Mihomo` / `Xray` / `AmneziaWG` / `OpenVPN`，开箱内置 `sing-box` 真核与离线官方精确 `.srs` 规则集。
   - Android 默认内核级绕过微信、QQ、支付宝、淘宝、抖音等 35 款国内高频 App，支持国产 ROM 完整读取应用列表自定义勾选、Wi-Fi/5G 切网不断流、开机自启、通知栏网速卡与控制中心磁贴一键直连。
   - 内置 9 大模型预设 AI 管家（DeepSeek / OpenAI / Gemini / Claude / 硅基流动 / 通义千问 / Ollama 等）与一键 SSH 自托管多协议服务端。

## 文档导航

| 文档 | 内容说明 |
| :--- | :--- |
| [3 分钟快速上手](./docs/QUICKSTART.md) | 下载安装、万能导入、自动测速与 8 平台解锁解读、Android 常驻通知栏与保活 |
| [多端加密同步指南](./docs/MULTI_DEVICE_SYNC.md) | GitHub Gist（免费零成本）/ WebDAV（坚果云 / 群晖）/ 自建 Sync Server + 扫码配对 |
| [自托管服务端与 Docker / OpenWrt](./docs/SELF_HOSTING.md) | 本机/VPS 一键部署多协议服务端、私有订阅分发、Docker Compose 与透明代理 |
| [iOS 安装、签名与 TestFlight 指南](./docs/IOS_GUIDE.md) | 内置 `Libbox 1.14.9` 真内核、50MB 内存保护、原生扫码、On-Demand 保活与 TestFlight 分发 |
| [HarmonyOS NEXT 纯血鸿蒙指南](./docs/HARMONYOS_GUIDE.md) | Stage Model 原生工程配置、Windows 一键拉核编译与 `hdc install` 真机装机 |
| [架构与二次开发手册](./docs/ARCHITECTURE.md) | 统一节点 IR、多内核编排、临时测速内核、六端 `PlatformBridge` 与扩展协议教程 |
| [常见问题排查 (FAQ)](./docs/FAQ.md) | 连上无法访问外网、Android 15 通知栏/保活、解锁结果含义与分应用绕过 |

## 为什么做 OmniVPN（与常见工具对比）

| 能力 | OmniVPN | 传统桌面客户端 (Clash / v2rayN) | 订阅转换工具 (Sub-Store) | 面板工具 (3x-ui) |
| :--- | :---: | :---: | :---: | :---: |
| 20+ 代理与 VPN 协议（含 Reality / Hy2 / TUIC / AnyTLS / AWG / OpenVPN） | ✓ | 部分 | 仅转换 | 仅服务端 |
| 多内核自动调度（`sing-box` / `mihomo` / `xray` / `amneziawg` / `openvpn`） | ✓ | 单核为主 | — | — |
| 开箱内置 `sing-box`（Win / macOS / Linux / Android 免 Root / iOS Libbox） | ✓ | 部分 | — | — |
| 导入即**免连接自动实测**真实延迟 + 8 平台解锁（Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix / TikTok）+ 海报分享 | ✓ | 手动测速为主 | — | — |
| 防应用错乱同源分流 + 微信/国内 35 款 App 0ms 绕过 | ✓ | 需手动写规则 | — | — |
| 内置 Sub-Store 清洗、去重、JS 覆写与反导出 | ✓ | 部分 | ✓ | — |
| 一键自托管多协议服务端 + 多用户私有订阅分发 | ✓ | — | — | ✓ |
| 端到端加密多端同步（GitHub Gist / WebDAV / 自建服 + 扫码配对） | ✓ | 少数支持 | — | — |
| 桌面 + Android + iOS + Linux/Docker/OpenWrt + 鸿蒙同套界面 | ✓ | 分散维护 | Web | Web |

## 架构概览

```mermaid
flowchart TB
  UI["共享前端 packages/ui (React + Vite + Tailwind)"]
  Core["核心引擎 packages/core (纯 TypeScript · 无平台依赖)"]
  UI --> Core

  subgraph CoreModules["核心能力"]
    P["20+ 协议解析 & Sub-Store 清洗"]
    C["多内核编译编排 (sing-box / Mihomo / Xray / AWG / OpenVPN)"]
    U["8 平台真实解锁探测 & 测评海报生成"]
    S["AES-256-GCM 跨端加密同步"]
    H["自托管多协议服务端生成"]
  end
  Core --- CoreModules

  subgraph Platforms["六端宿主与部署形态"]
    D["Desktop (Win / macOS / Linux · Electron)"]
    A["Android (Kotlin + VpnService + hev-socks5-tunnel)"]
    L["Linux Daemon (Docker / NAS / OpenWrt)"]
    M["iOS (SwiftUI + NEPacketTunnel) / HarmonyOS NEXT"]
  end
  Core --> D & A & L & M
```

## 快速开始

### 方式一：直接下载安装包（推荐）

前往 **[极速下载官网（自动识别系统 + 国内镜像加速）](https://zhangzhimiao1994.github.io/omnivpn/)** 或 **[GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases/latest)** 下载对应平台安装包：

- **Windows**：`OmniVPN-Setup-*-win-x64.exe`（安装版） / `OmniVPN-Portable-*-win-x64.exe`（便携版），内置 `sing-box` 与 TUN 一键提权引导
- **macOS**：`OmniVPN-*-mac-arm64.dmg`（Apple Silicon） / `OmniVPN-*-mac-x64.dmg`（Intel）；已集成 Apple 官方 Developer ID 签名与在线公证流水线（如遇极少数离线环境拦截，可运行 DMG 内附 `Fix-macOS-Damaged.command`）
- **Linux**：`OmniVPN-*-linux-x86_64.AppImage` / `OmniVPN-*-linux-amd64.deb`
- **Android**：`OmniVPN-*-android-arm64.apk`（主流 64 位手机推荐，约 28MB） / `OmniVPN-*-android.apk`（全架构通用版）；固定正式发布签名支持应用内原地覆盖升级
- **iOS**：CI 自动签名并直传 **TestFlight**，同时在 Release 提供 `OmniVPN-*-ios.ipa`（内置 `sing-box 1.14.9` Libbox、50MB 防崩、原生摄像头扫码与锁屏 On-Demand 保活，详见 [iOS 指南](./docs/IOS_GUIDE.md)）
- **HarmonyOS NEXT**：完整 Stage Model 工程与 Windows 一键拉核装机脚本，详见 [鸿蒙指南](./docs/HARMONYOS_GUIDE.md)
- **服务端 / 软路由**：`omnivpn-linux-daemon-*.tar.gz`、`omnivpn-sync-server-*.tar.gz`

### 方式二：Docker Compose 一键部署 Linux 面板 + 加密同步服

```bash
git clone https://github.com/zhangzhimiao1994/omnivpn.git
cd omnivpn
docker compose up -d
```

启动后访问 `http://<服务器IP>:19090` 即可打开 Web 管理面板，加密同步服务默认运行在 `:8787`。更多细节见 [自托管部署指南](./docs/SELF_HOSTING.md)。

### 方式三：本地源码开发与构建

需要 Node.js >= 20（构建 Android APK 另需 JDK 21 与 Android SDK）：

```bash
npm install
npm run build:core && npm run test
npm run build:ui && npm run sync:platforms
npm run build:desktop && npm run build:linux && npm run build:sync
npm run test:all
```

启动桌面端开发预览：`npm run dev:desktop`。

## 协议与格式清单

| 类别 | 支持项 |
| :--- | :--- |
| 代理协议 | VLESS (XTLS-Vision / Reality)、VMess、Trojan、Shadowsocks (AEAD / 2022)、ShadowsocksR、Hysteria / Hysteria2、TUIC v4/v5、AnyTLS、ShadowTLS、SSH、SOCKS5、HTTP/HTTPS |
| 插件协议 | NaiveProxy、Juicity、Mieru（侧车进程或 Mihomo 原生支持） |
| VPN 隧道 | WireGuard、AmneziaWG (`Jc`/`Jmin`/`Jmax`/`S1`/`S2`/`H1-H4`)、OpenVPN (`.ovpn`)、Tailscale |
| 导入格式 | Clash / Mihomo YAML、sing-box JSON、Xray JSON、Surge / 圈X / 小火箭 INI、WireGuard / AmneziaWG `.conf`、OpenVPN `.ovpn`、Base64 / 纯文本 URI、主流客户端深链 |

## 路线图

- [x] macOS Apple Developer ID 官方签名与并行在线公证流水线
- [x] iOS 内置 `Libbox 1.14.9`、原生扫码、On-Demand 保活与 CI 自动上传 TestFlight
- [x] HarmonyOS NEXT（纯血鸿蒙）Stage Model 工程与一键装机工具链
- [x] 8 平台解锁测评脱敏分享海报（PNG / 文字报告）与极速下载官网
- [ ] GeoIP / GeoSite 规则库定时在线热更新
- [ ] 界面多语言（简体中文 / English）实时切换
- [ ] 社区协议插件与订阅转换规则市场

## 参与贡献、社区与赞助

- 极速下载官网：[https://zhangzhimiao1994.github.io/omnivpn/](https://zhangzhimiao1994.github.io/omnivpn/)
- Telegram 官方频道 / 交流：[https://t.me/omnivpn_official](https://t.me/omnivpn_official)
- 提问、交流与发版订阅：[GitHub Discussions](https://github.com/zhangzhimiao1994/omnivpn/discussions)
- Bug 反馈与功能建议：[GitHub Issues](https://github.com/zhangzhimiao1994/omnivpn/issues)
- 开发指南：[CONTRIBUTING.md](./CONTRIBUTING.md) · 行为准则：[CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- 安全漏洞私密反馈：[SECURITY.md](./SECURITY.md) · 更新日志：[CHANGELOG.md](./CHANGELOG.md)

如果 OmniVPN 帮你省去了反复切客户端和排查 AI 解锁的麻烦，欢迎点一个免费的 **Star ⭐** 支持项目持续迭代！

## 开源架构与许可（Open-Core + AGPL-3.0 双许可）

本项目采用 **Open-Core** 架构发布：

- **公开仓库（社区核心，AGPL-3.0）**：完整 UI、20+ 协议解析器、Sub-Store 清洗、端到端加密同步、本地凭据加密与防盗链安全模块、六端原生壳与基础单核 `sing-box` 编译能力，可直接克隆构建并参与 PR 贡献。
- **官方 Release 完整版（内置封装 Pro 核心）**：GitHub Releases 发布的官方安装包额外封装了多内核编排编译器、8 平台真实解锁引擎、智能调度与自托管服务端生成器，个人用户可直接免费下载使用。
- **商业白标授权**：基于 [AGPL-3.0](./LICENSE) 开源；如需闭源商用、企业专版或品牌白标定制，请参阅 [LICENSE-COMMERCIAL.md](./LICENSE-COMMERCIAL.md)。本项目仅用于网络调试、私有组网与技术学习，请遵守当地法律法规。
