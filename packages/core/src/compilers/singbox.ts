/**
 * sing-box 1.11+ 全功能配置编译器
 * 支持：SS/VMess/VLESS Reality/Trojan/Hysteria2/TUIC/AnyTLS/ShadowTLS/WireGuard/SSH/SOCKS5/HTTP、
 * 链式代理 (detour)、TUN 虚拟网卡、分应用代理、国内外 DNS 防污染 + Fake-IP、场景分流与去广告
 */
import type {
  AppSettings,
  ChainProxyConfig,
  ProxyGroupConfig,
  RoutingRule,
  ScenarioProfile,
  UnifiedNode,
} from '../types/index.js';

function compileSingBoxOutbound(
  node: UnifiedNode,
  settings: AppSettings,
  detourTag?: string,
): Record<string, unknown> | null {
  const base: Record<string, unknown> = {
    tag: node.id,
    server: node.server,
    server_port: node.port,
  };
  if (detourTag) {
    base.detour = detourTag;
  }
  if (settings.mux?.enabled && ['vless', 'vmess', 'trojan', 'shadowsocks'].includes(node.protocol)) {
    base.multiplex = {
      enabled: true,
      protocol: settings.mux.protocol || 'h2mux',
      max_connections: settings.mux.maxConnections || 4,
      padding: Boolean(settings.mux.padding),
    };
  }

  const isQuicProtocol =
    node.protocol === 'hysteria' || node.protocol === 'hysteria2' || node.protocol === 'tuic';
  const tlsBlock = node.tls?.enabled
    ? {
        enabled: true,
        server_name: node.tls.sni || node.server,
        insecure: Boolean(node.tls.insecure),
        ...(node.tls.alpn?.length ? { alpn: node.tls.alpn } : {}),
        // QUIC 协议 (Hysteria/Hysteria2/TUIC) 不支持 uTLS，仅对 TCP TLS 协议启用 uTLS
        ...(!isQuicProtocol && (node.tls.fingerprint || node.tls.reality || settings.defaultFingerprint)
          ? { utls: { enabled: true, fingerprint: node.tls.fingerprint || settings.defaultFingerprint || 'chrome' } }
          : {}),
        ...(node.tls.reality
          ? {
              reality: {
                enabled: true,
                public_key: node.tls.reality.publicKey,
                short_id: node.tls.reality.shortId || '',
              },
            }
          : {}),
      }
    : undefined;

  const transportBlock =
    node.transport && node.transport.type !== 'tcp'
      ? {
          type: node.transport.type === 'xhttp' || node.transport.type === 'splithttp' ? 'httpupgrade' : node.transport.type,
          ...(node.transport.path ? { path: node.transport.path } : {}),
          ...(node.transport.host ? { headers: { Host: node.transport.host } } : {}),
          ...(node.transport.serviceName ? { service_name: node.transport.serviceName } : {}),
        }
      : undefined;

  switch (node.protocol) {
    case 'shadowsocks':
      return {
        ...base,
        type: 'shadowsocks',
        method: node.method || 'aes-256-gcm',
        password: node.password || '',
        ...(node.ssPlugin ? { plugin: node.ssPlugin, plugin_opts: node.ssPluginOpts || '' } : {}),
      };
    case 'vmess':
      return {
        ...base,
        type: 'vmess',
        uuid: node.uuid || '',
        security: node.method || 'auto',
        alter_id: node.alterId ?? 0,
        ...(tlsBlock ? { tls: tlsBlock } : {}),
        ...(transportBlock ? { transport: transportBlock } : {}),
      };
    case 'vless':
      return {
        ...base,
        type: 'vless',
        uuid: node.uuid || '',
        ...(node.flow ? { flow: node.flow } : {}),
        ...(tlsBlock ? { tls: tlsBlock } : {}),
        ...(transportBlock ? { transport: transportBlock } : {}),
      };
    case 'trojan':
      return {
        ...base,
        type: 'trojan',
        password: node.password || '',
        tls: tlsBlock || { enabled: true, server_name: node.server },
        ...(transportBlock ? { transport: transportBlock } : {}),
      };
    case 'hysteria':
      return {
        ...base,
        type: 'hysteria',
        auth_str: node.password || '',
        up_mbps: node.hysteria?.upMbps || 50,
        down_mbps: node.hysteria?.downMbps || 200,
        ...(node.hysteria?.obfsPassword ? { obfs: node.hysteria.obfsPassword } : {}),
        tls: tlsBlock || { enabled: true, server_name: node.server },
      };
    case 'hysteria2':
      return {
        ...base,
        type: 'hysteria2',
        password: node.password || '',
        ...(node.hysteria?.upMbps ? { up_mbps: node.hysteria.upMbps } : {}),
        ...(node.hysteria?.downMbps ? { down_mbps: node.hysteria.downMbps } : {}),
        ...(node.hysteria?.obfs
          ? { obfs: { type: node.hysteria.obfs, password: node.hysteria.obfsPassword || '' } }
          : {}),
        tls: tlsBlock || { enabled: true, server_name: node.server },
      };
    case 'tuic':
      return {
        ...base,
        type: 'tuic',
        uuid: node.uuid || '',
        password: node.password || '',
        congestion_control: node.tuic?.congestionControl || 'bbr',
        udp_relay_mode: node.tuic?.udpRelayMode || 'native',
        zero_rtt_handshake: Boolean(node.tuic?.zeroRttHandshake),
        tls: tlsBlock || { enabled: true, server_name: node.server, alpn: ['h3'] },
      };
    case 'anytls':
      return {
        ...base,
        type: 'anytls',
        password: node.password || '',
        idle_session_check_interval: node.anytls?.idleSessionCheckInterval || '30s',
        idle_session_timeout: node.anytls?.idleSessionTimeout || '30s',
        min_idle_session: node.anytls?.minIdleSession ?? 0,
        tls: tlsBlock || { enabled: true, server_name: node.server },
      };
    case 'shadowtls':
      return {
        ...base,
        type: 'shadowtls',
        version: node.shadowtls?.version || 3,
        password: node.password || '',
        tls: tlsBlock || { enabled: true, server_name: node.server },
      };
    case 'wireguard':
    case 'amneziawg':
      return {
        ...base,
        type: 'wireguard',
        local_address: node.wireguard?.localAddresses || ['10.0.0.2/32'],
        private_key: node.wireguard?.privateKey || '',
        peer_public_key: node.wireguard?.peerPublicKey || '',
        ...(node.wireguard?.presharedKey ? { pre_shared_key: node.wireguard.presharedKey } : {}),
        ...(node.wireguard?.reserved ? { reserved: node.wireguard.reserved } : {}),
        mtu: node.wireguard?.mtu || 1280,
      };
    case 'ssh':
      return {
        ...base,
        type: 'ssh',
        user: node.username || 'root',
        ...(node.password ? { password: node.password } : {}),
        ...(node.ssh?.privateKey ? { private_key: node.ssh.privateKey } : {}),
      };
    case 'socks5':
      return {
        ...base,
        type: 'socks',
        version: '5',
        ...(node.username ? { username: node.username, password: node.password || '' } : {}),
      };
    case 'http':
      return {
        ...base,
        type: 'http',
        ...(node.username ? { username: node.username, password: node.password || '' } : {}),
        ...(tlsBlock ? { tls: tlsBlock } : {}),
      };
    default:
      return null;
  }
}

export function compileSingBoxConfig(params: {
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
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // 计算每个节点是否作为链式代理中的后继跳点（需要配置 detour）
  const detourMap = new Map<string, string>();
  const activeChain = chains.find((c) => c.id === activeChainId && c.enabled && c.hopNodeIds.length >= 2);
  if (activeChain) {
    for (let i = 1; i < activeChain.hopNodeIds.length; i++) {
      detourMap.set(activeChain.hopNodeIds[i], activeChain.hopNodeIds[i - 1]);
    }
  }

  const outbounds: Record<string, unknown>[] = [];
  const validNodeTags: string[] = [];

  for (const node of nodes) {
    const ob = compileSingBoxOutbound(node, settings, detourMap.get(node.id));
    if (ob) {
      outbounds.push(ob);
      validNodeTags.push(node.id);
    }
  }

  // 编译自定义策略组
  const customGroupTags: string[] = [];
  for (const grp of proxyGroups) {
    const members = grp.nodeIds.filter((id) => validNodeTags.includes(id));
    if (members.length === 0) continue;
    customGroupTags.push(grp.name);
    if (grp.type === 'url-test' || grp.type === 'fallback') {
      outbounds.unshift({
        type: 'urltest',
        tag: grp.name,
        outbounds: members,
        url: grp.url || settings.connectivityTestUrl || 'https://www.gstatic.com/generate_204',
        interval: `${grp.intervalSec || 60}s`,
        tolerance: grp.toleranceMs || 50,
      });
    } else {
      outbounds.unshift({
        type: 'selector',
        tag: grp.name,
        outbounds: members,
        default: members[0],
      });
    }
  }

  const defaultProxyTag = activeChain
    ? activeChain.hopNodeIds[activeChain.hopNodeIds.length - 1]
    : activeNodeId && nodeMap.has(activeNodeId)
      ? activeNodeId
      : validNodeTags[0] || 'direct';

  // 智能自动优选组 + 主选择器
  if (validNodeTags.length > 0) {
    outbounds.unshift(
      {
        type: 'selector',
        tag: 'PROXY',
        outbounds: ['AUTO-BEST', ...customGroupTags, ...validNodeTags, 'direct'],
        default: validNodeTags.includes(defaultProxyTag) ? defaultProxyTag : 'AUTO-BEST',
      },
      {
        type: 'urltest',
        tag: 'AUTO-BEST',
        outbounds: validNodeTags,
        url: settings.connectivityTestUrl || 'https://www.gstatic.com/generate_204',
        interval: `${settings.failover.checkIntervalSec || 60}s`,
        tolerance: 50,
      },
    );
  } else {
    outbounds.unshift({ type: 'selector', tag: 'PROXY', outbounds: ['direct'] });
  }

  outbounds.push({ type: 'direct', tag: 'direct' });

  // 入站配置（Mixed + 可选 TUN 虚拟网卡，适配 sing-box 1.12–1.14+ 规范）
  const mixedInbound: Record<string, unknown> = {
    type: 'mixed',
    tag: 'mixed-in',
    listen: settings.allowLan ? '0.0.0.0' : '127.0.0.1',
    listen_port: settings.mixedPort,
  };
  if (settings.lanAuth?.enabled && settings.lanAuth.username) {
    mixedInbound.users = [{ username: settings.lanAuth.username, password: settings.lanAuth.password }];
  }
  const inbounds: Record<string, unknown>[] = [mixedInbound];

  if (settings.tunMode) {
    const tunInbound: Record<string, unknown> = {
      type: 'tun',
      tag: 'tun-in',
      interface_name: 'omnivpn-tun0',
      address: settings.ipv6 ? ['172.19.0.1/30', 'fdfe:dcba:9876::1/126'] : ['172.19.0.1/30'],
      mtu: settings.tunMtu || 9000,
      auto_route: true,
      strict_route: settings.strictRoute ?? true,
      stack: settings.tunStack || 'mixed',
    };
    if (settings.perAppMode === 'whitelist' && settings.perAppList.length > 0) {
      tunInbound.include_package = settings.perAppList;
    } else if (settings.perAppMode === 'blacklist' && settings.perAppList.length > 0) {
      tunInbound.exclude_package = settings.perAppList;
    }
    inbounds.push(tunInbound);
  }

  // 路由规则编译（场景模板 + 用户/AI规则）
  const routeRules: Record<string, unknown>[] = [
    ...(settings.sniffing ?? true ? [{ action: 'sniff' }] : []),
    { protocol: 'dns', action: 'hijack-dns' },
    { ip_is_private: true, outbound: 'direct' },
  ];

  const pushRule = (type: string, value: string, target: string) => {
    const actionOrOutbound =
      target === 'REJECT'
        ? { action: 'reject' }
        : { outbound: target === 'DIRECT' ? 'direct' : target === 'PROXY' ? 'PROXY' : nodeMap.has(target) ? target : 'PROXY' };

    switch (type) {
      case 'DOMAIN':
        routeRules.push({ domain: [value], ...actionOrOutbound });
        break;
      case 'DOMAIN-SUFFIX':
        routeRules.push({ domain_suffix: [value], ...actionOrOutbound });
        break;
      case 'DOMAIN-KEYWORD':
        routeRules.push({ domain_keyword: [value], ...actionOrOutbound });
        break;
      case 'IP-CIDR':
        routeRules.push({ ip_cidr: [value], ...actionOrOutbound });
        break;
      case 'PROCESS-NAME':
        routeRules.push({ process_name: [value], ...actionOrOutbound });
        break;
      case 'APP-PACKAGE':
        routeRules.push({ package_name: [value], ...actionOrOutbound });
        break;
      case 'DST-PORT':
        routeRules.push({ port: [Number(value)].filter(Number.isFinite), ...actionOrOutbound });
        break;
      default:
        break;
    }
  };

  if (settings.proxyMode === 'rule') {
    for (const rule of rules.filter((r) => r.enabled)) {
      pushRule(rule.type, rule.value, rule.target);
    }
    for (const sc of scenarios.filter((s) => s.enabled)) {
      if (sc.id === 'adblock' && !settings.adblockEnabled) continue;
      const target =
        sc.strategy === 'reject'
          ? 'REJECT'
          : sc.strategy === 'direct'
            ? 'DIRECT'
            : sc.targetNodeId || 'PROXY';
      for (const r of sc.rules) {
        pushRule(r.type, r.value, target);
      }
    }
  }

  const finalOutbound =
    settings.proxyMode === 'direct' ? 'direct' : 'PROXY';

  // 按 sing-box 1.12+ / 1.14 新版 DNS 服务器格式构建
  const buildDnsServer = (tag: string, raw: string, detour?: string): Record<string, unknown> => {
    const trimmed = (raw || '').trim();
    const extra = detour ? { detour } : {};
    try {
      if (trimmed.startsWith('https://')) {
        const u = new URL(trimmed);
        return {
          type: 'https',
          tag,
          server: u.hostname,
          ...(u.port ? { server_port: Number(u.port) } : {}),
          ...(u.pathname && u.pathname !== '/' ? { path: u.pathname } : {}),
          ...extra,
        };
      }
      if (trimmed.startsWith('tls://')) {
        const u = new URL(trimmed);
        return {
          type: 'tls',
          tag,
          server: u.hostname,
          ...(u.port ? { server_port: Number(u.port) } : {}),
          ...extra,
        };
      }
      if (trimmed.startsWith('tcp://') || trimmed.startsWith('udp://')) {
        const u = new URL(trimmed);
        return {
          type: u.protocol === 'tcp:' ? 'tcp' : 'udp',
          tag,
          server: u.hostname,
          ...(u.port ? { server_port: Number(u.port) } : {}),
          ...extra,
        };
      }
    } catch { /* 回退 UDP */ }
    return { type: 'udp', tag, server: trimmed || '223.5.5.5', ...extra };
  };

  // 若存在 Tailscale 节点，编译为 sing-box 1.14 原生 endpoints
  const tailscaleEndpoints: Record<string, unknown>[] = nodes
    .filter((n) => n.protocol === 'tailscale' && (n.tailscale?.authKey || n.tailscale?.exitNode))
    .map((n) => ({
      type: 'tailscale',
      tag: n.id,
      ...(n.tailscale?.authKey ? { auth_key: n.tailscale.authKey } : {}),
      ...(n.tailscale?.exitNode ? { exit_node: n.tailscale.exitNode } : {}),
      accept_routes: true,
    }));

  const dnsServers: Record<string, unknown>[] = [
    buildDnsServer('remote-dns', settings.remoteDns || 'https://1.1.1.1/dns-query', 'PROXY'),
    buildDnsServer('local-dns', settings.domesticDns || '223.5.5.5'),
  ];
  const dnsRules: Record<string, unknown>[] = [
    {
      domain_suffix: [
        'cn', 'baidu.com', 'qq.com', 'weixin.qq.com', 'taobao.com', 'tmall.com',
        'jd.com', 'bilibili.com', 'zhihu.com', 'douyin.com', 'alipay.com',
        '163.com', 'vivo.com.cn', 'mi.com', 'miui.com', 'huawei.com',
      ],
      server: 'local-dns',
    },
  ];
  // Fake-IP 仅在明确开启 TUN 模式时启用，且严格限定作用域为 tun-in，防止污染 mixed-in 和节点域名解析
  if (settings.tunMode && settings.fakeIp) {
    dnsServers.push({
      type: 'fakeip',
      tag: 'fakeip',
      inet4_range: settings.fakeIpRange || '198.18.0.0/15',
      inet6_range: 'fc00::/18',
    });
    dnsRules.push({ inbound: ['tun-in'], query_type: ['A', 'AAAA'], server: 'fakeip' });
  }

  const config: Record<string, unknown> = {
    log: { level: 'info', timestamp: true },
    dns: {
      strategy: settings.dnsStrategy || 'prefer_ipv4',
      servers: dnsServers,
      ...(dnsRules.length > 0 ? { rules: dnsRules } : {}),
      final: 'remote-dns',
    },
    ...(tailscaleEndpoints.length > 0 ? { endpoints: tailscaleEndpoints } : {}),
    inbounds,
    outbounds,
    route: {
      rules: routeRules,
      final: finalOutbound,
      auto_detect_interface: true,
      default_domain_resolver: 'local-dns',
    },
    experimental: {
      clash_api: {
        external_controller: `127.0.0.1:${settings.apiPort}`,
        secret: '',
      },
    },
  };

  return JSON.stringify(config, null, 2);
}
