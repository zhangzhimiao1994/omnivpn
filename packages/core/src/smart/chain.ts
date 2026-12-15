/**
 * 可视化链式代理编排校验器
 * 保障「本机 -> 前置中转 -> 落地 VPS」链路无环路、节点存在且协议支持链式嵌套
 */
import type { ChainProxyConfig, ProtocolType, UnifiedNode } from '../types/index.js';

const NON_CHAINABLE_PROTOCOLS = new Set<ProtocolType>(['openvpn', 'tailscale']);

export interface ChainValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  resolvedHops: UnifiedNode[];
}

export function validateChainProxy(
  chain: ChainProxyConfig,
  allNodes: UnifiedNode[],
): ChainValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
  const resolvedHops: UnifiedNode[] = [];

  if (chain.hopNodeIds.length < 2) {
    errors.push('链式代理至少需要 2 个节点（例如：前置中转节点 + 落地节点）');
  }
  if (chain.hopNodeIds.length > 4) {
    warnings.push('链路跳数超过 4 跳可能显著增加延迟与丢包');
  }

  const visited = new Set<string>();
  for (let i = 0; i < chain.hopNodeIds.length; i++) {
    const id = chain.hopNodeIds[i];
    if (visited.has(id)) {
      errors.push(`检测到链式代理环路：节点 ID "${id}" 重复出现`);
      continue;
    }
    visited.add(id);

    const node = nodeMap.get(id);
    if (!node) {
      errors.push(`第 ${i + 1} 跳节点不存在或已被删除 (ID: ${id})`);
      continue;
    }
    if (NON_CHAINABLE_PROTOCOLS.has(node.protocol)) {
      errors.push(`节点 "${node.name}" 使用 ${node.protocol} 协议，不支持作为多内核链式嵌套跳点`);
    }
    resolvedHops.push(node);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    resolvedHops,
  };
}
