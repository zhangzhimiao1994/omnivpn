/**
 * 无感故障切换状态机 (Smart Auto-Failover Manager)
 * 持续跟踪当前节点的探活失败次数、延迟劣化、熔断冷却与防震荡切换窗口
 */
import type { FailoverConfig, FailoverEvent, UnifiedNode } from '../types/index.js';
import { rankNodes } from './scorer.js';

export class FailoverManager {
  private failureCounts = new Map<string, number>();
  private cooldownUntil = new Map<string, number>();
  private lastSwitchAt = 0;
  private events: FailoverEvent[] = [];

  constructor(private config: FailoverConfig) {}

  updateConfig(config: FailoverConfig): void {
    this.config = config;
  }

  getEvents(): FailoverEvent[] {
    return [...this.events];
  }

  /**
   * 汇报一次当前活跃节点的探活结果，返回是否需要无感切换及目标节点 ID
   */
  reportProbeResult(params: {
    currentNodeId: string;
    latencyMs: number; // -1 表示超时/断连
    allNodes: UnifiedNode[];
    now?: number;
  }): { shouldSwitch: boolean; nextNodeId?: string; reason?: string } {
    const { currentNodeId, latencyMs, allNodes } = params;
    const now = params.now ?? Date.now();

    if (!this.config.enabled || allNodes.length <= 1) {
      return { shouldSwitch: false };
    }

    const isUnhealthy = latencyMs < 0 || latencyMs > this.config.maxLatencyMs;
    if (!isUnhealthy) {
      this.failureCounts.set(currentNodeId, 0);
      return { shouldSwitch: false };
    }

    const count = (this.failureCounts.get(currentNodeId) ?? 0) + 1;
    this.failureCounts.set(currentNodeId, count);

    if (count < this.config.failureThreshold) {
      return { shouldSwitch: false };
    }

    // 防震荡保护：距离上次切换不足 minSwitchIntervalSec
    if (now - this.lastSwitchAt < this.config.minSwitchIntervalSec * 1000) {
      return { shouldSwitch: false };
    }

    // 将故障节点放入熔断冷却池
    this.cooldownUntil.set(currentNodeId, now + this.config.cooldownSec * 1000);
    this.failureCounts.set(currentNodeId, 0);

    // 从未在冷却池的候选中挑选综合评分最高节点
    const candidates = allNodes.filter((n) => {
      if (n.id === currentNodeId) return false;
      const cd = this.cooldownUntil.get(n.id) ?? 0;
      return cd <= now;
    });

    const ranked = rankNodes(candidates.length > 0 ? candidates : allNodes.filter((n) => n.id !== currentNodeId));
    const best = ranked[0];
    if (!best) {
      return { shouldSwitch: false };
    }

    const reason =
      latencyMs < 0
        ? `节点连续 ${this.config.failureThreshold} 次探活超时，自动切换至 ${best.name}`
        : `节点延迟飙升至 ${latencyMs}ms（阈值 ${this.config.maxLatencyMs}ms），自动切换至 ${best.name}`;

    this.lastSwitchAt = now;
    this.events.unshift({
      timestamp: now,
      fromNodeId: currentNodeId,
      toNodeId: best.id,
      reason,
    });
    if (this.events.length > 50) this.events.pop();

    return { shouldSwitch: true, nextNodeId: best.id, reason };
  }
}
