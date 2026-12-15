# 自托管多协议 VPN 服务器与 Docker / OpenWrt 部署

## 1. 一键自托管多协议 VPN 服务端

在 OmniVPN 客户端进入 **「自托管服」** 页面，可以管理多个自托管节点：

- **支持的共存协议**：VLESS Reality、Hysteria2、Shadowsocks 2022、Trojan、TUIC v5、AnyTLS、WireGuard、AmneziaWG。
- **两种运行模式**：
  - **本机模式**：直接在本机拉起 `sing-box` 服务端进程（适合内网测试或公网主机）。
  - **远程 VPS SSH 一键部署**：填写 VPS IP、SSH 端口与认证信息，一键生成并下发安装脚本、配置 `systemd` 守护与防火墙放行规则。
- **多用户凭证与私有订阅**：
  - 可按家人或设备（如“MacBook”、“Android 手机”、“公司电脑”）分别创建独立 UUID/密码；
  - 生成单用户分享二维码，或直接通过 Linux Daemon 的 `/sub/:serverId/:userId` 端点输出私有订阅链接。

---

## 2. Docker Compose 部署（Linux / NAS / VPS）

仓库根目录已提供开箱即用的 [`docker-compose.yml`](../docker-compose.yml)，包含两个服务：
- `omnivpn-daemon`：Web 管理面板 + 代理内核调度（默认端口 `19090`，代理端口 `7890`）；
- `omnivpn-sync`：端到端加密同步中枢（默认端口 `8787`）。

```bash
git clone https://github.com/zhangzhimiao1994/omnivpn.git
cd omnivpn

# 同时启动管理面板与同步服务
docker compose up -d

# 或只启动其中一个
docker compose up -d omnivpn-daemon
docker compose up -d omnivpn-sync
```

查看运行日志：

```bash
docker compose logs -f
```

---

## 3. Linux Systemd 守护进程部署

如果不想用 Docker，可以直接从 Releases 下载 `omnivpn-linux-daemon-*.tar.gz` 并参考 [`apps/linux-daemon/deploy/omnivpn.service`](../apps/linux-daemon/deploy/omnivpn.service)：

```bash
sudo cp apps/linux-daemon/deploy/omnivpn.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now omnivpn
```

## 4. OpenWrt 软路由透明代理（fw4 / nftables）

仓库内提供了基于 `nftables` (`fw4`) 的 TPROXY 透明代理参考脚本：[`apps/linux-daemon/deploy/openwrt-tproxy.sh`](../apps/linux-daemon/deploy/openwrt-tproxy.sh)。

部署前请先确认路由器已安装 `kmod-nft-tproxy` 与 `sing-box`，并按自身局域网网段核对脚本中的 `TPROXY_PORT` 与绕过网段后再执行。
