# OmniVPN

[简体中文](./README.md) · [English](./README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![CI](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangzhimiao1994/omnivpn/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/zhangzhimiao1994/omnivpn)](https://github.com/zhangzhimiao1994/omnivpn/releases)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green.svg)](https://nodejs.org/)

A cross-platform, multi-core proxy and self-hosted VPN platform combining universal protocol import, Sub-Store subscription processing, multi-hop chaining, real 8-platform AI & streaming unlock testing, self-hosted server management, and end-to-end encrypted multi-device sync.

All parsing, multi-core compilation, routing, unlock probing, and E2EE sync live in `packages/core` (pure TypeScript + Web APIs). The UI is shared via `packages/ui` (React + Vite + Tailwind), while each platform shell handles system proxy, TUN/VpnService, and native core processes.

## Highlights

- **20+ Protocols & Universal Import**: VLESS (Vision/Reality), VMess, Trojan, Shadowsocks/SS-2022, SSR, Hysteria/Hysteria2, TUIC, AnyTLS, ShadowTLS, WireGuard, AmneziaWG, OpenVPN, SSH, NaiveProxy, Juicity, Mieru, SOCKS5, HTTP, and Tailscale. Auto-detects Clash YAML (including `proxy-providers`), sing-box/Xray JSON, Surge INI, `.conf`, `.ovpn`, Base64 URIs, and client deep links.
- **Bundled Core & Multi-Core Orchestration**: Release builds bundle `sing-box` directly for Windows, macOS, Linux, and Android (`libsingbox.so` + `hev-socks5-tunnel` rootless TUN forwarding). Automatically dispatches `sing-box`, `mihomo`, `xray`, `amneziawg`, or `openvpn` per node protocol.
- **Zero-Click Auto-Testing & Real 8-Platform Unlock Detection**: Newly added or imported nodes are automatically probed via a silent, port-isolated ephemeral probe core (even before connecting VPN) for real latency and **Claude, ChatGPT, Gemini, Grok, YouTube, X, Netflix, and TikTok** unlock status (full unlock, Netflix originals-only, region codes, YouTube CN detection).
- **Self-Hosted Multi-Protocol VPN Server**: Deploy and manage multi-protocol servers locally or on a remote VPS over SSH, issue per-user credentials/QR codes, and serve private subscription URLs.
- **Routing, Chains, Local MITM & Tailscale**: Custom proxy groups (`select`/`url-test`/`fallback`/`load-balance`), visual multi-hop proxy chains with cycle detection, automatic failover, local HTTPS MITM rewrite/adblock proxy, per-app split tunneling, and Tailscale integration.
- **E2EE Multi-Device Sync & In-App Updates**: Local PBKDF2 + AES-256-GCM encryption synced via **GitHub Gist**, **WebDAV**, or self-hosted `sync-server`, with `omnivpn-sync://` QR code pairing. In-app GitHub Releases updater with direct download and installation.

## Downloads

Pre-built installers and APKs are published on [GitHub Releases](https://github.com/zhangzhimiao1994/omnivpn/releases):

- **Windows**: `OmniVPN-Setup-*-win-x64.exe` / `OmniVPN-Portable-*-win-x64.exe`
- **macOS**: `OmniVPN-*-mac-arm64.dmg` (Apple Silicon) / `OmniVPN-*-mac-x64.dmg` (Intel)
- **Linux**: `OmniVPN-*-linux-x86_64.AppImage` / `OmniVPN-*-linux-amd64.deb`
- **Android**: `OmniVPN-*-android.apk`
- **Linux Daemon & Sync Server**: `omnivpn-linux-daemon-*.tar.gz`, `omnivpn-sync-server-*.tar.gz`

## Quick Start (Development)

Requires Node.js >= 20 (plus JDK 21 & Android SDK for Android builds).

```bash
git clone https://github.com/zhangzhimiao1994/omnivpn.git
cd omnivpn
npm install

npm run build:core
npm run test
npm run build:ui
npm run sync:platforms
npm run build:desktop
npm run build:linux
npm run build:sync
node scripts/smoke-test.mjs
```

Run desktop client in dev mode:

```bash
npm run dev:desktop
```

## Contributing & Security

- Contribution guide: [CONTRIBUTING.md](./CONTRIBUTING.md)
- Code of Conduct: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- Security policy: [SECURITY.md](./SECURITY.md)
- Changelog: [CHANGELOG.md](./CHANGELOG.md)

## License

[MIT](./LICENSE). Intended for network debugging, private networking, and educational use. Please comply with local laws and regulations.
