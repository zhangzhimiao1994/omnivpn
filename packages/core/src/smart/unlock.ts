/**
 * 8 大主流 AI 与流媒体真实解锁探测引擎（平台无关，桌面端 / Android / Linux Daemon 共用）
 * 覆盖：Claude、ChatGPT、Gemini、Grok、YouTube、X、Netflix、TikTok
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

const BLOCKED_AI_REGIONS = new Set(['CN', 'HK', 'MO', 'RU', 'KP', 'IR', 'CU', 'SY', 'BY']);

function extractTraceLoc(body: string): string | undefined {
  const m = body.match(/^loc=([A-Z]{2})\b/m);
  return m ? m[1].toUpperCase() : undefined;
}

function extractNetflixRegion(headers?: Record<string, string>, finalUrl?: string): string | undefined {
  const raw = headers?.['x-originating-url'] || finalUrl || '';
  const m = raw.match(/netflix\.com\/([a-z]{2})(?:-[a-z]{2})?\//i);
  if (m) return m[1].toUpperCase();
  if (/netflix\.com\/title\//i.test(raw)) return 'US';
  return undefined;
}

async function safeFetch(fetcher: UnlockHttpFetcher, url: string): Promise<UnlockHttpResponse> {
  try {
    return await fetcher(url);
  } catch (err) {
    return {
      ok: false,
      status: 0,
      body: '',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function probeClaude(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const [trace, login] = await Promise.all([
    safeFetch(fetcher, 'https://claude.ai/cdn-cgi/trace'),
    safeFetch(fetcher, 'https://claude.ai/login'),
  ]);
  const loc = extractTraceLoc(trace.body);
  if (loc && BLOCKED_AI_REGIONS.has(loc)) {
    return { id: 'claude', name: 'Claude', status: 'blocked', region: loc, note: `地区受限(${loc})` };
  }
  if (login.status === 0 && trace.status === 0) {
    return { id: 'claude', name: 'Claude', status: 'unknown', note: '请求超时' };
  }
  if (
    login.status === 451 ||
    /app-unavailable|unsupported country|not available in your country/i.test(login.body)
  ) {
    return { id: 'claude', name: 'Claude', status: 'blocked', region: loc, note: '地区受限' };
  }
  if (login.status === 200 || login.status === 301 || login.status === 302) {
    return { id: 'claude', name: 'Claude', status: 'full', region: loc, note: '全解锁' };
  }
  if (login.status === 403 && loc && !BLOCKED_AI_REGIONS.has(loc)) {
    return { id: 'claude', name: 'Claude', status: 'partial', region: loc, note: '需CF验证' };
  }
  return { id: 'claude', name: 'Claude', status: 'blocked', region: loc, note: `HTTP ${login.status || 0}` };
}

async function probeChatGPT(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const [trace, mobile] = await Promise.all([
    safeFetch(fetcher, 'https://chatgpt.com/cdn-cgi/trace'),
    safeFetch(fetcher, 'https://ios.chat.openai.com/public-api/mobile/server_status/v1'),
  ]);
  const loc = extractTraceLoc(trace.body);
  if (loc && BLOCKED_AI_REGIONS.has(loc)) {
    return { id: 'chatgpt', name: 'ChatGPT', status: 'blocked', region: loc, note: `地区受限(${loc})` };
  }
  if (trace.status === 0 && mobile.status === 0) {
    return { id: 'chatgpt', name: 'ChatGPT', status: 'unknown', note: '请求超时' };
  }
  if (/unsupported_country|cf-mitigated/i.test(mobile.body)) {
    return { id: 'chatgpt', name: 'ChatGPT', status: 'blocked', region: loc, note: '地区/风控受限' };
  }
  if (loc && mobile.status >= 200 && mobile.status < 400) {
    return { id: 'chatgpt', name: 'ChatGPT', status: 'full', region: loc, note: '全解锁' };
  }
  if (loc && (mobile.status === 403 || mobile.status === 429 || mobile.status === 0)) {
    return { id: 'chatgpt', name: 'ChatGPT', status: 'partial', region: loc, note: '仅网页' };
  }
  if (mobile.status >= 200 && mobile.status < 400) {
    return { id: 'chatgpt', name: 'ChatGPT', status: 'full', note: '全解锁' };
  }
  return { id: 'chatgpt', name: 'ChatGPT', status: 'blocked', region: loc, note: '不可用' };
}

async function probeGemini(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const res = await safeFetch(fetcher, 'https://gemini.google.com/');
  if (res.status === 0) {
    return { id: 'gemini', name: 'Gemini', status: 'unknown', note: '请求超时' };
  }
  if (
    /isn['’]t supported in your country|isn['’]t currently supported|45631641,null,false/i.test(res.body) ||
    (res.finalUrl && /\/unavailable/i.test(res.finalUrl))
  ) {
    return { id: 'gemini', name: 'Gemini', status: 'blocked', note: '地区不支持' };
  }
  if (res.status >= 200 && res.status < 400) {
    return { id: 'gemini', name: 'Gemini', status: 'full', note: '全解锁' };
  }
  return { id: 'gemini', name: 'Gemini', status: 'blocked', note: `HTTP ${res.status}` };
}

async function probeGrok(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const [page, trace] = await Promise.all([
    safeFetch(fetcher, 'https://grok.com/'),
    safeFetch(fetcher, 'https://grok.com/cdn-cgi/trace'),
  ]);
  const loc = extractTraceLoc(trace.body);
  if (loc && BLOCKED_AI_REGIONS.has(loc)) {
    return { id: 'grok', name: 'Grok', status: 'blocked', region: loc, note: `地区受限(${loc})` };
  }
  if (page.status === 0 && trace.status === 0) {
    return { id: 'grok', name: 'Grok', status: 'unknown', note: '请求超时' };
  }
  if (page.status === 451 || /not available in your (region|country)|unsupported/i.test(page.body)) {
    return { id: 'grok', name: 'Grok', status: 'blocked', region: loc, note: '地区受限' };
  }
  if (page.status === 200 || page.status === 301 || page.status === 302) {
    return { id: 'grok', name: 'Grok', status: 'full', region: loc, note: '全解锁' };
  }
  if (page.status === 403 && loc && !BLOCKED_AI_REGIONS.has(loc)) {
    return { id: 'grok', name: 'Grok', status: 'partial', region: loc, note: '需CF验证' };
  }
  return { id: 'grok', name: 'Grok', status: 'blocked', region: loc, note: `HTTP ${page.status || 0}` };
}

async function probeYouTube(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const res = await safeFetch(fetcher, 'https://www.youtube.com/premium');
  if (res.status === 0) {
    return { id: 'youtube', name: 'YouTube', status: 'unknown', note: '请求超时' };
  }
  const regionMatch =
    res.body.match(/"countryCode":"([A-Z]{2})"/) ||
    res.body.match(/"INNERTUBE_CONTEXT_GL":"([A-Z]{2})"/);
  const region = regionMatch ? regionMatch[1].toUpperCase() : undefined;
  if (region === 'CN') {
    return { id: 'youtube', name: 'YouTube', status: 'blocked', region: 'CN', note: '送中(CN)' };
  }
  if (/YouTube Premium is not available in your country/i.test(res.body)) {
    return { id: 'youtube', name: 'YouTube', status: 'partial', region, note: 'Premium受限' };
  }
  if (res.status === 200) {
    return { id: 'youtube', name: 'YouTube', status: 'full', region, note: '全解锁' };
  }
  return { id: 'youtube', name: 'YouTube', status: 'blocked', region, note: `HTTP ${res.status}` };
}

async function probeX(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const res = await safeFetch(fetcher, 'https://x.com/');
  if (res.status === 0) {
    return { id: 'x', name: 'X', status: 'unknown', note: '请求超时' };
  }
  if (res.status === 200 || res.status === 301 || res.status === 302) {
    return { id: 'x', name: 'X', status: 'full', note: '可访问' };
  }
  if (res.status === 403 || res.status === 429) {
    return { id: 'x', name: 'X', status: 'partial', note: '限流/质询' };
  }
  return { id: 'x', name: 'X', status: 'blocked', note: `HTTP ${res.status}` };
}

async function probeNetflix(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const [orig, licensed] = await Promise.all([
    safeFetch(fetcher, 'https://www.netflix.com/title/80018499'),
    safeFetch(fetcher, 'https://www.netflix.com/title/70143836'),
  ]);
  if (orig.status === 0 && licensed.status === 0) {
    return { id: 'netflix', name: 'Netflix', status: 'unknown', note: '请求超时' };
  }
  const region =
    extractNetflixRegion(licensed.headers, licensed.finalUrl) ||
    extractNetflixRegion(orig.headers, orig.finalUrl);
  const licensedOk = licensed.status === 200 && !(licensed.finalUrl && /\/notfound/i.test(licensed.finalUrl));
  const origOk = orig.status === 200 && !(orig.finalUrl && /\/notfound/i.test(orig.finalUrl));
  if (licensedOk) {
    return { id: 'netflix', name: 'Netflix', status: 'full', region, note: '全解锁' };
  }
  if (origOk) {
    return { id: 'netflix', name: 'Netflix', status: 'partial', region, note: '仅自制剧' };
  }
  return { id: 'netflix', name: 'Netflix', status: 'blocked', region, note: '不解锁' };
}

async function probeTikTok(fetcher: UnlockHttpFetcher): Promise<UnlockServiceResult> {
  const res = await safeFetch(fetcher, 'https://www.tiktok.com/');
  if (res.status === 0) {
    return { id: 'tiktok', name: 'TikTok', status: 'unknown', note: '请求超时' };
  }
  const m = res.body.match(/"region":"([A-Z]{2})"/) || res.body.match(/"regionCode":"([A-Z]{2})"/);
  const region = m ? m[1].toUpperCase() : undefined;
  if (region === 'CN' || region === 'HK' || /TikTok is not available/i.test(res.body)) {
    return { id: 'tiktok', name: 'TikTok', status: 'blocked', region, note: '地区受限' };
  }
  if (res.status >= 200 && res.status < 400 && region) {
    return { id: 'tiktok', name: 'TikTok', status: 'full', region, note: '全解锁' };
  }
  if (res.status >= 200 && res.status < 400) {
    return { id: 'tiktok', name: 'TikTok', status: 'partial', note: '可访问' };
  }
  return { id: 'tiktok', name: 'TikTok', status: 'blocked', region, note: `HTTP ${res.status}` };
}

/** 并发运行全部 8 平台解锁探测，返回明细数组与简要摘要数组 */
export async function runUnlockProbeSuite(fetcher: UnlockHttpFetcher): Promise<{
  details: UnlockServiceResult[];
  unlockedServices: string[];
}> {
  const details = await Promise.all([
    probeClaude(fetcher),
    probeChatGPT(fetcher),
    probeGemini(fetcher),
    probeGrok(fetcher),
    probeYouTube(fetcher),
    probeX(fetcher),
    probeNetflix(fetcher),
    probeTikTok(fetcher),
  ]);

  const unlockedServices: string[] = [];
  for (const d of details) {
    if (d.status === 'full') {
      unlockedServices.push(d.region ? `${d.name}(${d.region})` : d.name);
    } else if (d.status === 'partial') {
      unlockedServices.push(d.id === 'netflix' ? 'Netflix(仅自制)' : `${d.name}(部分)`);
    }
  }
  return { details, unlockedServices };
}
