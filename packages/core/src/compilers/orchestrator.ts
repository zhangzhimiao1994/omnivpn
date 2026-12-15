/**
 * 多内核统一智能调度与编排器 (Multi-Core Orchestrator)
 * 根据当前选中节点协议、链式代理需求、用户偏好自动决策最优内核并编译完整运行包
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
import { applyOverrideScriptsToConfig } from '../override/index.js';
import { compileMihomoConfig } from './mihomo.js';
import { compileOpenVpnConf } from './openvpn.js';
import { compilePluginSidecars } from './plugins.js';
import { compileSingBoxConfig } from './singbox.js';
import { compileWireGuardConf } from './wireguard.js';
import { compileXrayConfig } from './xray.js';

/** 根据当前活动节点与偏好智能选择最优内核 */
export function selectOptimalCore(params: {
  nodes: UnifiedNode[];
  activeNodeId?: string;
  activeChain?: ChainProxyConfig;
  preferredCore: 'auto' | CoreType;
}): CoreType {
  const { nodes, activeNodeId, activeChain, preferredCore } = params;
  const activeNode = nodes.find((n) => n.id === activeNodeId) || nodes[0];

  // 专属 VPN 隧道协议强制路由至原生对应内核
  if (activeNode && !activeChain) {
    if (activeNode.protocol === 'openvpn') return 'openvpn';
    if (activeNode.protocol === 'amneziawg') return 'amneziawg';
    if (activeNode.protocol === 'wireguard' && preferredCore === 'wireguard') return 'wireguard';
  }

  if (preferredCore !== 'auto' && preferredCore !== 'plugin') {
    return preferredCore;
  }

  // 智能自动选择：SSR 优先 Mihomo，Mieru 优先 Mihomo，其余优先 sing-box（全协议最全）
  if (activeNode?.protocol === 'shadowsocksr' || activeNode?.protocol === 'mieru') {
    return 'mihomo';
  }

  return 'sing-box';
}

/** 统一编译入口：生成主内核配置 + 扩展插件侧车配置 */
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
  const {
    nodes,
    activeNodeId,
    proxyGroups = [],
    chains,
    activeChainId,
    rules,
    scenarios,
    settings,
    overrideScripts = [],
  } = params;
  const warnings: string[] = [];
  const activeChain = chains.find((c) => c.id === activeChainId && c.enabled && c.hopNodeIds.length >= 2);
  const activeNode = nodes.find((n) => n.id === activeNodeId) || nodes[0];

  const primaryCore = selectOptimalCore({
    nodes,
    activeNodeId,
    activeChain,
    preferredCore: settings.preferredCore,
  });

  if (primaryCore === 'openvpn' && activeNode) {
    return {
      primaryCore: 'openvpn',
      configFormat: 'ovpn',
      configContent: compileOpenVpnConf(activeNode),
      sidecarPlugins: [],
      warnings,
    };
  }

  if ((primaryCore === 'wireguard' || primaryCore === 'amneziawg') && activeNode) {
    return {
      primaryCore,
      configFormat: 'conf',
      configContent: compileWireGuardConf(activeNode),
      sidecarPlugins: [],
      warnings,
    };
  }

  // 对主核不原生支持的协议（NaiveProxy / Juicity / Mieru），自动编排本地 SOCKS5 侧车桥接
  const { sidecars, rewrittenNodes } = compilePluginSidecars(nodes, primaryCore);

  if (primaryCore === 'mihomo') {
    const raw = compileMihomoConfig({
      nodes: rewrittenNodes,
      activeNodeId,
      proxyGroups,
      chains,
      activeChainId,
      rules,
      scenarios,
      settings,
    });
    const ov = applyOverrideScriptsToConfig(raw, 'yaml', nodes, overrideScripts);
    return {
      primaryCore: 'mihomo',
      configFormat: 'yaml',
      configContent: ov.configContent,
      sidecarPlugins: sidecars,
      warnings: [...warnings, ...ov.warnings],
    };
  }

  if (primaryCore === 'xray') {
    const raw = compileXrayConfig({
      nodes: rewrittenNodes,
      activeNodeId,
      chains,
      activeChainId,
      rules,
      settings,
    });
    const ov = applyOverrideScriptsToConfig(raw, 'json', nodes, overrideScripts);
    return {
      primaryCore: 'xray',
      configFormat: 'json',
      configContent: ov.configContent,
      sidecarPlugins: sidecars,
      warnings: [...warnings, ...ov.warnings],
    };
  }

  const rawSingBox = compileSingBoxConfig({
    nodes: rewrittenNodes,
    activeNodeId,
    proxyGroups,
    chains,
    activeChainId,
    rules,
    scenarios,
    settings,
  });
  const ov = applyOverrideScriptsToConfig(rawSingBox, 'json', nodes, overrideScripts);
  return {
    primaryCore: 'sing-box',
    configFormat: 'json',
    configContent: ov.configContent,
    sidecarPlugins: sidecars,
    warnings: [...warnings, ...ov.warnings],
  };
}
