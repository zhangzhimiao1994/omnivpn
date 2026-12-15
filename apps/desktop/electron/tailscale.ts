/**
 * Tailscale 异地组网 CLI 控制器
 * 对接本机 tailscale 命令：查询设备拓扑、一键启停、切换 Exit Node、开启/关闭子网路由访问家庭 NAS
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import type { TailscalePeer, TailscaleStatus } from '@omnivpn/core';

const execFileAsync = promisify(execFile);

function findTailscaleBin(): string | null {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Tailscale\\tailscale.exe',
          'C:\\Program Files (x86)\\Tailscale\\tailscale.exe',
          'tailscale.exe',
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Tailscale.app/Contents/MacOS/Tailscale',
            '/opt/homebrew/bin/tailscale',
            '/usr/local/bin/tailscale',
            'tailscale',
          ]
        : ['/usr/bin/tailscale', '/usr/local/bin/tailscale', 'tailscale'];

  for (const c of candidates) {
    if (c.includes('/') || c.includes('\\')) {
      if (fs.existsSync(c)) return c;
    } else {
      return c;
    }
  }
  return null;
}

async function runTailscale(args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  const bin = findTailscaleBin();
  if (!bin) return { ok: false, stdout: '', stderr: '未检测到 Tailscale CLI' };
  try {
    const { stdout, stderr } = await execFileAsync(bin, args, { timeout: 10000, windowsHide: true });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message?: string; code?: string };
    return {
      ok: false,
      stdout: e.stdout?.trim() || '',
      stderr: e.stderr?.trim() || e.message || '执行失败',
    };
  }
}

export async function getTailscaleStatus(): Promise<TailscaleStatus> {
  const res = await runTailscale(['status', '--json']);
  if (!res.ok) {
    const notInstalled = /ENOENT|not recognized|未检测到/i.test(res.stderr);
    return {
      installed: !notInstalled,
      running: false,
      backendState: notInstalled ? 'NotInstalled' : 'Stopped',
      peers: [],
      error: notInstalled
        ? '本机尚未安装 Tailscale CLI（可前往 tailscale.com 安装，或使用 sing-box 原生 Tailscale 端点）'
        : res.stderr,
    };
  }

  try {
    const data = JSON.parse(res.stdout) as {
      Version?: string;
      BackendState?: string;
      Self?: Record<string, unknown>;
      Peer?: Record<string, Record<string, unknown>>;
      ExitNodeStatus?: { ID?: string };
    };

    const mapPeer = (raw: Record<string, unknown>): TailscalePeer => ({
      id: String(raw.ID || raw.PublicKey || ''),
      hostName: String(raw.HostName || 'Unknown'),
      dnsName: String(raw.DNSName || '').replace(/\.$/, ''),
      tailscaleIps: Array.isArray(raw.TailscaleIPs) ? raw.TailscaleIPs.map(String) : [],
      os: String(raw.OS || ''),
      online: Boolean(raw.Online),
      exitNode: Boolean(raw.ExitNode),
      exitNodeOption: Boolean(raw.ExitNodeOption),
      relay: raw.Relay ? String(raw.Relay) : undefined,
      rxBytes: typeof raw.RxBytes === 'number' ? raw.RxBytes : undefined,
      txBytes: typeof raw.TxBytes === 'number' ? raw.TxBytes : undefined,
    });

    const self = data.Self ? mapPeer(data.Self) : undefined;
    const peers = data.Peer ? Object.values(data.Peer).map(mapPeer) : [];
    const currentExitNodeId =
      data.ExitNodeStatus?.ID || peers.find((p) => p.exitNode)?.id || undefined;

    return {
      installed: true,
      running: data.BackendState === 'Running',
      backendState: data.BackendState || 'Unknown',
      version: data.Version,
      self,
      peers,
      currentExitNodeId,
    };
  } catch (err) {
    return {
      installed: true,
      running: false,
      backendState: 'ParseError',
      peers: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function tailscaleToggle(up: boolean, authKey?: string): Promise<TailscaleStatus> {
  const args = up
    ? authKey?.trim()
      ? ['up', '--auth-key', authKey.trim()]
      : ['up']
    : ['down'];
  const r = await runTailscale(args);
  const status = await getTailscaleStatus();
  if (!r.ok && r.stderr) status.error = r.stderr;
  return status;
}

export async function tailscaleSetExitNode(exitNodeIp: string): Promise<TailscaleStatus> {
  const r = await runTailscale(['set', `--exit-node=${exitNodeIp.trim()}`]);
  const status = await getTailscaleStatus();
  if (!r.ok && r.stderr) status.error = r.stderr;
  return status;
}

export async function tailscaleSetAcceptRoutes(accept: boolean): Promise<TailscaleStatus> {
  const r = await runTailscale(['set', `--accept-routes=${accept ? 'true' : 'false'}`]);
  const status = await getTailscaleStatus();
  status.acceptRoutes = accept;
  if (!r.ok && r.stderr) status.error = r.stderr;
  return status;
}
