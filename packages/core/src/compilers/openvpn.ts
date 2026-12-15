/**
 * OpenVPN (.ovpn) 配置编译器
 */
import type { UnifiedNode } from '../types/index.js';

export function compileOpenVpnConf(node: UnifiedNode): string {
  const ovpn = node.openvpn;
  if (!ovpn) {
    throw new Error(`节点 ${node.name} 缺少 OpenVPN 参数`);
  }
  if (ovpn.rawConfig && ovpn.rawConfig.trim().length > 0) {
    return ovpn.rawConfig.trim() + '\n';
  }

  const lines: string[] = [
    'client',
    'dev tun',
    `proto ${ovpn.proto || 'udp'}`,
    `remote ${node.server} ${node.port}`,
    'resolv-retry infinite',
    'nobind',
    'persist-key',
    'persist-tun',
    `cipher ${ovpn.cipher || 'AES-256-GCM'}`,
    `auth ${ovpn.auth || 'SHA256'}`,
    'verb 3',
  ];

  if (ovpn.ca) lines.push('<ca>', ovpn.ca, '</ca>');
  if (ovpn.cert) lines.push('<cert>', ovpn.cert, '</cert>');
  if (ovpn.key) lines.push('<key>', ovpn.key, '</key>');
  if (ovpn.tlsAuth) lines.push('<tls-auth>', ovpn.tlsAuth, '</tls-auth>');
  if (ovpn.tlsCrypt) lines.push('<tls-crypt>', ovpn.tlsCrypt, '</tls-crypt>');

  return lines.join('\n') + '\n';
}
