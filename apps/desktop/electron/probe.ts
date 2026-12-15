/**
 * 真实网络测速与连通性检测引擎
 * 使用 Node.js 原生 TCP Socket 探测节点真延迟 + HTTP/HTTPS 出口连通性与公网 IP 检测
 */
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { runUnlockProbeSuite } from '@omnivpn/core';
import type { ExternalBenchmarkResult, ExternalProbeItem, UnifiedNode, UnlockServiceResult } from '@omnivpn/core';

/** 探测单个节点真实 TCP 握手延迟 (ms)，失败返回 -1 */
export function probeTcpLatency(host: string, port: number, timeoutMs = 4000): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = net.createConnection({ host, port });
    let settled = false;

    const finish = (ms: number) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ms);
    };

    socket.setTimeout(timeoutMs);
    socket.on('connect', () => finish(Math.max(1, Date.now() - start)));
    socket.on('timeout', () => finish(-1));
    socket.on('error', () => finish(-1));
  });
}

/** 并发批量探测全部节点延迟 */
export async function probeAllNodes(
  nodes: UnifiedNode[],
  timeoutMs = 4000,
  concurrency = 8,
): Promise<Map<string, number>> {
  const results = new Map<string, number>();
  let idx = 0;

  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, nodes.length)) }, async () => {
    while (idx < nodes.length) {
      const current = nodes[idx++];
      if (!current) break;
      const ms = await probeTcpLatency(current.server, current.port, timeoutMs);
      results.set(current.id, ms);
    }
  });

  await Promise.all(workers);
  return results;
}

/** 真实 HTTP 连通性与出口 IP 检查（已连接内核时强制经本机混合代理端口探测） */
export async function checkRealConnectivity(
  testUrl: string,
  timeoutMs = 5000,
  proxyPort?: number,
): Promise<{
  ok: boolean;
  latencyMs: number;
  exitIp?: string;
  message: string;
}> {
  const target = testUrl || 'https://www.google.com/generate_204';
  try {
    const res = await httpsProbeRequest(target, proxyPort, timeoutMs, 4096);
    let exitIp: string | undefined;
    try {
      const ipRes = await httpsProbeRequest('https://api.ipify.org?format=json', proxyPort, 3500, 2048);
      if (ipRes.status >= 200 && ipRes.status < 300) {
        const data = JSON.parse(ipRes.body) as { ip?: string };
        exitIp = data.ip;
      }
    } catch { /* 忽略出口 IP 查询失败 */ }
    const ok = res.status >= 200 && res.status < 400;
    return {
      ok,
      latencyMs: res.durationMs,
      exitIp,
      message: ok
        ? `${proxyPort ? '经代理' : '直连'}访问正常（HTTP ${res.status}，${res.durationMs} ms）`
        : `${proxyPort ? '经代理' : '直连'}返回异常 HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: -1,
      message: `${proxyPort ? `经代理(127.0.0.1:${proxyPort})` : '直连'}探测失败：${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/** 外网多点真测速（并发经本机代理端口探测 Google / YouTube / Cloudflare / GitHub / OpenAI） */
export async function runExternalBenchmarkViaProxy(
  targets: Array<{ id: string; name: string; url: string }>,
  proxyPort?: number,
  timeoutMs = 6000,
): Promise<ExternalBenchmarkResult> {
  const items: ExternalProbeItem[] = await Promise.all(
    targets.map(async (t) => {
      try {
        const res = await httpsProbeRequest(t.url, proxyPort, timeoutMs, 4096);
        const ok = res.status >= 200 && res.status < 400;
        return {
          id: t.id,
          name: t.name,
          url: t.url,
          ok,
          status: res.status,
          latencyMs: res.durationMs,
          ...(ok ? {} : { error: `HTTP ${res.status}` }),
        };
      } catch (err) {
        return {
          id: t.id,
          name: t.name,
          url: t.url,
          ok: false,
          status: 0,
          latencyMs: -1,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }),
  );

  let exitIp: string | undefined;
  try {
    const ipRes = await httpsProbeRequest('https://api.ipify.org?format=json', proxyPort, 3500, 2048);
    if (ipRes.status >= 200 && ipRes.status < 300) {
      exitIp = (JSON.parse(ipRes.body) as { ip?: string }).ip;
    }
  } catch { /* ignore */ }

  return {
    testedAt: Date.now(),
    viaProxy: Boolean(proxyPort),
    proxyPort,
    exitIp,
    items,
  };
}

/** 经由本机 HTTP/Mixed 代理隧道（或直连）发起 HTTPS GET 探测（支持最多 3 次重定向并返回响应头） */
function httpsProbeRequest(
  targetUrl: string,
  proxyPort?: number,
  timeoutMs = 4500,
  maxBytes = 32768,
  redirectsLeft = 3,
): Promise<{
  status: number;
  body: string;
  bytesRead: number;
  durationMs: number;
  headers: Record<string, string>;
  finalUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const u = new URL(targetUrl);
    const host = u.hostname;
    const port = Number(u.port) || 443;
    const t0 = Date.now();
    let settled = false;
    const done = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const timer = setTimeout(() => done(() => reject(new Error('timeout'))), timeoutMs);

    const doHttps = (socket?: net.Socket) => {
      const req = https.request(
        {
          host,
          port,
          path: `${u.pathname}${u.search}`,
          method: 'GET',
          headers: {
            Host: u.host,
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
            Accept: 'text/html,application/json,*/*',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          ...(socket
            ? {
                createConnection: () =>
                  tls.connect({ socket, servername: host, rejectUnauthorized: false }),
              }
            : { rejectUnauthorized: false }),
        },
        (res) => {
          const status = res.statusCode || 0;
          const headers: Record<string, string> = {};
          for (const [k, v] of Object.entries(res.headers)) {
            if (typeof v === 'string') headers[k.toLowerCase()] = v;
            else if (Array.isArray(v)) headers[k.toLowerCase()] = v.join(', ');
          }
          if (status >= 301 && status <= 308 && headers.location && redirectsLeft > 0) {
            res.resume();
            try {
              const nextUrl = new URL(headers.location, targetUrl).toString();
              done(() => {
                httpsProbeRequest(nextUrl, proxyPort, Math.max(1500, timeoutMs - (Date.now() - t0)), maxBytes, redirectsLeft - 1)
                  .then(resolve)
                  .catch(reject);
              });
              return;
            } catch { /* fall through */ }
          }
          const chunks: Buffer[] = [];
          let bytesRead = 0;
          res.on('data', (c: Buffer) => {
            bytesRead += c.length;
            if (bytesRead <= maxBytes) chunks.push(c);
          });
          res.on('end', () =>
            done(() =>
              resolve({
                status,
                body: Buffer.concat(chunks).toString('utf8'),
                bytesRead,
                durationMs: Math.max(1, Date.now() - t0),
                headers,
                finalUrl: targetUrl,
              }),
            ),
          );
          res.on('error', (e) => done(() => reject(e)));
        },
      );
      req.on('error', (e) => done(() => reject(e)));
      req.end();
    };

    if (!proxyPort) {
      doHttps();
      return;
    }

    const connectReq = http.request({
      host: '127.0.0.1',
      port: proxyPort,
      method: 'CONNECT',
      path: `${host}:${port}`,
    });
    connectReq.on('connect', (res, sock) => {
      if (res.statusCode !== 200) {
        sock.destroy();
        done(() => reject(new Error(`proxy CONNECT ${res.statusCode}`)));
        return;
      }
      doHttps(sock);
    });
    connectReq.on('error', (e) => done(() => reject(e)));
    connectReq.end();
  });
}

/** 8 大主流 AI 与流媒体真实解锁探测（Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix / TikTok） */
export async function probeStreamingAndAiUnlock(proxyPort?: number): Promise<{
  details: UnlockServiceResult[];
  unlockedServices: string[];
}> {
  return runUnlockProbeSuite(async (url) => {
    try {
      const res = await httpsProbeRequest(url, proxyPort, 5500, 131072, 3);
      return {
        ok: res.status >= 200 && res.status < 400,
        status: res.status,
        body: res.body,
        headers: res.headers,
        finalUrl: res.finalUrl,
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        body: '',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });
}

/** 真实下载带宽测速（返回 Mbps，失败返回 -1） */
export async function probeDownloadSpeedMbps(proxyPort?: number): Promise<number> {
  try {
    const res = await httpsProbeRequest(
      'https://speed.cloudflare.com/__down?bytes=2000000',
      proxyPort,
      8000,
      4096,
    );
    if (res.status < 200 || res.status >= 400 || res.bytesRead <= 0) return -1;
    const mbps = (res.bytesRead * 8) / (res.durationMs / 1000) / 1_000_000;
    return Math.round(mbps * 10) / 10;
  } catch {
    return -1;
  }
}
