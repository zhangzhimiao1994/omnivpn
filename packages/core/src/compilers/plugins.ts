/**
 * 扩展协议插件侧车编排器
 * 为主内核未原生支持的协议（NaiveProxy / Juicity / Mieru / 独立 ShadowTLS）生成本地 SOCKS5 桥接配置
 */
import type { CompiledCoreBundle, UnifiedNode } from '../types/index.js';

export type SidecarPluginItem = CompiledCoreBundle['sidecarPlugins'][number];

/** 检查节点是否需要外部协议插件桥接 */
export function needsPluginBridge(node: UnifiedNode, primaryCore: string): boolean {
  if (node.protocol === 'naive' || node.protocol === 'juicity') return true;
  if (node.protocol === 'mieru' && primaryCore !== 'mihomo') return true;
  return false;
}

/** 为需要插件的节点生成本地 SOCKS5 桥接配置，并返回可供主内核接入的虚拟 SOCKS5 节点 */
export function compilePluginSidecars(
  nodes: UnifiedNode[],
  primaryCore: string,
  baseLocalPort = 20810,
): {
  sidecars: SidecarPluginItem[];
  rewrittenNodes: UnifiedNode[];
} {
  const sidecars: SidecarPluginItem[] = [];
  const rewrittenNodes: UnifiedNode[] = [];
  let nextPort = baseLocalPort;

  for (const node of nodes) {
    if (!needsPluginBridge(node, primaryCore)) {
      rewrittenNodes.push(node);
      continue;
    }

    const localPort = nextPort++;
    if (node.protocol === 'naive') {
      const scheme = node.naive?.scheme || 'https';
      const user = encodeURIComponent(node.username || '');
      const pass = encodeURIComponent(node.password || '');
      const config = {
        listen: `socks://127.0.0.1:${localPort}`,
        proxy: `${scheme}://${user}:${pass}@${node.server}:${node.port}`,
      };
      sidecars.push({
        plugin: 'naive',
        localPort,
        configContent: JSON.stringify(config, null, 2),
        args: ['--config', `naive-${localPort}.json`],
      });
    } else if (node.protocol === 'juicity') {
      const config = {
        listen: `127.0.0.1:${localPort}`,
        server: `${node.server}:${node.port}`,
        uuid: node.uuid || '',
        password: node.password || '',
        sni: node.tls?.sni || node.server,
        allow_insecure: Boolean(node.tls?.insecure),
        congestion_control: node.juicity?.congestionControl || 'bbr',
        pinned_certchain_sha256: node.juicity?.pinnedCertChainSha256 || '',
      };
      sidecars.push({
        plugin: 'juicity',
        localPort,
        configContent: JSON.stringify(config, null, 2),
        args: ['run', '-c', `juicity-${localPort}.json`],
      });
    } else if (node.protocol === 'mieru') {
      const config = {
        profiles: [
          {
            profileName: node.id,
            user: { name: node.username || '', password: node.password || '' },
            servers: [
              {
                ipAddress: node.server,
                portBindings: [
                  {
                    port: node.port,
                    protocol: node.mieru?.transport || 'TCP',
                  },
                ],
              },
            ],
            multiplexing: { level: node.mieru?.multiplexing || 'MULTIPLEXING_LOW' },
          },
        ],
        activeProfile: node.id,
        socks5Port: localPort,
      };
      sidecars.push({
        plugin: 'mieru',
        localPort,
        configContent: JSON.stringify(config, null, 2),
        args: ['apply', 'config', `mieru-${localPort}.json`],
      });
    }

    // 主内核通过本地 SOCKS5 端口连接该侧车插件
    rewrittenNodes.push({
      ...node,
      protocol: 'socks5',
      server: '127.0.0.1',
      port: localPort,
      username: undefined,
      password: undefined,
      tls: undefined,
      transport: undefined,
    });
  }

  return { sidecars, rewrittenNodes };
}
