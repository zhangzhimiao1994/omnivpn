/**
 * 一键 SSH 自建 VPS 抗封锁节点部署脚本生成器
 * 融合 AmneziaVPN 与 Outline 体验：支持 VLESS-XTLS-Vision-Reality / Hysteria2 / AmneziaWG / Outline-SS / TUIC
 */
import type { VpsDeployConfig } from '../types/index.js';

function sanitizeDomain(domain: string, fallback: string): string {
  const cleaned = domain.trim().replace(/[^a-zA-Z0-9.-]/g, '');
  return cleaned || fallback;
}

function sanitizeRemark(remark: string, fallback: string): string {
  const cleaned = remark.trim().replace(/['"`$\\]/g, '');
  return cleaned || fallback;
}

/** 生成幂等安全的 Ubuntu/Debian 自动化部署 Bash 脚本 */
export function generateVpsDeployScript(config: VpsDeployConfig): string {
  const port = config.listenPort || 443;
  const sni = sanitizeDomain(config.sniDomain || 'www.microsoft.com', 'www.microsoft.com');
  const remark = sanitizeRemark(config.nodeRemark || `OmniVPS-${config.protocol}`, `OmniVPS-${config.protocol}`);

  const commonHeader = `#!/usr/bin/env bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
echo "[OmniVPN] 正在检测系统环境与安装基础依赖..."
apt-get update -y >/dev/null 2>&1 || true
apt-get install -y curl openssl jq uuid-runtime >/dev/null 2>&1 || true
PUBLIC_IP=$(curl -4 -fsSL https://api.ipify.org || hostname -I | awk '{print $1}')
echo "[OmniVPN] 检测到服务器公网 IP: \${PUBLIC_IP}"
`;

  switch (config.protocol) {
    case 'vless-reality':
      return `${commonHeader}
echo "[OmniVPN] 正在安装 sing-box 内核并生成 VLESS + XTLS-Vision + Reality 配置..."
bash -c "$(curl -fsSL https://sing-box.app/deb-install.sh)" || true
KEYS=$(sing-box generate reality-keypair)
PRIV_KEY=$(echo "$KEYS" | awk '/PrivateKey/{print $2}')
PUB_KEY=$(echo "$KEYS" | awk '/PublicKey/{print $2}')
SHORT_ID=$(openssl rand -hex 4)
UUID=$(uuidgen)
mkdir -p /etc/sing-box
cat > /etc/sing-box/config.json <<EOF
{
  "log": { "level": "info" },
  "inbounds": [{
    "type": "vless",
    "tag": "vless-in",
    "listen": "::",
    "listen_port": ${port},
    "users": [{ "uuid": "\${UUID}", "flow": "xtls-rprx-vision" }],
    "tls": {
      "enabled": true,
      "server_name": "${sni}",
      "reality": {
        "enabled": true,
        "handshake": { "server": "${sni}", "server_port": 443 },
        "private_key": "\${PRIV_KEY}",
        "short_id": ["\${SHORT_ID}"]
      }
    }
  }],
  "outbounds": [{ "type": "direct" }]
}
EOF
systemctl enable --now sing-box
systemctl restart sing-box
echo "OMNIVPN_RESULT_BEGIN"
echo "vless://\${UUID}@\${PUBLIC_IP}:${port}?encryption=none&flow=xtls-rprx-vision&security=reality&sni=${sni}&fp=chrome&pbk=\${PUB_KEY}&sid=\${SHORT_ID}&type=tcp#${remark}"
echo "OMNIVPN_RESULT_END"
`;

    case 'hysteria2':
      return `${commonHeader}
echo "[OmniVPN] 正在安装 Hysteria2 服务端并生成 Salamander 混淆..."
bash <(curl -fsSL https://get.hy2.sh/) >/dev/null
PASS=$(openssl rand -hex 12)
OBFS_PASS=$(openssl rand -hex 10)
mkdir -p /etc/hysteria
openssl req -x509 -nodes -newkey ec:<(openssl ecparam -name prime256v1) -keyout /etc/hysteria/server.key -out /etc/hysteria/server.crt -subj "/CN=${sni}" -days 3650 2>/dev/null
cat > /etc/hysteria/config.yaml <<EOF
listen: :${port}
tls:
  cert: /etc/hysteria/server.crt
  key: /etc/hysteria/server.key
auth:
  type: password
  password: \${PASS}
obfs:
  type: salamander
  salamander:
    password: \${OBFS_PASS}
masquerade:
  type: proxy
  proxy:
    url: https://${sni}/
    rewriteHost: true
EOF
systemctl enable --now hysteria-server
systemctl restart hysteria-server
echo "OMNIVPN_RESULT_BEGIN"
echo "hy2://\${PASS}@\${PUBLIC_IP}:${port}?sni=${sni}&insecure=1&obfs=salamander&obfs-password=\${OBFS_PASS}#${remark}"
echo "OMNIVPN_RESULT_END"
`;

    case 'amneziawg':
      return `${commonHeader}
echo "[OmniVPN] 正在部署抗 DPI AmneziaWG 服务端..."
apt-get install -y wireguard-tools >/dev/null 2>&1 || true
SRV_PRIV=$(wg genkey)
SRV_PUB=$(echo "$SRV_PRIV" | wg pubkey)
CLI_PRIV=$(wg genkey)
CLI_PUB=$(echo "$CLI_PRIV" | wg pubkey)
JC=4; JMIN=40; JMAX=70; S1=32; S2=64; H1=123456; H2=234567; H3=345678; H4=456789
mkdir -p /etc/amnezia/amneziawg
cat > /etc/amnezia/amneziawg/awg0.conf <<EOF
[Interface]
PrivateKey = \${SRV_PRIV}
Address = 10.66.66.1/24
ListenPort = ${port}
Jc = \${JC}
Jmin = \${JMIN}
Jmax = \${JMAX}
S1 = \${S1}
S2 = \${S2}
H1 = \${H1}
H2 = \${H2}
H3 = \${H3}
H4 = \${H4}

[Peer]
PublicKey = \${CLI_PUB}
AllowedIPs = 10.66.66.2/32
EOF
echo "OMNIVPN_RESULT_BEGIN"
echo "amneziawg://\${CLI_PRIV}@\${PUBLIC_IP}:${port}?publickey=\${SRV_PUB}&address=10.66.66.2/32&mtu=1280&jc=\${JC}&jmin=\${JMIN}&jmax=\${JMAX}&s1=\${S1}&s2=\${S2}&h1=\${H1}&h2=\${H2}&h3=\${H3}&h4=\${H4}#${remark}"
echo "OMNIVPN_RESULT_END"
`;

    case 'outline-ss':
      return `${commonHeader}
echo "[OmniVPN] 正在部署 Shadowsocks-2022 (Outline 兼容) 服务端..."
bash -c "$(curl -fsSL https://sing-box.app/deb-install.sh)" || true
SS_PASS=$(openssl rand -base64 16)
mkdir -p /etc/sing-box
cat > /etc/sing-box/config.json <<EOF
{
  "inbounds": [{
    "type": "shadowsocks",
    "listen": "::",
    "listen_port": ${port},
    "method": "2022-blake3-aes-128-gcm",
    "password": "\${SS_PASS}"
  }],
  "outbounds": [{ "type": "direct" }]
}
EOF
systemctl enable --now sing-box
systemctl restart sing-box
CRED_B64=$(printf "2022-blake3-aes-128-gcm:\${SS_PASS}" | base64 -w0)
echo "OMNIVPN_RESULT_BEGIN"
echo "ss://\${CRED_B64}@\${PUBLIC_IP}:${port}#${remark}"
echo "OMNIVPN_RESULT_END"
`;

    case 'tuic':
      return `${commonHeader}
echo "[OmniVPN] 正在部署 TUIC v5 服务端..."
bash -c "$(curl -fsSL https://sing-box.app/deb-install.sh)" || true
UUID=$(uuidgen)
PASS=$(openssl rand -hex 10)
mkdir -p /etc/sing-box
openssl req -x509 -nodes -newkey ec:<(openssl ecparam -name prime256v1) -keyout /etc/sing-box/tuic.key -out /etc/sing-box/tuic.crt -subj "/CN=${sni}" -days 3650 2>/dev/null
cat > /etc/sing-box/config.json <<EOF
{
  "inbounds": [{
    "type": "tuic",
    "listen": "::",
    "listen_port": ${port},
    "users": [{ "uuid": "\${UUID}", "password": "\${PASS}" }],
    "congestion_control": "bbr",
    "tls": {
      "enabled": true,
      "server_name": "${sni}",
      "alpn": ["h3"],
      "certificate_path": "/etc/sing-box/tuic.crt",
      "key_path": "/etc/sing-box/tuic.key"
    }
  }],
  "outbounds": [{ "type": "direct" }]
}
EOF
systemctl enable --now sing-box
systemctl restart sing-box
echo "OMNIVPN_RESULT_BEGIN"
echo "tuic://\${UUID}:\${PASS}@\${PUBLIC_IP}:${port}?sni=${sni}&alpn=h3&congestion_control=bbr&allow_insecure=1#${remark}"
echo "OMNIVPN_RESULT_END"
`;
  }
}

/** 从 SSH 执行标准输出中提取部署好的节点 URI */
export function extractDeployedUri(stdout: string): string | null {
  const match = stdout.match(/OMNIVPN_RESULT_BEGIN\s+([\s\S]*?)\s+OMNIVPN_RESULT_END/);
  if (!match) return null;
  const line = match[1].trim().split(/\r?\n/).find((l) => l.includes('://'));
  return line ? line.trim() : null;
}
