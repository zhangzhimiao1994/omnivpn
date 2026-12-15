/**
 * 多维智能节点评分模型 (0 ~ 100)
 * 综合评估：真实延迟、抖动、丢包率、协议抗封锁等级、倍率惩罚、场景匹配度（AI/流媒体/游戏/通用）
 */
import type { ProtocolType, ScenarioProfile, UnifiedNode } from '../types/index.js';

/** 协议抗封锁与传输效率基准分 (0..15) */
const PROTOCOL_BONUS: Record<ProtocolType, number> = {
  vless: 15,
  hysteria2: 15,
  anytls: 14,
  tuic: 14,
  amneziawg: 14,
  naive: 13,
  juicity: 13,
  mieru: 12,
  trojan: 12,
  wireguard: 12,
  shadowtls: 12,
  vmess: 10,
  shadowsocks: 10,
  hysteria: 10,
  tailscale: 11,
  openvpn: 9,
  ssh: 8,
  shadowsocksr: 6,
  socks5: 5,
  http: 4,
};

/** 计算单个节点综合评分 */
export function scoreNode(node: UnifiedNode, scenario?: ScenarioProfile): number {
  const m = node.metrics;
  // 不可达直接 0 分
  if (m && m.latencyMs !== undefined && m.latencyMs < 0) {
    return 0;
  }

  let score = 50;

  // 1. 延迟评分（权重最高，占 0..45）
  if (m?.latencyMs !== undefined && m.latencyMs >= 0) {
    if (m.latencyMs <= 50) score = 45;
    else if (m.latencyMs <= 120) score = 40;
    else if (m.latencyMs <= 200) score = 33;
    else if (m.latencyMs <= 350) score = 24;
    else if (m.latencyMs <= 600) score = 15;
    else score = 6;
  } else {
    // 尚未测速时给予中等初始分
    score = 26;
  }

  // 2. 协议抗封锁加分 (0..15)
  let protoScore = PROTOCOL_BONUS[node.protocol] ?? 8;
  if (node.protocol === 'vless' && node.tls?.reality) {
    protoScore = 15;
  }
  score += protoScore;

  // 3. 稳定性：抖动、丢包与连续失败惩罚 (0..15)
  let stability = 15;
  if (m?.jitterMs) stability -= Math.min(8, m.jitterMs / 15);
  if (m?.packetLoss) stability -= Math.min(15, m.packetLoss * 50);
  if (m?.consecutiveFailures) stability -= Math.min(15, m.consecutiveFailures * 6);
  score += Math.max(0, stability);

  // 4. 性价比倍率微调 (-8..+5)
  const mult = node.multiplier ?? 1;
  if (mult < 1) score += 5;
  else if (mult > 2) score -= Math.min(8, (mult - 1) * 3);

  // 5. 场景契合度加分 (-20..+20)
  if (scenario) {
    if (scenario.excludedRegions?.length && node.region && scenario.excludedRegions.includes(node.region)) {
      score -= 25;
    }
    if (scenario.preferredRegions?.length && node.region && scenario.preferredRegions.includes(node.region)) {
      score += 12;
    }
    if (scenario.preferredProtocols?.length && scenario.preferredProtocols.includes(node.protocol)) {
      score += 8;
    }
    if (scenario.id === 'ai-services' && node.tags?.some((t) => /AI|原生|家宽/i.test(t))) {
      score += 10;
    }
    if (scenario.id === 'streaming' && node.tags?.some((t) => /流媒体|原生/i.test(t))) {
      score += 10;
    }
  } else {
    // 通用模式下，优质专线/原生节点小幅加分
    if (node.tags?.includes('IPLC/IEPL')) score += 6;
    if (node.tags?.includes('原生IP')) score += 4;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

/** 对节点列表按智能综合评分降序排列 */
export function rankNodes(nodes: UnifiedNode[], scenario?: ScenarioProfile): UnifiedNode[] {
  return [...nodes]
    .map((n) => ({
      ...n,
      metrics: {
        ...n.metrics,
        score: scoreNode(n, scenario),
      },
    }))
    .sort((a, b) => (b.metrics?.score ?? 0) - (a.metrics?.score ?? 0));
}

/** 选出当前场景最优节点 */
export function pickBestNode(nodes: UnifiedNode[], scenario?: ScenarioProfile): UnifiedNode | undefined {
  const ranked = rankNodes(nodes, scenario);
  return ranked.find((n) => (n.metrics?.score ?? 0) > 0) || ranked[0];
}
