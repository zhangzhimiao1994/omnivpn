/**
 * 自托管 VPN 服务器核心引擎 (Self-Hosted VPN Server Engine)
 * 支持本机直接托管（Windows/macOS/Linux/NAS）与远程自有 VPS 多协议同机共存托管：
 * VLESS Reality / Hysteria2 / Shadowsocks-2022 / Trojan / TUIC / AnyTLS / WireGuard / AmneziaWG / Mixed
 */
import type { HostedProtocolSlot, HostedServerProfile, HostedUser } from '../types/index.js';
import { encodeBase64, generateId } from '../utils.js';

function randomHex(bytesLen: number): string {
  const arr = new Uint8Array(bytesLen);
  globalThis.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomBase64(bytesLen: number): string {
  const arr = new Uint8Array(bytesLen);
  globalThis.crypto.getRandomValues(arr);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return globalThis.btoa(bin);
}

export function generateUuidV4(): string {
  if (typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const h = randomHex(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** 创建默认托管用户 */
export function createHostedUser(name: string, index = 2): HostedUser {
  return {
    id: generateId('huser'),
    name,
    enabled: true,
    uuid: generateUuidV4(),
    password: randomHex(12),
    clientIp: `10.66.66.${Math.min(254, Math.max(2, index))}/32`,
    createdAt: Date.now(),
  };
}

/** 创建默认多协议自托管服务器配置 */
export function createDefaultHostedServer(
  mode: 'local' | 'remote-vps',
  publicHost = '127.0.0.1',
  name?: string,
): HostedServerProfile {
  const defaultProtocols: HostedProtocolSlot[] = [
    {
      protocol: 'vless-reality',
      enabled: true,
      listenPort: 14443,
      sniDomain: 'www.microsoft.com',
      realityPrivateKey: randomBase64(32),
      realityPublicKey: randomBase64(32),
      realityShortId: randomHex(4),
    },
    {
      protocol: 'hysteria2',
      enabled: true,
      listenPort: 14444,
      sniDomain: 'www.bing.com',
      obfsPassword: randomHex(10),
    },
    {
      protocol: 'shadowsocks-2022',
      enabled: true,
      listenPort: 18388,
      ssMethod: '2022-blake3-aes-128-gcm',
      ssServerKey: randomBase64(16),
    },
    {
      protocol: 'trojan',
      enabled: false,
      listenPort: 14445,
      sniDomain: 'www.apple.com',
    },
    {
      protocol: 'tuic',
      enabled: false,
      listenPort: 14446,
      sniDomain: 'www.cloudflare.com',
    },
    {
      protocol: 'anytls',
      enabled: false,
      listenPort: 14447,
      sniDomain: 'www.icloud.com',
    },
    {
      protocol: 'wireguard',
      enabled: false,
      listenPort: 51820,
      wgPrivateKey: randomBase64(32),
      wgPublicKey: randomBase64(32),
      wgSubnet: '10.66.66.1/24',
    },
    {
      protocol: 'amneziawg',
      enabled: false,
      listenPort: 51821,
      wgPrivateKey: randomBase64(32),
      wgPublicKey: randomBase64(32),
      wgSubnet: '10.66.67.1/24',
      amnezia: { jc: 4, jmin: 40, jmax: 70, s1: 32, s2: 64, h1: 123456, h2: 234567, h3: 345678, h4: 456789 },
    },
    {
      protocol: 'socks5-http',
      enabled: mode === 'local',
      listenPort: 17890,
    },
  ];

  return {
    id: generateId('srv'),
    name: name || (mode === 'local' ? '本机自托管 VPN 服务器' : '我的自有 VPS 服务器'),
    mode,
    publicHost,
    sshHost: mode === 'remote-vps' ? publicHost : undefined,
    sshPort: 22,
    sshUser: 'root',
    protocols: defaultProtocols,
    users: [createHostedUser('主设备（默认用户）', 2)],
    running: false,
  };
}

/** 编译完整的多协议同机共存服务端配置（sing-box JSON + Docker Compose + 防火墙命令 + 远程部署脚本） */
export function compileHostedServerConfig(server: HostedServerProfile): {
  singBoxServerJson: string;
  dockerComposeYaml: string;
  firewallCommands: string;
  remoteDeployScript: string;
} {
  const activeUsers = server.users.filter((u) => u.enabled);
  const inbounds: Record<string, unknown>[] = [];
  const tcpPorts: number[] = [];
  const udpPorts: number[] = [];

  for (const slot of server.protocols.filter((p) => p.enabled)) {
    const sni = slot.sniDomain || 'www.microsoft.com';
    switch (slot.protocol) {
      case 'vless-reality':
        tcpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'vless',
          tag: `hosted-vless-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          users: activeUsers.map((u) => ({ name: u.name, uuid: u.uuid, flow: 'xtls-rprx-vision' })),
          tls: {
            enabled: true,
            server_name: sni,
            reality: {
              enabled: true,
              handshake: { server: sni, server_port: 443 },
              private_key: slot.realityPrivateKey || '',
              short_id: [slot.realityShortId || '1a2b3c4d'],
            },
          },
        });
        break;
      case 'hysteria2':
        udpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'hysteria2',
          tag: `hosted-hy2-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          users: activeUsers.map((u) => ({ name: u.name, password: u.password })),
          ...(slot.obfsPassword
            ? { obfs: { type: 'salamander', password: slot.obfsPassword } }
            : {}),
          tls: {
            enabled: true,
            server_name: sni,
            certificate_path: '/etc/omnivpn-server/server.crt',
            key_path: '/etc/omnivpn-server/server.key',
          },
        });
        break;
      case 'shadowsocks-2022':
        tcpPorts.push(slot.listenPort);
        udpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'shadowsocks',
          tag: `hosted-ss-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          method: slot.ssMethod || '2022-blake3-aes-128-gcm',
          password: slot.ssServerKey || randomBase64(16),
          users: activeUsers.map((u) => ({
            name: u.name,
            password: encodeBase64(u.password.slice(0, 16).padEnd(16, '0')),
          })),
        });
        break;
      case 'trojan':
        tcpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'trojan',
          tag: `hosted-trojan-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          users: activeUsers.map((u) => ({ name: u.name, password: u.password })),
          tls: {
            enabled: true,
            server_name: sni,
            certificate_path: '/etc/omnivpn-server/server.crt',
            key_path: '/etc/omnivpn-server/server.key',
          },
        });
        break;
      case 'tuic':
        udpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'tuic',
          tag: `hosted-tuic-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          users: activeUsers.map((u) => ({ name: u.name, uuid: u.uuid, password: u.password })),
          congestion_control: 'bbr',
          tls: {
            enabled: true,
            server_name: sni,
            alpn: ['h3'],
            certificate_path: '/etc/omnivpn-server/server.crt',
            key_path: '/etc/omnivpn-server/server.key',
          },
        });
        break;
      case 'anytls':
        tcpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'anytls',
          tag: `hosted-anytls-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          users: activeUsers.map((u) => ({ name: u.name, password: u.password })),
          tls: {
            enabled: true,
            server_name: sni,
            certificate_path: '/etc/omnivpn-server/server.crt',
            key_path: '/etc/omnivpn-server/server.key',
          },
        });
        break;
      case 'socks5-http':
        tcpPorts.push(slot.listenPort);
        inbounds.push({
          type: 'mixed',
          tag: `hosted-mixed-${slot.listenPort}`,
          listen: '::',
          listen_port: slot.listenPort,
          ...(activeUsers.length > 0
            ? { users: activeUsers.map((u) => ({ username: u.name, password: u.password })) }
            : {}),
        });
        break;
      case 'wireguard':
      case 'amneziawg':
        udpPorts.push(slot.listenPort);
        break;
    }
  }

  const singBoxConfig = {
    log: { level: 'info', timestamp: true },
    inbounds,
    outbounds: [{ type: 'direct', tag: 'direct' }],
  };
  const singBoxServerJson = JSON.stringify(singBoxConfig, null, 2);

  const portMappings = [
    ...Array.from(new Set(tcpPorts)).map((p) => `      - "${p}:${p}/tcp"`),
    ...Array.from(new Set(udpPorts)).map((p) => `      - "${p}:${p}/udp"`),
  ].join('\n');

  const dockerComposeYaml = `services:
  omnivpn-server:
    image: ghcr.io/sagernet/sing-box:latest
    container_name: omnivpn-hosted-server
    restart: unless-stopped
    command: ["run", "-c", "/etc/omnivpn-server/config.json"]
    ports:
${portMappings || '      - "14443:14443/tcp"'}
    volumes:
      - ./config.json:/etc/omnivpn-server/config.json:ro
      - ./certs:/etc/omnivpn-server:ro
`;

  const ufwLines = [
    ...Array.from(new Set(tcpPorts)).map((p) => `ufw allow ${p}/tcp`),
    ...Array.from(new Set(udpPorts)).map((p) => `ufw allow ${p}/udp`),
  ];
  const firewallCommands = ufwLines.length > 0 ? ufwLines.join(' && ') : 'echo "无须额外开放端口"';

  const remoteDeployScript = `#!/usr/bin/env bash
set -euo pipefail
mkdir -p /etc/omnivpn-server
echo "[OmniVPN 自托管] 正在安装/更新 sing-box 服务端与生成自签 TLS 证书..."
bash -c "$(curl -fsSL https://sing-box.app/deb-install.sh)" || true
if [ ! -f /etc/omnivpn-server/server.crt ]; then
  openssl req -x509 -nodes -newkey ec:<(openssl ecparam -name prime256v1) \\
    -keyout /etc/omnivpn-server/server.key \\
    -out /etc/omnivpn-server/server.crt \\
    -subj "/CN=www.bing.com" -days 3650 2>/dev/null
fi
cat > /etc/omnivpn-server/config.json <<'OMNI_EOF'
${singBoxServerJson}
OMNI_EOF
cat > /etc/systemd/system/omnivpn-server.service <<'SVC_EOF'
[Unit]
Description=OmniVPN Self-Hosted Multi-Protocol Server
After=network-online.target

[Service]
ExecStart=/usr/bin/sing-box run -c /etc/omnivpn-server/config.json
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
SVC_EOF
systemctl daemon-reload
systemctl enable --now omnivpn-server
systemctl restart omnivpn-server
echo "[OmniVPN 自托管] 多协议服务端已启动并热更新成功！"
`;

  return { singBoxServerJson, dockerComposeYaml, firewallCommands, remoteDeployScript };
}

/** 为自托管服务器中的指定用户生成全协议客户端连接 URI 与 Base64 私有订阅 */
export function generateClientUrisForUser(server: HostedServerProfile, user: HostedUser): {
  uris: string[];
  base64Sub: string;
} {
  const host = server.publicHost || '127.0.0.1';
  const uris: string[] = [];

  for (const slot of server.protocols.filter((p) => p.enabled)) {
    const label = encodeURIComponent(`${server.name}-${slot.protocol}-${user.name}`);
    const sni = slot.sniDomain || 'www.microsoft.com';
    switch (slot.protocol) {
      case 'vless-reality':
        uris.push(
          `vless://${user.uuid}@${host}:${slot.listenPort}?encryption=none&flow=xtls-rprx-vision&security=reality&sni=${sni}&fp=chrome&pbk=${encodeURIComponent(slot.realityPublicKey || '')}&sid=${slot.realityShortId || '1a2b3c4d'}&type=tcp#${label}`,
        );
        break;
      case 'hysteria2':
        uris.push(
          `hy2://${encodeURIComponent(user.password)}@${host}:${slot.listenPort}?sni=${sni}&insecure=1${slot.obfsPassword ? `&obfs=salamander&obfs-password=${encodeURIComponent(slot.obfsPassword)}` : ''}#${label}`,
        );
        break;
      case 'shadowsocks-2022': {
        const userKey = encodeBase64(user.password.slice(0, 16).padEnd(16, '0'));
        const combinedPass = slot.ssServerKey ? `${slot.ssServerKey}:${userKey}` : userKey;
        const cred = encodeBase64(`${slot.ssMethod || '2022-blake3-aes-128-gcm'}:${combinedPass}`);
        uris.push(`ss://${cred}@${host}:${slot.listenPort}#${label}`);
        break;
      }
      case 'trojan':
        uris.push(`trojan://${encodeURIComponent(user.password)}@${host}:${slot.listenPort}?sni=${sni}&allowInsecure=1#${label}`);
        break;
      case 'tuic':
        uris.push(`tuic://${user.uuid}:${encodeURIComponent(user.password)}@${host}:${slot.listenPort}?sni=${sni}&alpn=h3&congestion_control=bbr&allow_insecure=1#${label}`);
        break;
      case 'anytls':
        uris.push(`anytls://${encodeURIComponent(user.password)}@${host}:${slot.listenPort}?sni=${sni}&insecure=1#${label}`);
        break;
      case 'wireguard':
        uris.push(
          `wireguard://${encodeURIComponent(slot.wgPrivateKey || '')}@${host}:${slot.listenPort}?publickey=${encodeURIComponent(slot.wgPublicKey || '')}&address=${encodeURIComponent(user.clientIp || '10.66.66.2/32')}&mtu=1280#${label}`,
        );
        break;
      case 'amneziawg': {
        const a = slot.amnezia || { jc: 4, jmin: 40, jmax: 70, s1: 32, s2: 64, h1: 123456, h2: 234567, h3: 345678, h4: 456789 };
        uris.push(
          `amneziawg://${encodeURIComponent(slot.wgPrivateKey || '')}@${host}:${slot.listenPort}?publickey=${encodeURIComponent(slot.wgPublicKey || '')}&address=${encodeURIComponent(user.clientIp || '10.66.67.2/32')}&jc=${a.jc}&jmin=${a.jmin}&jmax=${a.jmax}&s1=${a.s1}&s2=${a.s2}&h1=${a.h1}&h2=${a.h2}&h3=${a.h3}&h4=${a.h4}#${label}`,
        );
        break;
      }
      case 'socks5-http':
        uris.push(`socks5://${encodeURIComponent(user.name)}:${encodeURIComponent(user.password)}@${host}:${slot.listenPort}#${label}`);
        break;
    }
  }

  return {
    uris,
    base64Sub: encodeBase64(uris.join('\n')),
  };
}
