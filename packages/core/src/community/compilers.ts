/**
 * OmniVPN Community Edition 基础编译器（Open-Core 公开实现）
 * 仅提供基础单核 sing-box 编译能力；完整多内核编排（Mihomo / Xray / AmneziaWG / OpenVPN / 侧车插件 / 链式代理）
 * 位于私有核心仓库 omnivpn-pro-core，随官方 GitHub Releases 封装发布。
 */
import type {
  AppSettings,
  ChainProxyConfig,
  CompiledCoreBundle,
  CoreType,
  OverrideScript,
  ProxyGroupConfig,
  RoutingRule,
  ScenarioProfile,
  UnifiedNode,
} from '../types/index.js';
import {
  CHINA_DIRECT_DOMAIN_SUFFIXES,
  CHINA_DIRECT_IP_CIDRS,
} from '../smart/scenarios.js';

export function isPluginProtocol(protocol: UnifiedNode['protocol']): boolean {
  return protocol === 'naive' || protocol === 'juicity' || protocol === 'mieru';
}

export function compileSidecarPlugin(
  node: UnifiedNode,
  localPort: number,
): CompiledCoreBundle['sidecarPlugins'][number] | null {
  if (!isPluginProtocol(node.protocol)) return null;
  return {
    plugin: node.protocol as 'naive' | 'juicity' | 'mieru',
    localPort,
    configContent: JSON.stringify({ notice: 'Sidecar plugin compilation requires OmniVPN Pro Core', node: node.name }),
    args: [],
  };
}

export function compileSingBoxConfig(params: {
  nodes: UnifiedNode[];
  activeNodeId?: string;
  proxyGroups?: ProxyGroupConfig[];
  chains?: ChainProxyConfig[];
  activeChainId?: string;
  rules: RoutingRule[];
  scenarios: ScenarioProfile[];
  settings: AppSettings;
}): string {
  const { nodes, activeNodeId, settings } = params;
  const outbounds: Record<string, unknown>[] = [];
  const tags: string[] = [];

  for (const n of nodes) {
    if (n.protocol === 'vless') {
      tags.push(n.id);
      outbounds.push({
        type: 'vless',
        tag: n.id,
        server: n.server,
        server_port: n.port,
        uuid: n.uuid || '',
        ...(n.flow ? { flow: n.flow } : {}),
        ...(n.tls?.enabled ? { tls: { enabled: true, server_name: n.tls.sni || n.server, insecure: Boolean(n.tls.insecure) } } : {}),
      });
    } else if (n.protocol === 'shadowsocks') {
      tags.push(n.id);
      outbounds.push({
        type: 'shadowsocks',
        tag: n.id,
        server: n.server,
        server_port: n.port,
        method: n.method || 'aes-256-gcm',
        password: n.password || '',
      });
    } else if (n.protocol === 'trojan') {
      tags.push(n.id);
      outbounds.push({
        type: 'trojan',
        tag: n.id,
        server: n.server,
        server_port: n.port,
        password: n.password || '',
        tls: { enabled: true, server_name: n.tls?.sni || n.server },
      });
    } else if (n.protocol === 'vmess') {
      tags.push(n.id);
      outbounds.push({
        type: 'vmess',
        tag: n.id,
        server: n.server,
        server_port: n.port,
        uuid: n.uuid || '',
        security: n.method || 'auto',
      });
    } else if (n.protocol === 'hysteria2') {
      tags.push(n.id);
      outbounds.push({
        type: 'hysteria2',
        tag: n.id,
        server: n.server,
        server_port: n.port,
        password: n.password || '',
        tls: { enabled: true, server_name: n.tls?.sni || n.server },
      });
    }
  }

  const defaultTag = activeNodeId && tags.includes(activeNodeId) ? activeNodeId : tags[0] || 'direct';
  outbounds.unshift({
    type: 'selector',
    tag: 'PROXY',
    outbounds: tags.length > 0 ? [...tags, 'direct'] : ['direct'],
    default: defaultTag,
  });
  outbounds.push({ type: 'direct', tag: 'direct' });

  return JSON.stringify(
    {
      log: { level: 'info', timestamp: true },
      dns: {
        servers: [
          { type: 'udp', tag: 'remote-dns', server: '8.8.8.8', detour: 'PROXY' },
          { type: 'udp', tag: 'local-dns', server: '223.5.5.5' },
        ],
        rules: [{ domain_suffix: CHINA_DIRECT_DOMAIN_SUFFIXES, server: 'local-dns' }],
        final: 'remote-dns',
      },
      inbounds: [
        {
          type: 'mixed',
          tag: 'mixed-in',
          listen: settings.allowLan ? '0.0.0.0' : '127.0.0.1',
          listen_port: settings.mixedPort || 7890,
        },
      ],
      outbounds,
      route: {
        rules: [
          { action: 'sniff', timeout: '300ms' },
          { protocol: 'dns', action: 'hijack-dns' },
          { ip_is_private: true, outbound: 'direct' },
          ...(settings.proxyMode === 'rule'
            ? [
                { domain_suffix: CHINA_DIRECT_DOMAIN_SUFFIXES, outbound: 'direct' },
                { ip_cidr: CHINA_DIRECT_IP_CIDRS, outbound: 'direct' },
              ]
            : []),
        ],
        final:
          settings.proxyMode === 'direct'
            ? 'direct'
            : settings.proxyMode === 'rule' && settings.routingStrategy === 'gfw-proxy'
              ? 'direct'
              : 'PROXY',
        default_domain_resolver: 'local-dns',
      },
      experimental: {
        clash_api: { external_controller: `127.0.0.1:${settings.apiPort || 9090}` },
      },
    },
    null,
    2,
  );
}

export function compileMihomoConfig(): string {
  return '# Mihomo compiler is included in official OmniVPN Pro Releases\nproxies: []\n';
}

export function compileXrayConfig(): string {
  return JSON.stringify({ notice: 'Xray compiler is included in official OmniVPN Pro Releases' }, null, 2);
}

export function compileWireGuardConfig(): string {
  return '# WireGuard / AmneziaWG compiler is included in official OmniVPN Pro Releases\n';
}

export function compileOpenVpnConfig(): string {
  return '# OpenVPN compiler is included in official OmniVPN Pro Releases\n';
}

export function selectOptimalCore(): CoreType {
  return 'sing-box';
}

export function compileRuntimeBundle(params: {
  nodes: UnifiedNode[];
  activeNodeId?: string;
  proxyGroups?: ProxyGroupConfig[];
  chains: ChainProxyConfig[];
  activeChainId?: string;
  rules: RoutingRule[];
  scenarios: ScenarioProfile[];
  settings: AppSettings;
  overrideScripts?: OverrideScript[];
}): CompiledCoreBundle {
  return {
    primaryCore: 'sing-box',
    configFormat: 'json',
    configContent: compileSingBoxConfig(params),
    sidecarPlugins: [],
    warnings: ['当前为 Community 社区核心构建（仅基础 sing-box 单核），完整多内核编排请使用官方 Release'],
  };
}
