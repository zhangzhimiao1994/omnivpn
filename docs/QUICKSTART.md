# 3 分钟快速上手

## 1. 下载与安装

从 [GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases/latest) 下载对应安装包（桌面端与 Android 均已内置 `sing-box` 内核，装完即用）：

- **Windows**：下载 `OmniVPN-Setup-*-win-x64.exe` 安装，或直接运行便携版 `OmniVPN-Portable-*-win-x64.exe`。
- **macOS**：Apple Silicon 选 `arm64.dmg`，Intel 选 `x64.dmg`。如首次打开提示「已损坏，无法打开」（开源未公证应用正常现象），拖入「应用程序」后在终端执行 `xattr -cr /Applications/OmniVPN.app`（或右键打开 DMG 内的 `Fix-macOS-Damaged.command`）即可运行。
- **Linux**：下载 `.AppImage`（`chmod +x` 后运行）或 `.deb` 安装包。
- **Android**：主流 64 位安卓手机推荐安装 `OmniVPN-*-android-arm64.apk`（约 28MB 精简版）；老旧 32 位设备或模拟器可选 `OmniVPN-*-android.apk`（全架构通用版），均免 Root。
- **iOS**：Release 提供内置 `sing-box 1.14.9` `Libbox` 的 `OmniVPN-*-ios-unsigned.ipa`，支持 Mac + Xcode 5 分钟真机装机 / TestFlight / TrollStore / 付费证书重签，详见 [iOS 安装指南](./IOS_GUIDE.md)。

## 2. 导入节点或订阅

进入 **「配置与节点」** 页面，点击左上角 **「+ 添加配置项」**：

- **从剪贴板导入**：支持直接粘贴 Clash YAML、sing-box / Xray JSON、Surge INI、WireGuard / AmneziaWG `.conf`、OpenVPN `.ovpn`、单条/多条节点 URI，或 `clash://` / `sub://` / `https://` 订阅链接。
- **摄像头扫一扫 / 二维码图片**：扫描节点二维码、订阅二维码或跨端同步配对码（`omnivpn-sync://...`）。
- **从其他 App 分享**：在 Android 上可直接从微信、Telegram、浏览器或其他代理软件把订阅链接/节点分享给 OmniVPN。

## 3. 自动实测与 8 平台解锁解读

节点添加或导入完成后，**无需先手动连接 VPN，也无需逐个点击**：

1. 后台会自动拉起一个端口隔离的无感临时测速内核（不改系统代理、不弹 VPN 权限、不中断已连接的隧道）。
2. 自动实测每个节点的真实外网延迟，并对可用节点并发检测 **Claude、ChatGPT、Gemini、Grok、YouTube、X、Netflix、TikTok** 8 平台解锁状态。
3. 节点卡片底部「适用」行的圆点含义：
   - **绿点**：全解锁（带识别出的地区码，如 `Netflix US`、`YouTube JP`、`ChatGPT US`）。
   - **黄点**：部分解锁（如 `Netflix 仅自制剧`、`ChatGPT 仅网页`、`Claude 需CF验证`）。
   - **红点（带删除线）**：不可用或地区受限（如 `YouTube 送中(CN)`、`地区受限`）。
   - **灰点**：请求超时。

## 4. 启动连接与模式切换

回到 **「运行总览」**，点击中央大按钮即可启动连接：

- **智能分流（推荐）**：国内直连、海外走代理、广告拦截。
- **全局代理**：除局域网外全部流量走代理。
- **全直连**：保留本地监听但不转发代理。
- **外网多点真测速**：点击总览页「一键外网真测速」，可经当前代理隧道并发实测 Google、Google Static、YouTube、Cloudflare、GitHub、OpenAI 的真实延迟与出口 IP。

## 5. Android 常驻管理与后台保活建议

在 Android 端总览页顶部按钮区，建议顺手开启三项系统能力：

1. **通知栏常驻**：允许通知权限后，下拉系统通知中心会常驻显示当前节点名、每秒刷新的 `proxy` 上下行速率、累计流量、连接时长，以及 **「断开连接 / 悬浮网速 / 打开管理」** 快捷按钮。
2. **防杀后台保活**：将 OmniVPN 加入系统电池优化白名单，避免锁屏后被系统回收进程。
3. **网速悬浮窗**：开启后可在屏幕任意位置拖动显示实时网速。
