# OmniVPN

[简体中文](./README.md) · [English](./README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![CI](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green.svg)](https://nodejs.org/)

把日常会用到的代理客户端、订阅清洗转换、链式代理、8 平台真实解锁探测、自托管服务端和跨端加密同步整合在一个项目里，省得在电脑、手机和软路由之间装一堆互不兼容的客户端。

协议解析、内核配置编译、分流与加密同步都在 `packages/core`（纯 TypeScript + 标准 Web API），前端界面共享 `packages/ui`（React + Vite + Tailwind），各平台只需要一层薄壳负责系统代理、TUN 网卡与原生进程调度。

## 核心能力

- **全协议导入与逐协议编辑**：覆盖 20 种代理/VPN 协议（VLESS Vision/Reality、VMess、Trojan、Shadowsocks/SS-2022、SSR、Hysteria/Hysteria2、TUIC、AnyTLS、ShadowTLS、WireGuard、AmneziaWG、OpenVPN、SSH、NaiveProxy、Juicity、Mieru、SOCKS5、HTTP、Tailscale）。支持自动识别 Clash YAML（含 `proxy-providers` 递归拉取）、sing-box/Xray JSON、Surge/圈X INI、`.conf`、`.ovpn`、Base64 及主流客户端深链；支持剪贴板、本地文件、扫码导入、配置分组与服务器 IP 脱敏。
- **开箱内置内核与多内核调度**：Release 发布的 Windows / macOS / Linux 安装包直接内置 `sing-box`，Android APK 内置三架构 `libsingbox.so` 与 `hev-socks5-tunnel`（免 Root 全流量转发）。同时支持按节点协议自动调度 `sing-box`、`mihomo`、`xray`、`amneziawg`、`openvpn`，并支持应用内在线下载内核及侧车插件桥接。
- **添加即自动实测 + 8 平台真实解锁**：新增或导入节点后，无需手动连接 VPN 或逐个点击，后台自动起无感临时测速内核并发实测外网真延迟与 **Claude、ChatGPT、Gemini、Grok、YouTube、X、Netflix、TikTok** 8 平台解锁状态（区分全解锁 / 仅自制剧 / 仅网页 / YouTube 送中 / 地区码）；也支持外网多点真测速与经代理出口的真实下载带宽测速（Mbps）。
- **内置 Sub-Store 清洗与 JS 覆写**：支持多订阅聚合、指纹去重、过滤流量/到期信息节点、自动国旗与倍率识别、JS 覆写脚本与反导出 Clash YAML / Surge / URI。
- **分流、策略组、链式代理、MITM 与 Tailscale**：支持自定义策略组（`select`/`url-test`/`fallback`/`load-balance`）、多跳链式代理（带环路检测）、断流自动故障切换、本地 HTTPS MITM 重写去广告、分应用代理、Tailscale 异地组网与原生节点集成。
- **自托管多协议 VPN 服务器**：支持本机或远程 VPS 一键部署多协议服务端，按用户签发独立凭证、二维码与私有订阅地址。
- **实时日志排查台与通知中心**：全端实时采集干净的内核日志、活跃连接与编译后配置 JSON；内置带未读角标的通知中心，记录连接、测速、解锁、同步与更新状态。
- **Android 原生体验**：适配 Android 15 全面屏安全区、通知栏实时网速与快捷断开、可拖动悬浮网速球、后台保活引导、快捷设置磁贴、摄像头扫码与应用列表可视化分流勾选。
- **多端端到端加密同步 + 应用内更新**：基于 PBKDF2 + AES-256-GCM 本地加密，支持 **GitHub Gist**（首次留空自动创建私有 Gist）、**WebDAV**（坚果云 / Nextcloud / 群晖）和自建 `sync-server`，支持生成 `omnivpn-sync://` 配对二维码扫码一键同步；客户端支持直接从 GitHub Releases 应用内下载安装更新。

## 协议与格式支持

| 类别 | 支持项 |
| :--- | :--- |
| 代理协议 | VLESS (XTLS-Vision / Reality)、VMess、Trojan、Shadowsocks (AEAD / 2022)、ShadowsocksR、Hysteria / Hysteria2、TUIC v4/v5、AnyTLS、ShadowTLS、SSH、SOCKS5、HTTP/HTTPS |
| 插件协议 | NaiveProxy、Juicity、Mieru（侧车进程或 Mihomo 原生支持） |
| VPN 隧道 | WireGuard、AmneziaWG (`Jc`/`Jmin`/`Jmax`/`S1`/`S2`/`H1-H4`)、OpenVPN (`.ovpn`)、Tailscale |
| 导入格式 | Clash / Mihomo YAML、sing-box JSON、Xray JSON、Surge / 圈X / 小火箭 INI、WireGuard / AmneziaWG `.conf`、OpenVPN `.ovpn`、Base64 / 纯文本 URI、主流客户端深链 |

## 安装包下载

直接在 [GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases) 下载对应平台安装包（桌面端与 Android 均已内置 `sing-box` 内核，装完即用）：

- **Windows**：`OmniVPN-Setup-*-win-x64.exe`（安装版） / `OmniVPN-Portable-*-win-x64.exe`（便携版）
- **macOS**：`OmniVPN-*-mac-arm64.dmg`（Apple Silicon） / `OmniVPN-*-mac-x64.dmg`（Intel）
- **Linux**：`OmniVPN-*-linux-x86_64.AppImage` / `OmniVPN-*-linux-amd64.deb`
- **Android**：`OmniVPN-*-android.apk`（内置 `arm64-v8a` / `armeabi-v7a` / `x86_64` 原生内核）
- **服务端 / 软路由**：`omnivpn-linux-daemon-*.tar.gz`、`omnivpn-sync-server-*.tar.gz`

## 项目结构

```text
omnivpn/
├── packages/
│   ├── core/            # 协议解析、Sub-Store、8 平台解锁探测、多内核编译、自托管、AES-GCM 同步
│   └── ui/              # 共享前端（React + Vite + Tailwind，桌面与移动端自适应）
├── apps/
│   ├── desktop/         # Windows / macOS / Linux 桌面端（Electron）
│   ├── linux-daemon/    # Linux / NAS / Docker / OpenWrt 守护进程与 Web 面板
│   ├── android/         # Android 原生壳（Kotlin + VpnService + hev-socks5-tunnel）
│   ├── ios/             # iOS 原生壳（SwiftUI + NEPacketTunnelProvider + XcodeGen）
│   └── harmonyos/       # HarmonyOS NEXT 原生壳（ArkTS + VpnExtensionAbility）
├── sync-server/         # 自建端到端加密同步服务端
└── scripts/             # 六端前端同步、图标生成、冒烟测试与发版脚本
```

## 本地开发与构建

需要 Node.js >= 20（构建 Android APK 另需 JDK 21 与 Android SDK）。

```bash
git clone https://github.com/zhangzhimiao1994/omnivpn.git
cd omnivpn
npm install

# 编译核心并运行单元测试
npm run build:core
npm run test

# 编译前端并同步到 6 端目录
npm run build:ui
npm run sync:platforms

# 编译桌面端、Linux 守护进程与同步服务
npm run build:desktop
npm run build:linux
npm run build:sync

# 端到端冒烟测试
node scripts/smoke-test.mjs
```

### 启动与打包

```bash
# 桌面端开发预览
npm run dev:desktop

# 打包各平台桌面安装包
npm run pack:win --workspace=@omnivpn/desktop
npm run pack:mac --workspace=@omnivpn/desktop
npm run pack:linux --workspace=@omnivpn/desktop

# 启动 Linux / NAS / Docker 守护进程（默认 http://127.0.0.1:19090）
npm run dev:linux

# 启动自建加密同步服务（默认 http://127.0.0.1:8787）
npm run dev:sync
```

Docker 部署：

```bash
docker build -f apps/linux-daemon/deploy/Dockerfile -t omnivpn:latest .
docker run -d --name omnivpn --net=host --cap-add=NET_ADMIN -v omnivpn_data:/data omnivpn:latest
```

Systemd 服务与 OpenWrt `fw4` nftables 透明代理脚本位于 `apps/linux-daemon/deploy/`。

### iOS 与 HarmonyOS 编译说明

- **iOS (`apps/ios`)**：在 macOS 上运行 `xcodegen generate` 生成工程，配置开发者签名并放入 `Libbox.xcframework`（见 `apps/ios/scripts/fetch-libbox.sh`）。
- **HarmonyOS NEXT (`apps/harmonyos`)**：使用 DevEco Studio（API 12+）打开签名编译，在 `OmniVpnExtAbility` 中对接底层 NAPI 核心库。

## 后续路线

- [ ] iOS 与 HarmonyOS NEXT 自动化签名构建流水线
- [ ] GeoIP / GeoSite 规则库定时在线更新
- [ ] 多语言界面（简体中文 / English）切换
- [ ] 社区协议插件与订阅转换规则扩展机制

## 参与贡献与安全反馈

- 参与开发与代码约定见 [CONTRIBUTING.md](./CONTRIBUTING.md)
- 行为准则见 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- 安全漏洞私密反馈见 [SECURITY.md](./SECURITY.md)
- 版本更新记录见 [CHANGELOG.md](./CHANGELOG.md)

## 许可

基于 [MIT License](./LICENSE) 开源。项目仅用于网络调试、私有组网与技术学习，请遵守所在地区法律法规。
