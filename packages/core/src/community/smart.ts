/**
 * OmniVPN Community Edition 智能调度基础实现（完整多维打分、自动故障切换、链式防环与离线 AI 规则位于官方 Pro 核心）
 */
import type {
  AiAssistantReply,
  AppSettings,
  ChainProxyConfig,
  CoreBinaryInfo,
  FailoverConfig,
  FailoverEvent,
  RoutingRule,
  ScenarioProfile,
  UnifiedNode,
} from '../types/index.js';

export function scoreNode(node: UnifiedNode): number {
  const lat = node.metrics?.latencyMs;
  if (lat === undefined || lat < 0) return 0;
  return Math.max(1, Math.min(100, Math.round(100 - lat / 10)));
}

export function rankNodes(nodes: UnifiedNode[], _scenario?: ScenarioProfile): UnifiedNode[] {
  return [...nodes]
    .map((n) => ({ ...n, metrics: { ...n.metrics, score: scoreNode(n) } }))
    .sort((a, b) => (b.metrics?.score || 0) - (a.metrics?.score || 0));
}

export class FailoverManager {
  private events: FailoverEvent[] = [];
  constructor(private config: FailoverConfig) {}

  updateConfig(config: FailoverConfig): void {
    this.config = config;
  }

  getEvents(): FailoverEvent[] {
    return [...this.events];
  }

  reportProbeResult(_params: {
    currentNodeId: string;
    latencyMs: number;
    allNodes: UnifiedNode[];
    now?: number;
  }): {
    shouldSwitch: boolean;
    nextNodeId?: string;
    reason?: string;
    event?: FailoverEvent;
  } {
    void this.config;
    return { shouldSwitch: false };
  }
}

export function validateChainProxy(
  chain: ChainProxyConfig,
  nodes: UnifiedNode[],
): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  if (chain.hopNodeIds.length < 2) errors.push('链式代理至少需要 2 个节点');
  const seen = new Set<string>();
  for (const id of chain.hopNodeIds) {
    if (seen.has(id)) errors.push(`检测到环路节点：${id}`);
    seen.add(id);
    if (!nodes.some((n) => n.id === id)) errors.push(`节点不存在：${id}`);
  }
  return { valid: errors.length === 0, errors, warnings: [] };
}

export function getChainEffectiveTarget(chain: ChainProxyConfig): string | undefined {
  return chain.hopNodeIds[chain.hopNodeIds.length - 1];
}

export function parseNaturalLanguageToRules(_prompt: string, _nodes: UnifiedNode[]): { rules: RoutingRule[]; summary: string } {
  return { rules: [], summary: '社区版不含离线 AI 规则编译器，请使用官方 Release' };
}

export function runSmartDiagnostics(params: {
  status?: unknown;
  settings: AppSettings;
  nodes: UnifiedNode[];
  cores: CoreBinaryInfo[];
  recentLogs: string[];
}): AiAssistantReply {
  return {
    message: `社区版基础状态：已加载 ${params.nodes.length} 个节点、${params.cores.filter((c) => c.installed).length} 个内核。完整 AI 智能诊断请使用官方 Release。`,
    suggestedRules: [],
    diagnostics: [],
    usedFallbackOffline: true,
  };
}

export async function askAiAssistant(params: {
  prompt: string;
  config?: unknown;
  status?: unknown;
  settings: AppSettings;
  nodes: UnifiedNode[];
  cores: CoreBinaryInfo[];
  recentLogs: string[];
}): Promise<AiAssistantReply> {
  return runSmartDiagnostics(params);
}
