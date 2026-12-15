# 架构与二次开发手册

## 整体分层

OmniVPN 采用 Monorepo 架构，核心逻辑与前端界面完全跨平台复用，平台特定代码控制在最小薄壳内：

```text
packages/core/          纯 TypeScript 核心引擎（无 Node 原生依赖，浏览器 / Electron / WebView 通用）
├── src/types/          统一节点中间表示 (UnifiedNode IR)、设置与 Bridge 类型
├── src/parsers/        20+ 协议 URI 与 Clash / sing-box / Xray / Surge / WG / OpenVPN 解析器
├── src/substore/       多订阅聚合清洗、指纹去重、地区与倍率提取、反导出
├── src/compilers/      多内核编译器 (sing-box / mihomo / xray / wireguard / openvpn) 与侧车插件编排
├── src/smart/          8 平台真实解锁引擎 (unlock.ts)、智能打分、故障切换、链式防环、AI 规则解析
├── src/override/       JS 覆写脚本安全沙盒执行器
├── src/hosting/        多协议自托管服务端配置编译与多用户 URI 生成
├── src/sync/           PBKDF2 + AES-256-GCM 跨端加密同步与 omnivpn-sync:// 配对码
└── src/updater/        GitHub Releases 版本比对与多平台安装包匹配

packages/ui/            共享 React + Vite + Tailwind 前端（一套响应式 UI 同步到全部 6 端）
apps/desktop/           Electron 桌面端（Windows / macOS / Linux）
apps/android/           Kotlin + VpnService + libsingbox.so + hev-socks5-tunnel
apps/linux-daemon/      Linux / NAS / Docker / OpenWrt HTTP 服务与 Web 托管
apps/ios/               SwiftUI + NEPacketTunnelProvider (XcodeGen)
apps/harmonyos/         ArkTS + VpnExtensionAbility
sync-server/            轻量级自建密文同步服务端
```

## 关键机制说明

### 1. 统一节点 IR 与多内核编排
所有外部格式（Clash YAML、sing-box JSON、URI、`.conf`、`.ovpn`）都会先归一化为 `UnifiedNode`。连接时由 `compileRuntimeBundle()` 根据节点协议自动选择最合适的主内核：
- 默认主核为 `sing-box`；
- 遇到 `amneziawg` / `openvpn` 等专属隧道协议时自动切换对应内核；
- 遇到主内核未内置的协议（如 `naive`、`juicity`、`mieru`）自动生成本地 SOCKS5 侧车配置并由主内核桥接。

### 2. 无感临时测速内核与 8 平台真实解锁
为了解决“未连接 VPN 时无法测代理真实延迟/解锁”和“已连接 VPN 时新加节点尚未加载进主核”的问题：
- 桌面端（`CoreProcessManager.ensureProbeCore`，端口 `17899/19099`）与 Android 端（`AndroidCoreEngine.startProbeCore`，端口 `17890/19090`）均实现了端口隔离的代理测速临时内核；
- 临时内核不接管系统代理、不创建 TUN、不弹出 Android VPN 授权框，空闲 20 秒自动退出；
- 8 平台解锁探测引擎在 `packages/core/src/smart/unlock.ts` 中实现，三端共用同一套响应头与正文判别逻辑（含 Netflix 双片源区分全解锁与仅自制剧、YouTube `countryCode` 送中识别、ChatGPT/Claude/Grok 地区与风控判别）。

### 3. 六端统一 `PlatformBridge` 契约
前端所有操作均通过 `packages/core/src/bridge/types.ts` 定义的 `PlatformBridge` 与宿主通信：
- Electron：通过 `preload.cjs` + `ipcMain`；
- Android：通过 `OmniJsBridge`（耗时网络与测速全部异步 `omni-native-resp` 回调，不阻塞 WebView JS 线程）；
- Linux Daemon：通过 REST API；
- iOS / HarmonyOS：通过 `WKScriptMessageHandler` / `ArkWeb` 桥接。

## 如何扩展新功能

### 添加一种新代理协议
1. 在 `packages/core/src/types/index.ts` 的 `ProtocolType` 和 `UnifiedNode` 中补充字段；
2. 在 `packages/core/src/parsers/uri.ts`（以及 `clash.ts` / `singbox.ts`）补齐解析与编码逻辑；
3. 在 `packages/core/src/compilers/singbox.ts`（或 `mihomo.ts` / `plugins.ts`）补充出站编译逻辑；
4. 在 `packages/core/tests/core.test.ts` 添加单元测试，执行 `npm run build:core && npm run test` 验证。

### 适配新平台宿主
1. 实现 `PlatformBridge` 接口；
2. 在 `scripts/sync-all-platforms.mjs` 中登记前端静态产物的同步目标路径；
3. 运行 `npm run build:ui && npm run sync:platforms`。
