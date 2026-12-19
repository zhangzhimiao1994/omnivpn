# 更新日志

版本号遵循 [Semantic Versioning](https://semver.org/)。

## [v1.0.18] - 2026-12-20

### 全平台应用图标彻底统一（Android Adaptive Icon、通知栏/磁贴矢量图、应用内顶栏与海报 Logo）
- **修复 Android 通知栏左右双图标不一致与旧图标缓存残留**：补齐 Android 8+ 标准 Adaptive Icon（`mipmap-anydpi-v26/ic_launcher.xml`、`ic_launcher_round.xml`、`ic_launcher_background.xml` 与 5 套安全区前景图）；移除 `OmniVpnService` 冗余的 `setLargeIcon`，并将状态栏通知小图标与控制中心快捷磁贴统一切换为纯白透明折纸飞机矢量图（`drawable/ic_stat_omnivpn.xml`）。
- **统一应用内 UI 与分享海报品牌 Logo**：桌面端左侧栏顶部、移动端顶栏及 8 平台 AI/流媒体解锁测评分享海报左上角全部替换为新版深紫罗兰水晶折纸图标，彻底消除旧版青绿盾牌残留。

## [v1.0.17] - 2026-12-19

### Tailscale 异地组网全平台集成一键下载安装（含实时进度条）
- **桌面端官方直连下载与安装**：未检测到 Tailscale CLI 时，在「异地组网」页直接展示「一键下载安装 Tailscale」按钮与实时下载进度条；自动拉取 `pkgs.tailscale.com/stable` 最新版本清单并按系统/架构匹配官方安装包（Windows 自动下载 `.msi` 并拉起安装向导，macOS 自动下载通用 `.pkg` 并拉起安装器，Linux 自动下载解压静态包至本地目录并注册识别）。
- **Linux Daemon 与移动端桥接**：Linux Daemon 新增 `POST /api/tailscale/install` 一键下载解压；Android 应用内自动获取官方最新通用 `.apk` 直链并调起安装器；iOS 一键跳转 App Store 安装页并提示免客户端 `sing-box` 原生端点方案。

## [v1.0.16] - 2026-12-18

### 全六端品牌视觉升级（深紫罗兰水晶折纸旗舰图标）与官网镜像优化
- **全平台旗舰应用图标升级（方案 F · Royal Violet Origami Crystal）**：升级 `scripts/gen-icon.mjs` 为纯 Node.js 无依赖 PNG 解码与抗锯齿区域平均缩放流水线，基于 1024×1024 官方母版统一生成 Windows / macOS / Linux / Android（方形与圆形五套 mipmap）/ iOS（原样 24-bit RGB 无 Alpha `AppIcon-1024.png`）/ HarmonyOS NEXT 与官网 Favicon。
- **App Store 宣传横幅同步升级**：`3840×1646` 标题横幅、`5244×2950` 双槽位通用横幅与 `1920×1280` 搜索结果横幅同步替换为全新品牌图标。
- **官网下载加速镜像修复**：切换默认下载加速线路为可用 `gh-proxy.com`。

## [v1.0.15] - 2026-12-18

### 8 平台解锁测评分享海报、官方极速下载官网与开源文档升级
- **一键生成「8 平台解锁测评分享海报」（产品内分享）**：节点管理页卡片操作栏与 8 平台解锁结果行新增「分享海报」入口，纯前端 Canvas 绘制高清暗色测评海报（含延迟、带宽、评分、8 平台解锁绿黄红状态与地区码、官网扫码二维码），自动脱敏服务器 IP/域名/凭据，支持开关「隐藏节点原名」、一键保存 PNG、复制图片、复制文字测评报告及弹窗内一键触发重测。
- **官方极速下载着陆页与自动部署流水线**：新增零外部依赖响应式官网（`website/`）及 GitHub Pages 自动部署工作流（`.github/workflows/pages.yml`），支持自动识别六端操作系统、3 条国内加速镜像线路一键切换、动态拉取 GitHub Releases 最新版本与交互式 8 平台解锁预览。
- **文档与视觉全面升级**：同步更新中英文 README、品牌 Banner 与 `unlock-showcase.svg` 首屏产品预览图，并补充全渠道开源社区推广素材包（`docs/growth/`）。

## [v1.0.14] - 2026-12-17

### 全端可用性与稳定性深度升级（Android 切网不断流/开机自启、iOS 原生扫码/On-Demand 保活、六端快捷交互与 CI 提速）
- **Android 切网不断流、防僵尸隧道与开机自启**：`OmniVpnService` 接入 `ConnectivityManager.NetworkCallback` 自动刷新 Wi-Fi/5G 底层路由，覆写 `onRevoke()` 在系统或第三方 VPN 接管时立即清理内核与通知栏；新增 `OmniBootReceiver` 与设置页「开机自动启动」联动，重启手机后按需静默恢复上次连接。
- **iOS 原生摄像头扫码、On-Demand 按需保活与 TestFlight 更新引导**：`WebBridgeView.swift` 新增 `AVCaptureSession` 原生二维码扫描（支持节点/订阅/六端同步配对码），`TunnelManager.swift` 新增 `NEOnDemandRuleConnect` 锁屏/切网保活开关（手动断开前自动先关 On-Demand 避免自动重启）；设置页识别 iOS 自动提供一键打开 TestFlight 更新入口。
- **六端共享 UI 与移动端自动巡检升级**：
  - 总览页新增快捷节点切换下拉、一键「⚡ 选最快节点」与空节点快捷导入（剪贴板/扫码）；智能分流修改分应用绕过后支持一键「立即重载生效」。
  - 节点页新增「全部 / 仅可用 / AI 可用 / 流媒体解锁」快捷筛选胶囊、批量测速实时进度（`X/Y`）以及清理超时节点防误删二次确认。
  - 移动端补齐订阅到期后台自动刷新与连续超时故障自动切节点自愈。
- **CI 发版提速**：`release.yml` 将 macOS `arm64` / `x64` 双架构 `notarytool wait` 改为后台并行等待，发版耗时显著缩短。

## [v1.0.13] - 2026-12-17

### Android 完整读取已安装应用列表（国产 ROM 隐私权限适配）与智能分流防呆升级
- **修复 vivo/iQOO（OriginOS）、小米、OPPO 等国产安卓读取已安装应用为空或不全**：补齐 `com.android.permission.GET_INSTALLED_APPS` 动态权限与 `<queries>` 桌面应用声明；原生桥接合并 `LAUNCHER`、`getInstalledApplications`、`getInstalledPackages` 三路去重读取并按中文自然序排序，新增非阻塞异步读取（`listInstalledAppsAsync`）与权限拦截自动检测，支持一键拉起系统授权弹窗或直达应用权限设置页，授权返回后自动刷新列表。
- **全面升级「智能分流 → 分应用代理」交互**：Android 进页自动读取手机应用、彻底移除 80 条硬截断、支持「用户应用 / 已勾选 / 全部含系统」筛选与中文名/包名跨全局搜索、已勾选应用置顶并展示中文名；未开启模式时勾选任意应用自动切换为「绕过列表内应用」并提示重连生效。
- **加固自定义 `IP-CIDR` 规则输入**：粘贴 `IP:端口`（如 `39.105.200.88:8443`）或纯 IPv4 地址时自动去端口并补齐 `/32`，避免配置编译报错。

## [v1.0.12] - 2026-12-17

### iOS TestFlight Xcode 26 / iOS 26 SDK 直传通关与 HarmonyOS NEXT 工程工具链完善
- **iOS TestFlight 自动上传完整适配**：为 `PacketTunnel` 扩展补齐 `CFBundleDisplayName`（`OmniVPN Tunnel`），并将 GitHub Actions `build-ios` 升级至 `macos-26`（Xcode 26 + iOS 26 SDK）且刷新 `Libbox.xcframework` 缓存键，满足苹果 2026 App Store Connect / TestFlight 最新 SDK 与 Info.plist 校验要求。
- **HarmonyOS NEXT（纯血鸿蒙）工程与装机工具链补全**：补全 `AppScope/resources/base/element/string.json`、`main_pages.json`、`color.json`、`entry/build-profile.json5`、`entry/oh-package.json5`、`hvigorfile.ts` 等 Stage Model 必备清单；新增 Windows 一键拉核、同步 UI、编译与 `hdc install` 真机装机脚本（`apps/harmonyos/scripts/build-and-install.ps1`）及中文指南（`docs/HARMONYOS_GUIDE.md`），并纳入全六端自动化校验门禁。

## [v1.0.11] - 2026-12-17

### Apple 官方签名公证（macOS 免弹窗直开 + iOS 官方签名与自动推送 TestFlight）及六端自动化测试体系
- **macOS 官方 Developer ID 签名与苹果官方公证（Notarization）**：支持以 `Developer ID Application` 证书配合 Hardened Runtime 对内置 `sing-box` 与 `.app` / `.dmg` 正式签名，并通过 `notarytool` + `stapler` 自动完成苹果在线公证与票据装订，Mac 下载双击即可直接打开，彻底告别「已损坏」弹窗与 `xattr` 命令；同时加固兜底修复脚本 `Fix-macOS-Damaged.command`。
- **iOS 官方 `Apple Distribution` 签名与免 Mac 自动上传 TestFlight**：CI 自动识别 `app-store-connect` / `ad-hoc` 描述文件类型并为主程序与 `PacketTunnel` 扩展精确注入手动签名 Profile；配置 App Store Connect API Key 后自动通过 `altool` 推送至 TestFlight。
- **六端自动化测试体系与多端细节修复**：新增全 6 端版本号/UI/Bridge 契约审计与 9 组真实 `sing-box check` 校验套件（`npm run test:all`）、Android Kotlin JUnit 单测（移除废弃 `dns.independent_cache`）、iOS Swift 配置防 OOM 单测（补齐日志 ANSI 过滤与动态版本号）、Linux Daemon 补齐 `/api/connect` `/api/disconnect` 等 7 个连接控制路由，并升级 GitHub Actions 四平台 CI 矩阵与发版门禁。

## [v1.0.10] - 2026-12-16

### Windows TUN 提权引导、内核真就绪校验与死代理根治
- **修复 Windows 开启 TUN 虚拟网卡报 `configure tun interface: Access is denied.`**：连接或勾选 TUN 前自动检测管理员权限（`net session`），若当前非管理员则弹出原生中文引导框，支持「以管理员身份重启并自动开启 TUN」（UAC 授权后零二次点击自动连上）或一键「改用系统代理连接（无需管理员）」，点取消时不中断原有连接。
- **修复内核启动仅盲等 400ms 导致误报已连接及残留死系统代理**：`startClient()` 改为轮询 Clash API `/version` 真就绪检测（最长 2.5s）；启动失败或内核意外退出时自动清除 Windows 系统代理注册表，且未连接状态下勾选「系统代理」仅保存偏好不再提前污染系统代理。
- **清除错误横幅与日志中的 ANSI 乱码（`▯[31mFATAL▯[0m`）**：在内核 stderr/stdout 捕获层与总览/监控页双端过滤 ANSI 颜色转义序列，并将 Windows Wintun 权限错误转换为清晰中文提示。

## [v1.0.9] - 2026-12-16

### Windows 桌面端深度体检与全界面体验完善
- **修复 Windows 原生 `<select>` 下拉白底刺眼问题**：全局声明暗/浅双模式 `color-scheme` 并统一 `<option>` 配色，彻底消除 Windows Chromium 展开下拉框出现系统白底黑字的违和感。
- **修复「浅色模式」全界面可读性**：补齐 `html.light` 同步机制与高对比度卡片、表单、边框、文字样式覆盖，切换浅色模式后不再出现白底浅灰字看不清的问题。
- **修复多处界面细节与小屏排版**：
  - 总览页超时节点不再错误显示 `· -1ms`，改为清晰的 `· 超时`；主连接按钮增加 `shrink-0` 防止窄窗压扁。
  - 系统设置页修复 TUN / DNS 四列网格复选框错位（`items-end` 等高对齐），顶部按钮、终端代理、自定义 Hosts 均支持自动换行不挤压。
  - 实时监控页长日志自动折行（`break-all`），连接过滤栏窄窗不溢出；补齐 iOS 剪贴板写入适配；更新平台同步卡片中 iOS 状态为「已就绪 (.ipa)」。
- **完善 Electron 桌面端交互与更新稳定性**：
  - 增加单实例锁（`requestSingleInstanceLock`），重复双击桌面图标直接唤起已有窗口，不再多开冲突。
  - Windows / Linux 彻底移除顶部英文菜单栏（保留 `F12` / `Ctrl+Shift+I` 调试快捷键），托盘支持单击直接显示/置顶主窗口；外链统一交由系统默认浏览器打开。
  - 应用内更新新增 15s 连接超时 + 12s 单块卡死超时，镜像卡住时自动切换下一个线路；Windows 调起安装包后 1.5s 自动退出主进程，避免 `OmniVPN.exe` 被占用导致覆盖安装失败。

## [v1.0.8] - 2026-12-16

### 桌面端全界面防裁切与布局细节优化
- **修复「+ 添加配置项」下拉菜单在 Windows / 窄桌面窗口只显示一半的问题**：改为基于按钮屏幕坐标与视口边界动态钳位的 `fixed` 浮层定位，彻底脱离主滚动区裁切边界，在任意窗口宽度（手机 / 920px 窄窗 / 1240px 标准窗 / 4K）下均完整展示不越界。
- **修复桌面端侧栏与主区布局**：侧栏固定不随主内容滚走、加宽至 `256px` 并禁止副标题换行（消除「多端同 / 步」孤字换行）；主内容区补齐 `min-w-0` 与 `overflow-x-hidden` 防止卡片撑出横向滚动条。
- **弹窗小屏高度保护与 Windows 原生菜单栏隐藏**：策略组、二维码、万能导入与导出预览弹窗均增加 `max-h-[90vh] overflow-y-auto`；Windows/Linux 窗口默认自动隐藏原生英文菜单栏（`autoHideMenuBar: true`，按 `Alt` 仍可呼出），界面更干净。

## [v1.0.7] - 2026-12-16

### 修复 macOS 切节点不生效、TUN 崩溃与系统代理适配
- **修复切换节点后仍连旧失效节点（`cache.db` 覆盖 `PROXY` 选择）**：移除 `sing-box` 默认开启的 `experimental.cache_file` 并在 `PROXY` 选择器启用 `interrupt_exist_connections: true`，彻底避免测速内核或历史缓存把旧节点写死在 `cache.db` 中导致界面切节点无效。
- **修复 macOS 开启 TUN 立即崩溃（`bad tun name: omnivpn-tun0`）**：移除写死的 `interface_name: "omnivpn-tun0"`，改为由 `sing-box` 按系统自动分配原生网卡名（macOS/iOS 自动分配 `utunX`）；新增 macOS TUN 一次性原生管理员提权（`sing-box-tun` setuid，后续重连免密），若用户取消授权自动平滑回退到「系统代理」模式不再卡死。
- **修复 macOS 系统代理仅硬编码 Wi-Fi 的问题**：`networksetup` 改为自动枚举所有活跃网络接口（Wi-Fi / 有线以太网 / USB-C 扩展坞 / 雷电桥接），同时显式开启代理状态并写入本地与内网绕过列表。
- **清理 `sing-box 1.14` 废弃告警**：移除 `dns.independent_cache` 废弃项，启动日志更干净。

## [v1.0.6] - 2026-12-16

### iOS 原生完整版（内置 sing-box 1.14.9 Libbox + 50MB 内存保护 + CI 自动打 IPA）
- **真实 `sing-box 1.14.9` iOS 内核与 50MB 内存防崩**：重写 `PacketTunnelProvider` 与 `LibboxPlatformBridge` 对接 `sing-box 1.14.9` `LibboxCommandServer` API，默认启用 `with_low_memory` 与 `oomKillerEnabled`，自动将 `cache.db` 重定向至 App Group 可写目录、内置 3 份离线 `.srs` 精确规则集并自动剔除超大广告规则集，避免触碰 iOS 50MB 扩展内存硬上限。
- **全功能 iOS 原生桥接与安全区适配**：`WebBridgeView` 新增自定义 `WKURLSchemeHandler`（`omnivpn-app://`）彻底规避 `file://` 加载 ES Module 限制；完整打通订阅拉取（免 CORS）、Clash API 真测速与原生 TCP Ping、8 平台解锁探测、外网多点测速、带宽测速、实时连接/流量/日志读取、AI 管家、六端加密同步与深链导入；支持已连接状态下热重载切换节点不断开 VPN。
- **苹果合规 1024px 应用图标与一键构建脚本**：`scripts/gen-icon.mjs` 自动生成不透明 1024×1024 `Assets.xcassets/AppIcon.appiconset`；重写 `apps/ios/scripts/fetch-libbox.sh`，支持传入自定义 `--bundle-id` / `--team-id` 一键编译 `Libbox.xcframework` 并生成 `OmniVPN.xcodeproj`。
- **GitHub Actions 全自动构建 iOS `.ipa`**：新增 `build-ios` 流水线，无签名 Secret 时自动编译并发布 ARM64 `OmniVPN-*-ios-unsigned.ipa`（支持 TrollStore / 证书重签），配置 Apple 签名 Secrets 后自动产出已签名 `.ipa`；配套新增 [docs/IOS_GUIDE.md](./docs/IOS_GUIDE.md)。

## [v1.0.5] - 2026-12-15

### Android 下拉控制中心快捷磁贴一键直连与长按打开应用
- **单击磁贴直接连接上次节点**：持久化记录上次连接的节点与分流配置；下拉控制中心单击 OmniVPN 快捷磁贴直接后台静默连接或断开上次使用的节点（副标题显示上次节点名称），无需打开 App。
- **长按磁贴直接打开应用**：注册 `QS_TILE_PREFERENCES` 入口，长按控制中心磁贴直接进入 OmniVPN 主界面，不再跳到系统应用详情页。
- **磁贴与 App 状态双向实时同步**：通过磁贴后台连接/断开后，再打开 App 立即同步显示当前已连接状态、节点与实时流量。

## [v1.0.4] - 2026-12-15

### 防应用错乱真智能分流、内置离线精确规则集与 Android 28MB 精简包
- **防应用错乱同源单出口策略**：新增三种出口策略，默认启用 **「真智能防错乱」**——海外流量默认全部统一走当前主节点同一个出口 IP（绝不把同一 App 的主站、OAuth 登录与 Cloudflare 验证码拆成两个国家 IP），仅当当前主节点明确受限时（如香港节点访问 ChatGPT/Claude）才自动固定兜底至单一已解锁节点，彻底取消 60 秒随机漂移 IP；同步提供「严格单出口（最稳）」与「多场景独立出口（进阶）」。
- **内置离线官方精确 `.srs` 规则集（零粗粒度 IP 误判）**：移除所有可能误伤日/韩/新/港/海外云的 `/9` `/10` 粗粒度大网段；Windows / macOS / Linux / Android 安装包直接内置官方 `geosite-cn.srs`、`geoip-cn.srs`、`geosite-geolocation-!cn.srs` 与 `geosite-category-ads-all.srs`，开机 0ms 离线精确分流。
- **去广告默认防误伤 + 精简纯国内绕过清单**：激进全网去广告改为手动开启（默认不误伤小程序与 App 开屏）；Android 内核级绕过仅保留纯国内应用，移除飞书/WPS 等跨国办公软件避免误绕过。
- **Android `arm64` 精简包（约 28MB）+ 低速卡死自动切线**：新增主流 64 位精简 APK（体积缩小 65%、下载提速 3 倍），更新器自动按手机架构匹配；下载线路若持续 8 秒低于 15 KB/s 自动中止并切换更快镜像线路。

## [v1.0.3] - 2026-12-15

### 专业级智能分流全面升级
- **按场景自动分流到不同最优节点**：`sing-box` 与 `Mihomo` 内核现为每个开启「智能自动优选」的场景自动合成独立 `urltest` 节点组（如 `SCENARIO-ai-services`、`SCENARIO-streaming`、`SCENARIO-gaming`）。即使主代理连着香港节点，访问 ChatGPT / Claude / Gemini 也会自动走美/新/日等已解锁节点，无需手动切节点。
- **双智能分流策略模式**：支持一键切换 **「国内直连白名单（推荐）」**（国内域名/IP/App 与 Apple/Steam CN 直连，未知外网走代理）与 **「仅海外走代理（极速省流）」**（仅海外场景与 `geosite-geolocation-!cn` 走代理，其余国内/小众站点全部原生直连）。
- **新增内置场景与广告拦截规则集**：新增「Apple / 微软 / Steam 国内 CDN 高速直连」与「Telegram / X / 海外社交（含 Telegram 官方 IP 段）」场景，并集成 `geosite-category-ads-all` 广告拦截规则集；`sniff` 嗅探增加 `300ms` 超时防止阻塞微信等二进制协议。
- **独立缓存防污染分离 DNS**：全端启用 `independent_cache` 与 `geosite-cn` / `geosite-geolocation-!cn` 分离解析，彻底避免淘宝/国内站点经海外 DNS 解析出美国 CDN IP 导致绕路。
- **修改规则自动热重载 + 实时分流命中测试器**：在连接状态下开关场景、增删规则或切换分流策略自动热重载生效；「智能分流」页新增实时域名/IP 命中测试器，各场景卡片实时显示当前自动优选的节点。

## [v1.0.2] - 2026-12-15

### 微信/国内智能直连、AI 模型 Key 管家、应用内更新修复与固定正式签名
- **彻底解决开 VPN 后微信与国内软件卡顿**：
  - Android 智能分流模式下默认启用内核级「微信/国内主流 App 自动绕过」（覆盖微信、QQ、支付宝、淘宝、京东、抖音、小红书、美团、高德、各大银行等 35 款应用），0ms 原生直连且可在总览页一键开关。
  - `sing-box` 智能分流模式内置离线中国大陆高频域名与核心 IPv4 网段（解决微信 MMTLS 无 SNI 直连 IP 误走外网问题），并自动加载官方 `geosite-cn` / `geoip-cn` 规则集与本地缓存。
  - 修复 Android 切换「智能分流 / 全局代理 / 全直连」时未立即重载隧道的问题。
- **新增 AI 模型 API Key 入口与可执行 AI 智能管家**：
  - 总览页、系统设置与 AI 助手页均提供快捷入口，支持 DeepSeek、OpenAI、Gemini、Claude、硅基流动、通义千问、OpenRouter、本地 Ollama 与离线引擎 9 种预设（切换自动填充地址与模型），支持一键测试 Key 连通性（Android 原生无 CORS 请求）。
  - AI 管家可结合实时节点延迟、解锁状态与内核日志生成可执行管理方案，一键完成切换智能分流、开启微信直连、切最快节点、清理失效节点、批量测速与写入分流规则。
- **修复应用内更新卡在 0%**：Android 下载更新时优先经本机代理隧道拉取，并支持自动回退自定义镜像、GitHub 直连与内置加速镜像，实时显示线路、速率与进度，支持取消下载与「安装未知应用」授权后自动续接安装；桌面端同步接入 `net.fetch` 代理跟随与镜像回退。
- **Android 正式包启用永久固定发布签名**：Release 构建改用固定发布签名证书并自动校验证书身份，从 `v1.0.2` 起后续版本均可直接原地覆盖升级，不再出现签名冲突需先卸载的问题。

## [v1.0.1] - 2026-12-15

### Android 悬浮窗持久化与权限回流自动常驻
- **一次同意永久记住**：开启网速悬浮窗后会持久化保存用户开关偏好与拖动后的屏幕坐标；首次跳转系统设置开启悬浮窗权限后，返回 App 立即自动弹出悬浮窗，无需再点一次。
- **重启 / 重连自动恢复**：App 重启、后台恢复或通过快捷磁贴启动 VPN 时自动恢复常驻网速悬浮窗；从通知栏或总览页手动关闭时同步更新状态。

## [v1.0.0] - 2026-12-15

首个完整开源正式版本，整合多协议代理内核、添加即自动实测与 8 平台真实解锁探测、自托管服务端、多端加密云同步和全平台客户端。

### 内核、转发与稳定性
- **开箱内置内核**：Windows / macOS (arm64 & x64) / Linux 安装包直接内置 `sing-box 1.14.9`；Android APK 内置三架构 `libsingbox.so` 与 `hev-socks5-tunnel`，免 Root 全流量真转发并排除自身防回环。
- **全协议与多内核调度**：覆盖 VLESS (Vision/Reality)、VMess、Trojan、Shadowsocks/SS-2022、ShadowsocksR、Hysteria/Hysteria2、TUIC、AnyTLS、ShadowTLS、WireGuard、AmneziaWG、OpenVPN、SSH、NaiveProxy、Juicity、Mieru、SOCKS5、HTTP 与 Tailscale 端点；自动调度 `sing-box` / `Mihomo` / `Xray` / `AmneziaWG` / `OpenVPN`。
- **DNS 与分流优化**：非 TUN 模式不误用 Fake-IP、QUIC 协议不注入 uTLS、国内外域名自动分流 DNS；桌面端默认开启系统代理接管，支持开机自启、托盘与断流自动切换。
- **冷启动秒开**：Android 原生网络与测速全部异步非阻塞化，首帧同步渲染跳过初始化等待，桌面端缓存内核扫描结果。

### 添加即自动实测、8 平台真实解锁与日志通知
- **无感临时测速内核**：新增或导入节点后无需先手动连接 VPN 或逐个点击，后台自动通过端口隔离的临时内核完成真实外网延迟与 8 平台解锁探测，且不干扰已连接的活动 VPN，节点卡片实时展示检测进度与结果。
- **8 大 AI 与流媒体实测状态行**：节点卡片直接展示 **Claude、ChatGPT、Gemini、Grok、YouTube、X、Netflix、TikTok** 实测绿/黄/红点与识别地区码（支持区分 Netflix 全解锁 / 仅自制剧、YouTube 送中 CN、ChatGPT 仅网页/全解锁等），并移除了旧版按节点名猜测标签的误判。
- **外网多点真测速 & 代理出口带宽测速**：总览页支持一键并发实测 Google / Google Static / YouTube / Cloudflare / GitHub / OpenAI 真实延迟与出口 IP；桌面端与 Android 端带宽测速（Mbps）均经代理端口实测。
- **实时日志排查台 & 通知中心**：全端实时采集干净的内核日志与活跃连接，支持复制/过滤/查看完整编译配置 JSON；内置带未读角标的跨端通知中心。

### 移动端原生体验、订阅、自托管与多端同步
- **Android 原生体验**：适配 Android 15 全面屏安全区与移动端 5 栏底部导航；支持通知栏每秒刷新网速与快捷断开、可拖动实时网速悬浮窗、防杀后台保活引导、控制中心快捷磁贴、摄像头扫码及手机已安装应用可视化分流勾选。
- **全格式与深链导入**：支持 Clash YAML（含 `proxy-providers` 递归拉取）、sing-box / Xray JSON、Surge/圈X INI、WireGuard/AmneziaWG `.conf`、OpenVPN `.ovpn`、主流客户端深链、二维码分享、JS 配置覆写脚本与订阅定时自动刷新。
- **多端端到端加密同步**：采用 PBKDF2 + AES-256-GCM 本地加解密，支持 GitHub Gist（首次留空自动创建私有 Gist）、WebDAV（坚果云 / Nextcloud / 群晖，Android 原生无 CORS 请求）与自建 OmniSync 中枢，并支持生成 `omnivpn-sync://` 配对二维码扫码一键同步。
- **自托管 VPN 服务器、本地 MITM、Tailscale 与应用内更新**：支持本机/远程 VPS 一键部署多协议服务端并分发多用户二维码；内置纯 Node.js HTTPS MITM 去广告与重写代理；内置 Tailscale CLI 管理面板及 `sing-box` 原生 Tailscale 端点；支持应用内 GitHub 自动更新（不跳转浏览器）。
- **Open-Core 安全加密防滥用与 AGPL-3.0 双许可**：核心 4 大模块（多内核编排编译器 / 8 平台解锁引擎 / 智能调度 / 自托管生成）剥离至私有核心库并在官方 Release 打包时进行混淆压缩与 AES-256-GCM 完整性密封；桌面端本地配置默认使用硬件指纹派生密钥 + AES-256-GCM 加密落盘；自托管 `/sub` 私有订阅与 `sync-server` 内置 HMAC-SHA256 防盗链与按 IP 滑动窗口防刷限流；采用 AGPL-3.0 + 商业双许可。
