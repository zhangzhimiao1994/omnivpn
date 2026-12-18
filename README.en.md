<div align="center">

![OmniVPN](./docs/assets/banner.svg)

[简体中文](./README.md) · **English**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](./LICENSE)
[![CI](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Downloads](https://img.shields.io/github/downloads/zhangzhimiao1994/omnivpn/total)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green.svg)](https://nodejs.org/)
[![Discussions](https://github.com/zhangzhimiao1994/omnivpn/discussions)](https://github.com/zhangzhimiao1994/omnivpn/discussions)

<br />

**[🚀 Official Download Site](https://zhangzhimiao1994.github.io/omnivpn/)** · **[📦 GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases/latest)** · **[✈️ Telegram Official](https://t.me/omnivpn_official)** · **[📱 iOS TestFlight Guide](./docs/IOS_GUIDE.md)** · **[💬 Discussions](https://github.com/zhangzhimiao1994/omnivpn/discussions)**

<br />

![OmniVPN 8-Platform Unlock & Six-Platform Showcase](./docs/assets/unlock-showcase.svg)

</div>

---

OmniVPN unifies a **multi-core proxy client, Sub-Store subscription pipeline, zero-click node latency & 8-platform AI/streaming real unlock testing (with one-click privacy-safe share posters), same-origin anti-confusion smart routing, multi-hop proxy chaining, AI assistant, self-hosted multi-protocol VPN server management, local HTTPS MITM, Tailscale integration, and end-to-end encrypted multi-device sync** in a single cross-platform codebase.

All protocol parsers, multi-core compilers, unlock probes, and AES-256-GCM sync logic live in `packages/core` (pure TypeScript + standard Web APIs). The UI is shared via `packages/ui` (React + Vite + Tailwind), while thin platform shells handle system proxy, TUN/VpnService, and native core processes across 6 platforms.

## Highlights

- **Zero-Click 8-Platform Unlock Probing & Shareable Reports**: Newly added or imported nodes are automatically probed via a silent, port-isolated ephemeral core (works before connecting VPN, without disrupting active sessions) for real latency and **Claude, ChatGPT, Gemini, Grok, YouTube, X, Netflix, and TikTok** unlock status (full unlock, Netflix originals-only, region codes, YouTube CN detection). One-click filter for AI/streaming nodes and export privacy-masked PNG/text unlock report posters.
- **Anti-Confusion Smart Routing & Zero-Lag Local Apps**: Built-in offline `.srs` rule sets with same-origin single-exit protection (no random IP jumping that triggers AI/Cloudflare bans; automatically falls back blocked AI requests to an unlocked node). Android bypasses 35+ domestic apps at kernel level with full OEM installed-app picker.
- **Bundled Core Out of the Box across 6 Platforms**: Pre-built releases bundle `sing-box` for Windows (with one-click UAC TUN elevation), macOS (Apple Developer ID signed & notarized), Linux, Android (`~28 MB` arm64 APK with `libsingbox.so` + `hev-socks5-tunnel`, Wi-Fi/5G seamless switch, boot auto-start, notification shade live speed card & Quick Settings tile), iOS (bundled `Libbox 1.14.9` with 50 MB OOM guard, native QR scanner, On-Demand keep-alive & automated TestFlight uploads), and HarmonyOS NEXT Stage Model toolchain.
- **20+ Protocols & Built-in Sub-Store**: Orchestrates `sing-box`, `mihomo`, `xray`, `amneziawg`, and `openvpn`. Supports VLESS (XTLS-Vision / Reality), VMess, Trojan, Shadowsocks / SS-2022, SSR, Hysteria / Hysteria2, TUIC v4/v5, AnyTLS, ShadowTLS, WireGuard, AmneziaWG, OpenVPN, SSH, NaiveProxy, Juicity, Mieru, SOCKS5, HTTP, and Tailscale.
- **Zero-Knowledge E2EE Multi-Device Sync & Self-Hosting**: Local PBKDF2 + AES-256-GCM encryption synced via **GitHub Gist** (free, auto-creates private Gist), **WebDAV** (Nextcloud / Synology / Jianguoyun), or self-hosted `sync-server`, with `omnivpn-sync://` QR pairing. Built-in SSH one-click multi-protocol VPS server deployment.

## Downloads

Visit the **[Official Download Site](https://zhangzhimiao1994.github.io/omnivpn/)** (auto OS detection + mirror acceleration) or **[GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases/latest)**:

- **Windows**: `OmniVPN-Setup-*-win-x64.exe` / `OmniVPN-Portable-*-win-x64.exe`
- **macOS**: `OmniVPN-*-mac-arm64.dmg` (Apple Silicon) / `OmniVPN-*-mac-x64.dmg` (Intel) — signed with official Apple Developer ID & automated notarization pipeline
- **Linux**: `OmniVPN-*-linux-x86_64.AppImage` / `OmniVPN-*-linux-amd64.deb`
- **Android**: `OmniVPN-*-android-arm64.apk` (recommended for 64-bit phones, ~28 MB) / `OmniVPN-*-android.apk` (universal)
- **iOS**: Automated CI-signed `OmniVPN-*-ios.ipa` + direct **TestFlight** uploads (bundled `sing-box 1.14.9` `Libbox.xcframework` + 50 MB memory protection — see [iOS Guide](./docs/IOS_GUIDE.md))
- **HarmonyOS NEXT**: Stage Model project & one-click Windows build/install script (see [HarmonyOS Guide](./docs/HARMONYOS_GUIDE.md))
- **Server / Router**: `omnivpn-linux-daemon-*.tar.gz`, `omnivpn-sync-server-*.tar.gz`

## One-Command Docker Compose (Linux Daemon + Sync Server)

```bash
git clone https://github.com/zhangzhimiao1994/omnivpn.git
cd omnivpn
docker compose up -d
```

Open `http://<server-ip>:19090` for the Web UI; the E2EE sync server listens on `:8787`.

## Build from Source

Requires Node.js >= 20 (plus JDK 21 & Android SDK for Android APK builds):

```bash
npm install
npm run build:core && npm run test
npm run build:ui && npm run sync:platforms
npm run build:desktop && npm run build:linux && npm run build:sync
npm run test:all
```

Run desktop dev mode with `npm run dev:desktop`.

## Documentation

- [Quick Start](./docs/QUICKSTART.md)
- [Multi-Device E2EE Sync](./docs/MULTI_DEVICE_SYNC.md)
- [Self-Hosted Multi-Protocol Server & Docker / OpenWrt](./docs/SELF_HOSTING.md)
- [iOS Signing & TestFlight Guide](./docs/IOS_GUIDE.md)
- [HarmonyOS NEXT Guide](./docs/HARMONYOS_GUIDE.md)
- [Architecture & Developer Guide](./docs/ARCHITECTURE.md)
- [FAQ](./docs/FAQ.md)

## Open-Core & Dual Licensing (AGPL-3.0 / Commercial)

OmniVPN follows an **Open-Core** model:

- **Public Repository (`AGPL-3.0`)**: Complete cross-platform UI, 20+ protocol parsers, Sub-Store pipeline, E2EE sync, credential encryption, 6-platform native shells, and baseline `sing-box` compilation.
- **Official Releases (Bundled Pro Core)**: Pre-built GitHub Releases additionally bundle the multi-core orchestrator, 8-platform real unlock engine, intelligent scheduler, and self-hosted server generator — free for personal use.
- **Commercial / White-Label License**: See [LICENSE-COMMERCIAL.md](./LICENSE-COMMERCIAL.md) for closed-source distribution, custom branding, or enterprise licensing. Intended for network debugging, private mesh networking, and technical learning; comply with all local laws.
