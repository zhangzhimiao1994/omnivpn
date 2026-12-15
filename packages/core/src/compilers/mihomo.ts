/**
 * Mihomo (Clash Meta) YAML 全功能配置编译器
 * 支持：SS/SSR/VMess/VLESS Reality/Trojan/Hysteria2/TUIC/AnyTLS/WireGuard/Mieru/SSH、
 * 链式代理 (dialer-proxy)、策略组、TUN/Fake-IP 与规则分流
 */
import yaml from 'js-yaml';
import type {
  AppSettings,
  ChainProxyConfig,
  ProxyGroupConfig,
  RoutingRule,
  ScenarioProfile,
  UnifiedNode,
} from '../types/index.js';

function compileMihomoProxy(node: UnifiedNode, dialerProxyName?: string): Record<string, unknown> | null {
  const base: Record<string, unknown> = {
    name: node.id,
    server: node.server,
    port: node.port,
    udp: node.udp ?? true,
  };
  if (dialerProxyName) {
    base['dialer-proxy'] = dialerProxyName;
  }

  switch (node.protocol) {
    case 'shadowsocks':
      return {
        ...base,
        type: 'ss',
        cipher: node.method || 'aes-256-gcm',
        password: node.password || '',
      };
    case 'shadowsocksr':
      return {
        ...base,
        type: 'ssr',
        cipher: node.method || 'aes-256-cfb',
        password: node.password || '',
        protocol: node.ssr?.protocol || 'origin',
        'protocol-param': node.ssr?.protocolParam || '',
        obfs: node.ssr?.obfs || 'plain',
        'obfs-param': node.ssr?.obfsParam || '',
      };
    case 'vmess':
      return {
        ...base,
        type: 'vmess',
        uuid: node.uuid || '',
        alterId: node.alterId ?? 0,
        cipher: node.method || 'auto',
        tls: Boolean(node.tls?.enabled),
        servername: node.tls?.sni,
        'skip-cert-verify': Boolean(node.tls?.insecure),
        network: node.transport?.type || 'tcp',
      };
    case 'vless':
      return {
        ...base,
        type: 'vless',
        uuid: node.uuid || '',
        ...(node.flow ? { flow: node.flow } : {}),
        tls: Boolean(node.tls?.enabled),
        servername: node.tls?.sni,
        'client-fingerprint': node.tls?.fingerprint || 'chrome',
        network: node.transport?.type || 'tcp',
        ...(node.tls?.reality
          ? {
              'reality-opts': {
                'public-key': node.tls.reality.publicKey,
                'short-id': node.tls.reality.shortId || '',
              },
            }
          : {}),
      };
    case 'trojan':
      return {
        ...base,
        type: 'trojan',
        password: node.password || '',
        sni: node.tls?.sni || node.server,
        'skip-cert-verify': Boolean(node.tls?.insecure),
      };
    case 'hysteria2':
      return {
        ...base,
        type: 'hysteria2',
        password: node.password || '',
        sni: node.tls?.sni || node.server,
        'skip-cert-verify': Boolean(node.tls?.insecure),
        ...(node.hysteria?.obfs ? { obfs: node.hysteria.obfs, 'obfs-password': node.hysteria.obfsPassword || '' } : {}),
        ...(node.hysteria?.ports ? { ports: node.hysteria.ports } : {}),
      };
    case 'tuic':
      return {
        ...base,
        type: 'tuic',
        uuid: node.uuid || '',
        password: node.password || '',
        sni: node.tls?.sni || node.server,
        'congestion-controller': node.tuic?.congestionControl || 'bbr',
        'udp-relay-mode': node.tuic?.udpRelayMode || 'native',
      };
    case 'anytls':
      return {
        ...base,
        type: 'anytls',
        password: node.password || '',
        sni: node.tls?.sni || node.server,
        'client-fingerprint': node.tls?.fingerprint || 'chrome',
      };
    case 'wireguard':
    case 'amneziawg':
      return {
        ...base,
        type: 'wireguard',
        ip: node.wireguard?.localAddresses[0]?.split('/')[0] || '10.0.0.2',
        'private-key': node.wireguard?.privateKey || '',
        'public-key': node.wireguard?.peerPublicKey || '',
        mtu: node.wireguard?.mtu || 1280,
      };
    case 'mieru':
      return {
        ...base,
        type: 'mieru',
        username: node.username || '',
        password: node.password || '',
        transport: node.mieru?.transport || 'TCP',
        multiplexing: node.mieru?.multiplexing || 'MULTIPLEXING_LOW',
      };
    case 'ssh':
      return {
        ...base,
        type: 'ssh',
        username: node.username || 'root',
        ...(node.password ? { password: node.password } : {}),
        ...(node.ssh?.privateKey ? { 'private-key': node.ssh.privateKey } : {}),
      };
    case 'socks5':
      return { ...base, type: 'socks5', username: node.username, password: node.password };
    case 'http':
      return { ...base, type: 'http', username: node.username, password: node.password, tls: Boolean(node.tls?.enabled) };
    default:
      return null;
  }
}

export function compileMihomoConfig(params: {
  nodes: UnifiedNode[];
  activeNodeId?: string;
  proxyGroups?: ProxyGroupConfig[];
  chains: ChainProxyConfig[];
  activeChainId?: string;
  rules: RoutingRule[];
  scenarios: ScenarioProfile[];
  settings: AppSettings;
}): string {
  const { nodes, activeNodeId, proxyGroups = [], chains, activeChainId, rules, scenarios, settings } = params;

  const dialerMap = new Map<string, string>();
  const activeChain = chains.find((c) => c.id === activeChainId && c.enabled && c.hopNodeIds.length >= 2);
  if (activeChain) {
    for (let i = 1; i < activeChain.hopNodeIds.length; i++) {
      dialerMap.set(activeChain.hopNodeIds[i], activeChain.hopNodeIds[i - 1]);
    }
  }

  const proxies: Record<string, unknown>[] = [];
  const proxyNames: string[] = [];
  for (const node of nodes) {
    const p = compileMihomoProxy(node, dialerMap.get(node.id));
    if (p) {
      proxies.push(p);
      proxyNames.push(node.id);
    }
  }

  const selectedFirst = activeChain
    ? activeChain.hopNodeIds[activeChain.hopNodeIds.length - 1]
    : activeNodeId && proxyNames.includes(activeNodeId)
      ? activeNodeId
      : proxyNames[0];

  const orderedNames = selectedFirst
    ? [selectedFirst, ...proxyNames.filter((n) => n !== selectedFirst)]
    : proxyNames;

  const compiledRules: string[] = [];
  for (const r of rules.filter((x) => x.enabled)) {
    if (r.type === 'MATCH') continue;
    compiledRules.push(`${r.type},${r.value},${r.target}`);
  }
  for (const sc of scenarios.filter((s) => s.enabled)) {
    if (sc.id === 'adblock' && !settings.adblockEnabled) continue;
    const target =
      sc.strategy === 'reject'
        ? 'REJECT'
        : sc.strategy === 'direct'
          ? 'DIRECT'
          : sc.targetNodeId && proxyNames.includes(sc.targetNodeId)
            ? sc.targetNodeId
            : 'PROXY';
    for (const r of sc.rules) {
      compiledRules.push(`${r.type},${r.value},${target}`);
    }
  }
  compiledRules.push(`MATCH,${settings.proxyMode === 'direct' ? 'DIRECT' : 'PROXY'}`);

  const customGroups = proxyGroups
    .map((g) => {
      const members = g.nodeIds.filter((id) => proxyNames.includes(id));
      if (members.length === 0) return null;
      return {
        name: g.name,
        type: g.type,
        proxies: members,
        ...(g.type !== 'select'
          ? {
              url: g.url || settings.connectivityTestUrl || 'https://www.gstatic.com/generate_204',
              interval: g.intervalSec || 60,
              ...(g.toleranceMs ? { tolerance: g.toleranceMs } : {}),
            }
          : {}),
      };
    })
    .filter(Boolean);

  const doc = {
    'mixed-port': settings.mixedPort,
    'allow-lan': settings.allowLan,
    ...(settings.lanAuth?.enabled && settings.lanAuth.username
      ? { authentication: [`${settings.lanAuth.username}:${settings.lanAuth.password}`] }
      : {}),
    mode: settings.proxyMode,
    'log-level': 'info',
    'external-controller': `127.0.0.1:${settings.apiPort}`,
    ipv6: settings.ipv6,
    sniffer: { enable: settings.sniffing ?? true, sniffing: ['TLS', 'HTTP', 'QUIC'] },
    ...(Object.keys(settings.customHosts || {}).length > 0 ? { hosts: settings.customHosts } : {}),
    tun: {
      enable: settings.tunMode,
      stack: settings.tunStack || 'mixed',
      mtu: settings.tunMtu || 9000,
      'auto-route': true,
      'strict-route': settings.strictRoute ?? true,
      'auto-detect-interface': true,
      'dns-hijack': ['any:53'],
    },
    dns: {
      enable: true,
      'enhanced-mode': settings.fakeIp ? 'fake-ip' : 'redir-host',
      'fake-ip-range': settings.fakeIpRange || '198.18.0.1/16',
      nameserver: [settings.domesticDns || 'https://223.5.5.5/dns-query'],
      fallback: [settings.remoteDns || 'https://1.1.1.1/dns-query'],
    },
    proxies,
    'proxy-groups': [
      {
        name: 'PROXY',
        type: 'select',
        proxies: ['AUTO-BEST', ...proxyGroups.map((g) => g.name), ...orderedNames, 'DIRECT'],
      },
      {
        name: 'AUTO-BEST',
        type: 'url-test',
        proxies: orderedNames.length ? orderedNames : ['DIRECT'],
        url: settings.connectivityTestUrl || 'https://www.gstatic.com/generate_204',
        interval: settings.failover.checkIntervalSec || 60,
      },
      ...customGroups,
    ],
    rules: compiledRules,
  };

  return yaml.dump(doc, { lineWidth: 120, noRefs: true });
}
