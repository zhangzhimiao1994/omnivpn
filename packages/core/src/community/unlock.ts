/**
 * OmniVPN Community Edition 解锁探测占位实现（完整 8 平台探测引擎位于官方 Pro 核心）
 */
import type { UnlockServiceId, UnlockServiceResult } from '../types/index.js';

export const UNLOCK_SERVICE_ORDER: Array<{ id: UnlockServiceId; name: string }> = [
  { id: 'claude', name: 'Claude' },
  { id: 'chatgpt', name: 'ChatGPT' },
  { id: 'gemini', name: 'Gemini' },
  { id: 'grok', name: 'Grok' },
  { id: 'youtube', name: 'YouTube' },
  { id: 'x', name: 'X' },
  { id: 'netflix', name: 'Netflix' },
  { id: 'tiktok', name: 'TikTok' },
];

export interface UnlockHttpResponse {
  ok: boolean;
  status: number;
  body: string;
  headers?: Record<string, string>;
  finalUrl?: string;
  error?: string;
}

export type UnlockHttpFetcher = (url: string) => Promise<UnlockHttpResponse>;

export async function runUnlockProbeSuite(_fetcher: UnlockHttpFetcher): Promise<{
  details: UnlockServiceResult[];
  unlockedServices: string[];
}> {
  const details: UnlockServiceResult[] = UNLOCK_SERVICE_ORDER.map((item) => ({
    id: item.id,
    name: item.name,
    status: 'unknown',
    note: '社区版不含 8 平台解锁引擎，请使用官方 Release',
  }));
  return { details, unlockedServices: [] };
}
