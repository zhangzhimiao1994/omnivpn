# OmniVPN iOS 安装、签名与 TestFlight 指南

OmniVPN iOS 客户端内置 `sing-box 1.14.9` 原生 `Libbox.xcframework`（开启 `with_low_memory` 与 `oomKillerEnabled` 适配 iOS `NetworkExtension` 50MB 内存硬上限）、离线精确 `.srs` 规则集与完整原生桥接（订阅拉取、真实测速、8 平台解锁检测、AI 管家与六端加密同步）。

> **为什么 iOS 不能像 Android 一样直接装免费包？**
> 苹果只向**付费 Apple Developer 账号（99 美元/年）**开放 `NetworkExtension`（`NEPacketTunnelProvider`）权限，免费 Apple ID 无法签出可用的系统 VPN 隧道扩展。

---

## 方式一：Mac + Xcode + Apple Developer 账号（5 分钟装到自己 iPhone / 传 TestFlight）

适合已经（或准备）开通 99 美元/年个人或公司 Apple 开发者账号的用户：

### 1. 安装基础工具（仅首次）
```bash
brew install go xcodegen
```

### 2. 一键拉取前端、编译 `Libbox.xcframework` 并生成 Xcode 工程
在仓库根目录执行（把 `com.yourname.omnivpn` 换成你自己的唯一 Bundle ID，把 `XXXXXXXXXX` 换成你的 Apple Team ID）：

```bash
npm install
npm run build:core && npm run build:ui && npm run sync:platforms
node scripts/gen-icon.mjs

bash apps/ios/scripts/fetch-libbox.sh \
  --bundle-id com.yourname.omnivpn \
  --team-id XXXXXXXXXX
```

脚本会自动完成：
1. 下载 3 份 iOS 专用离线 `.srs` 分流规则集（自动剔除超大广告库，防止 50MB 内存超限）。
2. 从 `SagerNet/sing-box v1.14.9` 源码编译 `ios/arm64` 版 `Libbox.xcframework`。
3. 同步修改主 App、`PacketTunnel` 扩展与 App Group ID，并生成 `apps/ios/OmniVPN.xcodeproj`。

### 3. 在 Xcode 中装机或上传 TestFlight
```bash
open apps/ios/OmniVPN.xcodeproj
```
- **直接装到自己的 iPhone**：数据线连上 iPhone，顶部选择你的设备，点击 **Run (⌘R)** 即可安装运行（首次在手机上会提示允许添加 VPN 配置）。
- **发给自己和朋友的 TestFlight**：在 Xcode 顶部菜单选择 **Product → Archive** → 完成后点击 **Distribute App → TestFlight & App Store**，上传后在 App Store Connect 内部测试组里安装即可（内部测试无需等待 App Review）。

---

## 方式二：配置 GitHub Secrets，每次发版自动产出已签名 `.ipa`

在你的 GitHub 仓库 **Settings → Secrets and variables → Actions** 中添加以下 6 个 Secret 后，每次推送 tag（如 `v1.0.6`），`release.yml` 会自动产出可直接安装的 `OmniVPN-*-ios.ipa`：

| Secret 名称 | 说明 |
| :--- | :--- |
| `IOS_CERT_P12_BASE64` | Apple Distribution / Ad-Hoc `.p12` 证书的 Base64 内容（单行无换行） |
| `IOS_CERT_P12_PASSWORD` | 导出 `.p12` 时设置的密码 |
| `IOS_APP_PROFILE_BASE64` | 主应用（含 NetworkExtension + App Groups）的 `.mobileprovision` Base64 |
| `IOS_TUNNEL_PROFILE_BASE64` | `PacketTunnel` 扩展（含 NetworkExtension + App Groups）的 `.mobileprovision` Base64 |
| `IOS_TEAM_ID` | 10 位 Apple Developer Team ID |
| `IOS_BUNDLE_ID` | 你在 Apple Developer 后台注册的主 Bundle ID（如 `com.yourname.omnivpn`） |

---

## 方式三：直接使用 Release 中的 `OmniVPN-*-ios-unsigned.ipa`

GitHub Releases 每次发版都会自动产出完整编译的真机 ARM64 包 `OmniVPN-*-ios-unsigned.ipa`（已包含 `OmniVPN.app` 与内置 `Libbox` 的 `PacketTunnel.appex`）：

- **巨魔商店（TrollStore，iOS 14.0–17.0）**：下载 `.ipa` 直接导入 TrollStore 永久安装使用。
- **自有付费个人/企业签名证书（Feather / 轻松签 / ESign 等）**：导入 `OmniVPN-*-ios-unsigned.ipa`，使用**包含 `NetworkExtension` 与 `App Groups` 权限**的证书与描述文件重签安装即可。
