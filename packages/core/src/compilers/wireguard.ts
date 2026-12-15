/**
 * WireGuard & AmneziaWG (.conf) 原生配置编译器
 */
import type { UnifiedNode } from '../types/index.js';

export function compileWireGuardConf(node: UnifiedNode): string {
  const wg = node.wireguard;
  if (!wg) {
    throw new Error(`节点 ${node.name} 缺少 WireGuard 参数`);
  }

  const lines: string[] = [
    '[Interface]',
    `PrivateKey = ${wg.privateKey}`,
    `Address = ${wg.localAddresses.join(', ')}`,
    `DNS = ${(wg.dns && wg.dns.length ? wg.dns : ['1.1.1.1', '8.8.8.8']).join(', ')}`,
    `MTU = ${wg.mtu || 1280}`,
  ];

  // AmneziaWG 抗 DPI 混淆参数
  if (wg.amnezia) {
    lines.push(
      `Jc = ${wg.amnezia.jc}`,
      `Jmin = ${wg.amnezia.jmin}`,
      `Jmax = ${wg.amnezia.jmax}`,
      `S1 = ${wg.amnezia.s1}`,
      `S2 = ${wg.amnezia.s2}`,
      `H1 = ${wg.amnezia.h1}`,
      `H2 = ${wg.amnezia.h2}`,
      `H3 = ${wg.amnezia.h3}`,
      `H4 = ${wg.amnezia.h4}`,
    );
  }

  lines.push(
    '',
    '[Peer]',
    `PublicKey = ${wg.peerPublicKey}`,
    ...(wg.presharedKey ? [`PresharedKey = ${wg.presharedKey}`] : []),
    `Endpoint = ${node.server}:${node.port}`,
    `AllowedIPs = ${(wg.allowedIPs && wg.allowedIPs.length ? wg.allowedIPs : ['0.0.0.0/0', '::/0']).join(', ')}`,
    'PersistentKeepalive = 25',
  );

  return lines.join('\n') + '\n';
}
