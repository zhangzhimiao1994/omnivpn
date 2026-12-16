<div align="center">

![OmniVPN](./docs/assets/banner.svg)

[简体中文](./README.md) · **English**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](./LICENSE)
[![CI](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Downloads](https://img.shields.io/github/downloads/zhangzhimiao1994/omnivpn/total)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green.svg)](https://nodejs.org/)
[![Discussions](https://img.shields.io/github/discussions/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/discussions)

</div>

---

OmniVPN unifies a multi-core proxy client, Sub-Store subscription pipeline, zero-click node latency & 8-platform AI/streaming unlock testing, multi-hop proxy chaining, self-hosted multi-protocol VPN server management, local HTTPS MITM, Tailscale integration, and end-to-end encrypted multi-device sync in a single cross-platform codebase.

All protocol parsers, multi-core compilers, unlock probes, and AES-256-GCM sync logic live in `packages/core` (pure TypeScript + standard Web APIs). The UI is shared via `packages/ui` (React + Vite + Tailwind), while thin platform shells handle system proxy, TUN/VpnService, and native core processes.

## Highlights

- **Bundled Core Out of the Box**: Pre-built releases bundle `sing-box` directly for Windows, macOS (Apple Silicon & Intel), Linux, and Android (`libsingbox.so` + `hev-socks5-tunnel` rootless TUN forwarding). Automatically orchestrates `sing-box`, `mihomo`, `xray`, `amneziawg`, and `openvpn`.
- **20+ Protocols & Universal Import**: VLESS (XTLS-Vision / Reality), VMess, Trojan, Shadowsocks / SS-2022, SSR, Hysteria / Hysteria2, TUIC v4/v5, AnyTLS, ShadowTLS, WireGuard, AmneziaWG, OpenVPN, SSH, NaiveProxy, Juicity, Mieru, SOCKS5, HTTP, and Tailscale. Auto-detects Clash YAML (including `proxy-providers`), sing-box / Xray JSON, Surge INI, `.conf`, `.ovpn`, Base64 URIs, and client deep links.
- **Zero-Click Auto-Testing & 8-Platform Unlock Detection**: Newly added or imported nodes are automatically probed via a silent, port-isolated ephemeral probe core (works even before connecting VPN, without disrupting active connections) for real latency and **Claude, ChatGPT, Gemini, Grok, YouTube, X, Netflix, and TikTok** unlock status (full unlock, Netflix originals-only, region codes, YouTube CN detection).
- **Android Native Experience**: Persistent system notification shade card with live proxy speed, cumulative traffic, uptime, and quick actions (`Disconnect` / `Floating Speed` / `Manage`), draggable floating speed overlay, battery optimization guide, Quick Settings tile, QR scanner, and visual installed-app split-tunneling picker.
- **Self-Hosted Multi-Protocol VPN Server**: Deploy and manage multi-protocol servers locally or on remote VPS over SSH, issue per-user credentials/QR codes, and serve private `/sub/:serverId/:userId` subscription endpoints.
- **Zero-Knowledge E2EE Multi-Device Sync**: Local PBKDF2 + AES-256-GCM encryption synced via **GitHub Gist** (auto-creates private Gist on first push), **WebDAV** (Nextcloud / Synology / Jianguoyun), or self-hosted `sync-server`, with `omnivpn-sync://` QR code pairing.

## Downloads

Download installers and APKs from [GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases/latest):

- **Windows**: `OmniVPN-Setup-*-win-x64.exe` / `OmniVPN-Portable-*-win-x64.exe`
- **macOS**: `OmniVPN-*-mac-arm64.dmg` (Apple Silicon) / `OmniVPN-*-mac-x64.dmg` (Intel)
- **Linux**: `OmniVPN-*-linux-x86_64.AppImage` / `OmniVPN-*-linux-amd64.deb`
- **Android**: `OmniVPN-*-android-arm64.apk` (recommended for 64-bit phones, ~28 MB) / `OmniVPN-*-android.apk` (universal)
- **iOS**: `OmniVPN-*-ios-unsigned.ipa` (bundled `sing-box 1.14.9` `Libbox.xcframework` + 50 MB memory protection; supports Xcode / TestFlight / TrollStore / paid cert re-signing — see [iOS Guide](./docs/IOS_GUIDE.md))
- **Server / Router**: `omnivpn-linux-daemon-*.tar.gz`, `omnivpn-sync-server-*.tar.gz`

> **macOS Gatekeeper notice**: Open-source builds are ad-hoc signed without a paid Apple Developer ID. If macOS shows `"OmniVPN" is damaged and can't be opened`, drag `OmniVPN.app` to `Applications` and either double-click `Fix-macOS-Damaged.command` inside the DMG or run:
> ```bash
> xattr -cr /Applications/OmniVPN.app
> ```

## One-Command Docker Compose (Linux Daemon + Sync Server)

```bash
git clone https://github.com/zhangzhimiao1994/omnivpn.git
cd omnivpn
docker compose up -d
```

Web panel runs at `http://<server-ip>:19090`, and the E2EE sync server runs on `:8787`.

## Local Development

Requires Node.js >= 20 (plus JDK 21 & Android SDK for Android APK builds):

```bash
npm install
npm run build:core && npm run test
npm run build:ui && npm run sync:platforms
npm run build:desktop && npm run build:linux && npm run build:sync
node scripts/smoke-test.mjs
```

Launch desktop app in dev mode: `npm run dev:desktop`.

## Documentation & Community

- Guides (Chinese): [Quick Start](./docs/QUICKSTART.md) · [Multi-Device Sync](./docs/MULTI_DEVICE_SYNC.md) · [Self-Hosting & Docker](./docs/SELF_HOSTING.md) · [Architecture](./docs/ARCHITECTURE.md) · [FAQ](./docs/FAQ.md)
- Discussions: [GitHub Discussions](https://github.com/zhangzhimiao1994/omnivpn/discussions)
- Contributing: [CONTRIBUTING.md](./CONTRIBUTING.md) · Code of Conduct: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- Security: [SECURITY.md](./SECURITY.md) · Changelog: [CHANGELOG.md](./CHANGELOG.md)

## Open-Core & License

OmniVPN follows an **Open-Core + AGPL-3.0 / Commercial Dual License** model:

- **Public Repository (Community Edition, AGPL-3.0)**: Full shared UI, 20+ protocol parsers, Sub-Store pipeline, E2EE sync, runtime security & anti-abuse module, 6-platform native shells, and baseline `sing-box` compiler.
- **Official Releases (Bundled Pro Core)**: Pre-built installers on GitHub Releases additionally bundle the sealed multi-core orchestrator, 8-platform unlock engine, smart scheduler, and self-hosted server generator for free personal use.
- **License**: [AGPL-3.0](./LICENSE) for open-source/personal use; commercial or closed-source redistribution requires a license under [LICENSE-COMMERCIAL.md](./LICENSE-COMMERCIAL.md). Intended for network debugging, private networking, and educational use.
