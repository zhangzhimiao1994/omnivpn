/**
 * Xray-core JSON 配置编译器
 * 深度支持 VLESS XTLS-Vision-Reality、VMess、Trojan、Shadowsocks、链式代理 (dialerProxy) 与分流路由
 */
import type {
  AppSettings,
  ChainProxyConfig,
  RoutingRule,
  UnifiedNode,
} from '../types/index.js';

function compileXrayOutbound(node: UnifiedNode, dialerProxyTag?: string): Record<string, unknown> | null {
  const security = node.tls?.reality ? 'reality' : node.tls?.enabled ? 'tls' : 'none';
  const streamSettings: Record<string, unknown> = {
    network: node.transport?.type || 'tcp',
    security,
    ...(security === 'tls'
      ? {
          tlsSettings: {
            serverName: node.tls?.sni || node.server,
            allowInsecure: Boolean(node.tls?.insecure),
            fingerprint: node.tls?.fingerprint || 'chrome',
          },
        }
      : {}),
    ...(security === 'reality' && node.tls?.reality
      ? {
          realitySettings: {
            serverName: node.tls.sni || 'www.microsoft.com',
            fingerprint: node.tls.fingerprint || 'chrome',
            publicKey: node.tls.reality.publicKey,
            shortId: node.tls.reality.shortId || '',
            spiderX: node.tls.reality.spiderX || '/',
          },
        }
      : {}),
    ...(node.transport?.type === 'ws'
      ? { wsSettings: { path: node.transport.path || '/', headers: node.transport.host ? { Host: node.transport.host } : {} } }
      : {}),
    ...(node.transport?.type === 'grpc'
      ? { grpcSettings: { serviceName: node.transport.serviceName || '' } }
      : {}),
    ...(dialerProxyTag ? { sockopt: { dialerProxy: dialerProxyTag } } : {}),
  };

  switch (node.protocol) {
    case 'vless':
      return {
        tag: node.id,
        protocol: 'vless',
        settings: {
          vnext: [
            {
              address: node.server,
              port: node.port,
              users: [
                {
                  id: node.uuid || '',
                  encryption: node.encryption || 'none',
                  ...(node.flow ? { flow: node.flow } : {}),
                },
              ],
            },
          ],
        },
        streamSettings,
      };
    case 'vmess':
      return {
        tag: node.id,
        protocol: 'vmess',
        settings: {
          vnext: [
            {
              address: node.server,
              port: node.port,
              users: [{ id: node.uuid || '', alterId: node.alterId ?? 0, security: node.method || 'auto' }],
            },
          ],
        },
        streamSettings,
      };
    case 'trojan':
      return {
        tag: node.id,
        protocol: 'trojan',
        settings: {
          servers: [{ address: node.server, port: node.port, password: node.password || '' }],
        },
        streamSettings,
      };
    case 'shadowsocks':
      return {
        tag: node.id,
        protocol: 'shadowsocks',
        settings: {
          servers: [
            {
              address: node.server,
              port: node.port,
              method: node.method || 'aes-256-gcm',
              password: node.password || '',
            },
          ],
        },
        ...(dialerProxyTag ? { streamSettings: { sockopt: { dialerProxy: dialerProxyTag } } } : {}),
      };
    case 'socks5':
      return {
        tag: node.id,
        protocol: 'socks',
        settings: {
          servers: [{ address: node.server, port: node.port }],
        },
      };
    default:
      return null;
  }
}

export function compileXrayConfig(params: {
  nodes: UnifiedNode[];
  activeNodeId?: string;
  chains: ChainProxyConfig[];
  activeChainId?: string;
  rules: RoutingRule[];
  settings: AppSettings;
}): string {
  const { nodes, activeNodeId, chains, activeChainId, rules, settings } = params;

  const dialerMap = new Map<string, string>();
  const activeChain = chains.find((c) => c.id === activeChainId && c.enabled && c.hopNodeIds.length >= 2);
  if (activeChain) {
    for (let i = 1; i < activeChain.hopNodeIds.length; i++) {
      dialerMap.set(activeChain.hopNodeIds[i], activeChain.hopNodeIds[i - 1]);
    }
  }

  const targetFirstId = activeChain
    ? activeChain.hopNodeIds[activeChain.hopNodeIds.length - 1]
    : activeNodeId;

  const outbounds: Record<string, unknown>[] = [];
  for (const node of nodes) {
    const ob = compileXrayOutbound(node, dialerMap.get(node.id));
    if (ob) {
      if (node.id === targetFirstId) outbounds.unshift(ob);
      else outbounds.push(ob);
    }
  }

  outbounds.push({
    tag: 'direct',
    protocol: 'freedom',
    ...(settings.tlsFragment?.enabled
      ? {
          settings: {
            fragment: {
              packets: 'tlshello',
              length: settings.tlsFragment.length || '100-200',
              interval: settings.tlsFragment.interval || '10-20',
            },
          },
        }
      : {}),
  });
  outbounds.push({ tag: 'block', protocol: 'blackhole' });

  const routingRules: Record<string, unknown>[] = [];
  for (const r of rules.filter((x) => x.enabled)) {
    const outboundTag = r.target === 'DIRECT' ? 'direct' : r.target === 'REJECT' ? 'block' : targetFirstId || outbounds[0]?.tag || 'direct';
    if (r.type === 'DOMAIN' || r.type === 'DOMAIN-SUFFIX') {
      routingRules.push({ type: 'field', domain: [r.type === 'DOMAIN' ? `full:${r.value}` : `domain:${r.value}`], outboundTag });
    } else if (r.type === 'DOMAIN-KEYWORD') {
      routingRules.push({ type: 'field', domain: [r.value], outboundTag });
    } else if (r.type === 'IP-CIDR') {
      routingRules.push({ type: 'field', ip: [r.value], outboundTag });
    }
  }

  const config = {
    log: { loglevel: 'warning' },
    inbounds: [
      {
        tag: 'socks-in',
        port: settings.mixedPort,
        listen: settings.allowLan ? '0.0.0.0' : '127.0.0.1',
        protocol: 'socks',
        settings: { udp: true },
        sniffing: { enabled: true, destOverride: ['http', 'tls', 'quic'] },
      },
      {
        tag: 'http-in',
        port: settings.mixedPort + 1,
        listen: settings.allowLan ? '0.0.0.0' : '127.0.0.1',
        protocol: 'http',
      },
    ],
    outbounds,
    routing: {
      domainStrategy: 'IPIfNonMatch',
      rules: routingRules,
    },
    dns: {
      hosts: settings.customHosts || {},
      servers: [settings.remoteDns || '1.1.1.1', settings.domesticDns || '223.5.5.5'],
    },
  };

  return JSON.stringify(config, null, 2);
}
