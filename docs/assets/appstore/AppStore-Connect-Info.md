# OmniVPN v1.0.15 国外区 App Store Connect & TestFlight 填写清单

> 销售范围务必 **取消勾选「中国大陆 (China Mainland)」**，仅发布在海外地区。

---

## 一、基础设置
- **主要语言**：`English (U.S.)`
- **主类别**：`Utilities`（工具） | **次类别**：`Developer Tools`（开发者工具）
- **内容版权**：否 | **年龄分级**：全选无（4+） | **定价**：免费 (`$0.00`)
- **App 隐私**：选「否，我们不会从此 App 收集数据 (No, we do not collect data from this app)」
- **出口合规加密**：已配置 `ITSAppUsesNonExemptEncryption = false`；若询问则选仅使用标准/豁免加密算法
- **技术支持网址 (Support URL)**：`https://zhangzhimiao1994.github.io/omnivpn/`
- **营销网址 (Marketing URL)**：`https://zhangzhimiao1994.github.io/omnivpn/`
- **隐私政策网址 (Privacy Policy URL)**：`https://zhangzhimiao1994.github.io/omnivpn/privacy.html`
- **版权 (Copyright)**：`© 2026 OmniVPN Contributors`

---

## 二、英文版商店元数据（`English (U.S.)`）
- **Name**：`OmniVPN - Proxy & Tunnel`
- **Subtitle**：`Multi-Protocol Network Utility`
- **Promotional Text**：
  `Unified multi-protocol proxy & rule-based network tunnel client. Import configurations via QR or URI, run connectivity diagnostics, and sync securely across devices.`
- **Keywords**：
  `proxy,network,tunnel,wireguard,sing-box,clash,routing,dns,diagnostics,vless,trojan,socks5,utility`
- **What's New (1.0.15)**：
```text
- Initial public release of OmniVPN for iOS (v1.0.15)
- Powered by native Libbox Packet Tunnel engine with low-memory optimization
- Supports multi-protocol URI & configuration import with native QR code scanning
- Rule-based smart routing, latency diagnostics, and On-Demand auto-reconnect
- End-to-end encrypted configuration sync across devices via GitHub Gist or WebDAV
```
- **Description**：
```text
OmniVPN is an open-source, rule-based network proxy and tunnel utility designed for developers, network administrators, and self-hosted server users.

IMPORTANT NOTICE:
OmniVPN is a pure client-side network utility. It does NOT provide, bundle, or sell any VPN servers, proxy nodes, or subscriptions. Users must configure their own servers or private network endpoints.

KEY FEATURES:
• Multi-Protocol Support
  Supports WireGuard, VLESS, VMess, Trojan, Shadowsocks, Hysteria2, TUIC, AnyTLS, SOCKS5, HTTP/HTTPS, and standard configuration formats.

• Universal Import & Native QR Scanner
  Easily import your self-hosted endpoints via camera QR scanning, clipboard, deep links, or standard configuration files (YAML / JSON / URI).

• Rule-Based Routing & Split DNS
  Configure custom domain, IP-CIDR, and rule-set routing policies with separated DNS resolution to optimize local and remote traffic.

• Connectivity & Latency Diagnostics
  Measure real-time latency, bandwidth, and endpoint reachability directly inside the app, and export privacy-masked diagnostic reports (server addresses and credentials are automatically stripped).

• Reliable Background Tunnel
  Built on native iOS NetworkExtension (NEPacketTunnelProvider) with memory-safe optimization and On-Demand auto-reconnect across Wi-Fi and cellular switches.

• Zero-Knowledge Encrypted Sync
  Keep your configurations synchronized across macOS, Windows, Linux, Android, and iOS using client-side AES-256-GCM encryption via your own private GitHub Gist or WebDAV server.

Privacy First: Zero telemetry, zero analytics, and zero traffic logging. All configurations remain locally on your device.
```

---

## 三、中文版商店元数据（可选追加简体/繁体中文）
- **名称**：`OmniVPN 全维智联 - 多协议网络工具`
- **副标题**：`规则分流、测速诊断与加密多端同步`
- **关键词**：`网络代理,规则分流,测速,网络调试,wireguard,sing-box,clash,dns,加密同步,自托管,二维码导入`
- **描述**：
```text
OmniVPN（全维智联）是一款开源、跨平台的多协议网络代理与规则分流调试工具，专为开发者、网络运维及自托管私有组网用户打造。

重要说明：
OmniVPN 仅为纯客户端网络工具，不内置、不提供也不售卖任何代理节点或 VPN 服务。用户需导入自行搭建或合法授权的服务器配置使用。

核心功能：
• 多协议兼容：支持 WireGuard、VLESS、VMess、Trojan、Shadowsocks、Hysteria2、TUIC、SOCKS5、HTTP 等主流协议及标准配置导入。
• 万能导入与原生扫码：支持摄像头扫码、剪贴板、URL 深链及常见配置文件格式一键解析。
• 智能规则分流与分离 DNS：支持自定义域名、IP-CIDR 与离线规则集分流，灵活控制本地直连与远程隧道流量。
• 节点延迟与连通性诊断：内置实时延迟与可达性检测，支持导出自动脱敏（隐藏服务器地址与密钥）的诊断报告卡片。
• 原生稳定隧道：基于 iOS 原生 NetworkExtension 深度优化低内存运行，支持锁屏及 Wi-Fi/5G 切换按需保活（On-Demand）。
• 端到端加密多端同步：所有配置在本地经 AES-256-GCM 加密后，通过用户自有的私有 GitHub Gist 或 WebDAV 跨设备同步，开发者零接触数据。
```

---

## 四、App 审核备注（App Review Notes · 必填）
- **Sign-in required**：取消勾选
```text
Hello Apple App Review Team,

1. App Purpose & Compliance (Guideline 5.4):
OmniVPN is an open-source, bring-your-own-server (BYOS) network debugging and rule-based proxy utility (similar to WireGuard / Shadowrocket). It does NOT provide, host, bundle, or sell any VPN/proxy servers or subscriptions. All network connections are initiated solely to endpoints explicitly configured by the user. The app is intentionally NOT distributed in China Mainland or restricted territories.

2. Privacy & Encryption:
No user traffic, browsing history, or configuration data is collected, logged, or transmitted to developer servers. Optional multi-device sync encrypts configurations locally (AES-256-GCM) and syncs directly to the user's own GitHub Gist or WebDAV storage. Standard TLS/AES encryption is used only for standard network transport and local data protection (exempt).

3. How to Test:
- No account sign-in is required.
- Camera permission is used strictly for scanning server configuration QR codes (Nodes -> Add -> Scan QR).
- Local Network permission is used for LAN proxy & local connectivity diagnostics.
- To test the UI and configuration parser immediately: open "Nodes" -> tap "Import 6-protocol sample nodes" to inspect parsing, rule routing, and UI features.
- To test an active NEPacketTunnelProvider VPN tunnel, please import any standard SOCKS5 / WireGuard / Trojan / VLESS endpoint under "Nodes" -> "+" and toggle the main connect button on the Dashboard.

Thank you for your review!
```

---

## 五、TestFlight 外部测试文案
- **Beta App Description**：
  `Open-source multi-protocol proxy & network tunnel utility (WireGuard, VLESS, Trojan, Shadowsocks, Hysteria2, TUIC) with rule-based routing, latency diagnostics, QR import, and E2EE sync. Bring your own server.`
- **What to Test**：
  `Please test importing your own proxy/WireGuard configurations via QR or URI, toggling the Packet Tunnel connection, switching between Wi-Fi and cellular with On-Demand enabled, and verifying latency diagnostics.`

---

## 六、本压缩包内图片对应上传槽位
- `01-iphone-overview-1290x2796.png` → **iPhone 6.9" / 6.7" 显示屏**
- `02-iphone-nodes-1290x2796.png` → **iPhone 6.9" / 6.7" 显示屏**
- `03-iphone-routing-sync-1290x2796.png` → **iPhone 6.9" / 6.7" 显示屏**
- `04-ipad-13in-dashboard-2048x2732.png` → **iPad 13" 显示屏**
- `05-ipad-13in-routing-sync-2048x2732.png` → **iPad 13" 显示屏**
- `07-search-result-banner-1920x1280.png` → **产品页面信息 → 搜索结果 / 标题素材（1920×1280，体积轻巧）**
- `08-search-result-banner-3840x2560.png` → **产品页面信息 → 搜索结果 / 标题素材（3840×2560 超清 4K）**
- `06-appicon-1024x1024.png` / `icon-A` / `icon-B` / `icon-C` → **3 套全新 3D 液态玻璃旗舰应用图标（1024×1024 RGB 无透明通道）**
