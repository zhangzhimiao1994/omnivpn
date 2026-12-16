/**
 * 桌面端应用内 GitHub 自动更新器（零浏览器跳转）
 * 优先走 Electron net.fetch（自动跟随系统代理），并内置多线路镜像自动回退、实时速率与取消下载
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app, net, shell } from 'electron';
import {
  APP_VERSION,
  buildUpdateCandidateUrls,
  parseGitHubReleaseToUpdateInfo,
} from '@omnivpn/core';
import type {
  AppUpdateInfo,
  PlatformOS,
  UpdateDownloadProgress,
  UpdaterConfig,
} from '@omnivpn/core';

let activeAbortController: AbortController | null = null;

export function cancelDesktopUpdateDownload(): void {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
}

async function fetchWithSystemProxy(
  url: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await net.fetch(url, init);
  } catch (err) {
    if (init.signal?.aborted) throw err;
    return await fetch(url, init);
  }
}

export async function checkDesktopUpdate(
  config: UpdaterConfig,
  platform: PlatformOS,
): Promise<AppUpdateInfo> {
  const currentVersion = app.isPackaged ? app.getVersion() : APP_VERSION;
  const repo = (config.githubRepo || 'zhangzhimiao1994/omnivpn').trim();
  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
  const headers: Record<string, string> = {
    'User-Agent': 'OmniVPN-Updater/1.0.9',
    Accept: 'application/vnd.github+json',
  };
  if (config.githubToken?.trim()) {
    headers.Authorization = `Bearer ${config.githubToken.trim()}`;
  }

  try {
    const res = await fetchWithSystemProxy(apiUrl, {
      headers,
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      const hint = res.status === 404 ? '（若仓库为私有，请填写 GitHub Token；公开仓库无需填写）' : '';
      return {
        currentVersion,
        latestVersion: currentVersion,
        hasUpdate: false,
        releaseNotes: '',
        error: `检查更新失败: HTTP ${res.status}${hint}`,
      };
    }
    const releaseJson = (await res.json()) as {
      tag_name?: string;
      body?: string;
      published_at?: string;
      assets?: Array<{ name: string; browser_download_url: string; size: number }>;
    };
    const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
    return parseGitHubReleaseToUpdateInfo({
      releaseJson,
      currentVersion,
      platform,
      arch,
      mirrorPrefix: config.mirrorPrefix,
    });
  } catch (err) {
    return {
      currentVersion,
      latestVersion: currentVersion,
      hasUpdate: false,
      releaseNotes: '',
      error: `检查更新异常: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function downloadAndInstallDesktopUpdate(params: {
  info: AppUpdateInfo;
  config: UpdaterConfig;
  onProgress?: (p: UpdateDownloadProgress) => void;
  onInstallerLaunched?: () => void;
}): Promise<{ ok: boolean; message: string }> {
  const { info, config, onProgress, onInstallerLaunched } = params;
  if (!info.downloadUrl || !info.assetName) {
    return { ok: false, message: '当前 Release 中未找到适配本系统的安装包' };
  }

  cancelDesktopUpdateDownload();
  const controller = new AbortController();
  activeAbortController = controller;

  const updateDir = path.join(os.tmpdir(), 'omnivpn-updates');
  fs.mkdirSync(updateDir, { recursive: true });
  const safeName = info.assetName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const targetFile = path.join(updateDir, safeName);
  const tmpFile = `${targetFile}.tmp`;

  const candidates = buildUpdateCandidateUrls(info.downloadUrl, config.mirrorPrefix);
  let lastErr = '网络连接失败';

  try {
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      if (!cand || controller.signal.aborted) break;
      try {
        onProgress?.({
          percent: 0,
          downloadedBytes: 0,
          totalBytes: info.assetSize || 0,
          speedBytesPerSec: 0,
          stage: `正在通过 ${cand.label} 连接...`,
          route: cand.label,
        });

        const headers: Record<string, string> = { 'User-Agent': 'OmniVPN-Updater/1.0.9' };
        if (config.githubToken?.trim() && !cand.isMirror) {
          headers.Authorization = `Bearer ${config.githubToken.trim()}`;
        }

        const connectTimeout = setTimeout(() => controller.abort(), 15000);
        let res: Response;
        try {
          res = await fetchWithSystemProxy(cand.url, {
            headers,
            signal: controller.signal,
          });
        } finally {
          clearTimeout(connectTimeout);
        }
        if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status}`);
        }
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('text/html')) {
          throw new Error('返回了网页而非安装包');
        }

        const contentLen = Number(res.headers.get('content-length') || 0);
        const totalBytes = contentLen > 0 ? contentLen : info.assetSize || 0;
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);

        const fileStream = fs.createWriteStream(tmpFile);
        const reader = res.body.getReader();
        let downloadedBytes = 0;
        let lastPct = -1;
        let lastEmitMs = 0;
        let lastSpeedBytes = 0;
        let lastSpeedMs = Date.now();
        let speedBytesPerSec = 0;

        const readWithTimeout = (timeoutMs: number) =>
          new Promise<ReadableStreamReadResult<Uint8Array>>((resolve, reject) => {
            const t = setTimeout(() => reject(new Error('下载卡顿超时，正在切换更快线路')), timeoutMs);
            reader.read().then(
              (r) => {
                clearTimeout(t);
                resolve(r);
              },
              (e) => {
                clearTimeout(t);
                reject(e);
              },
            );
          });

        try {
          while (true) {
            if (controller.signal.aborted) {
              await reader.cancel().catch(() => {});
              throw new Error('用户已取消下载');
            }
            const { done, value } = await readWithTimeout(12000);
            if (done) break;
            if (value) {
              fileStream.write(Buffer.from(value));
              downloadedBytes += value.byteLength;
              const now = Date.now();
              const percent = totalBytes > 0 ? Math.min(99, Math.round((downloadedBytes * 100) / totalBytes)) : 0;
              if (percent !== lastPct || now - lastEmitMs >= 250) {
                const dt = Math.max(1, now - lastSpeedMs);
                if (dt >= 250) {
                  speedBytesPerSec = Math.round(((downloadedBytes - lastSpeedBytes) * 1000) / dt);
                  lastSpeedBytes = downloadedBytes;
                  lastSpeedMs = now;
                }
                lastPct = percent;
                lastEmitMs = now;
                onProgress?.({
                  percent,
                  downloadedBytes,
                  totalBytes,
                  speedBytesPerSec,
                  stage: `正在通过 ${cand.label} 下载`,
                  route: cand.label,
                });
              }
            }
          }
          await new Promise<void>((resolve, reject) => {
            fileStream.on('error', reject);
            fileStream.end(() => resolve());
          });
        } catch (streamErr) {
          fileStream.destroy();
          throw streamErr;
        }

        if (downloadedBytes < 100_000) {
          throw new Error(`安装包体积异常（仅 ${downloadedBytes} 字节）`);
        }
        if (contentLen > 0 && downloadedBytes < contentLen * 0.95) {
          throw new Error(`下载不完整（${downloadedBytes} / ${contentLen}）`);
        }

        if (fs.existsSync(targetFile)) fs.unlinkSync(targetFile);
        fs.renameSync(tmpFile, targetFile);

        onProgress?.({
          percent: 100,
          downloadedBytes,
          totalBytes: totalBytes || downloadedBytes,
          speedBytesPerSec: 0,
          stage: '下载完成，正在拉起安装程序...',
          route: cand.label,
        });

        if (process.platform === 'linux') {
          try { fs.chmodSync(targetFile, 0o755); } catch { /* ignore */ }
        }

        // 直接在本地拉起安装程序/安装包，绝不打开浏览器跳转 GitHub
        const openErr = await shell.openPath(targetFile);
        if (openErr) {
          return { ok: false, message: `安装包已下载至 ${targetFile}，但自动拉起失败：${openErr}` };
        }
        onInstallerLaunched?.();
        return { ok: true, message: `已下载并启动新版安装程序：${safeName}` };
      } catch (err) {
        try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch { /* ignore */ }
        if (controller.signal.aborted) {
          return { ok: false, message: '已取消下载' };
        }
        lastErr = `${cand.label}: ${err instanceof Error ? err.message : String(err)}`;
        if (i + 1 < candidates.length) {
          onProgress?.({
            percent: 0,
            downloadedBytes: 0,
            totalBytes: info.assetSize || 0,
            speedBytesPerSec: 0,
            stage: `${cand.label}失败，正在自动切换下一线路...`,
            route: cand.label,
          });
        }
      }
    }

    if (controller.signal.aborted) {
      return { ok: false, message: '已取消下载' };
    }
    return {
      ok: false,
      message: `所有线路均下载失败（${lastErr}）。建议先连接 VPN 或在下方填写镜像前缀后重试`,
    };
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}
