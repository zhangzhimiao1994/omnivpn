/**
 * 桌面端应用内 GitHub 自动更新器（零浏览器跳转）
 * 直接调用 GitHub Releases API 检测版本，流式下载安装包到本地临时目录并触发本地安装程序
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app, shell } from 'electron';
import {
  APP_VERSION,
  parseGitHubReleaseToUpdateInfo,
} from '@omnivpn/core';
import type {
  AppUpdateInfo,
  PlatformOS,
  UpdateDownloadProgress,
  UpdaterConfig,
} from '@omnivpn/core';

export async function checkDesktopUpdate(
  config: UpdaterConfig,
  platform: PlatformOS,
): Promise<AppUpdateInfo> {
  const currentVersion = app.isPackaged ? app.getVersion() : APP_VERSION;
  const repo = (config.githubRepo || 'zhangzhimiao1994/omnivpn').trim();
  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
  const headers: Record<string, string> = {
    'User-Agent': 'OmniVPN-Updater',
    Accept: 'application/vnd.github+json',
  };
  if (config.githubToken?.trim()) {
    headers.Authorization = `Bearer ${config.githubToken.trim()}`;
  }

  try {
    const res = await fetch(apiUrl, { headers, signal: AbortSignal.timeout(12000) });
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
}): Promise<{ ok: boolean; message: string }> {
  const { info, config, onProgress } = params;
  if (!info.downloadUrl || !info.assetName) {
    return { ok: false, message: '当前 Release 中未找到适配本系统的安装包' };
  }

  try {
    const headers: Record<string, string> = { 'User-Agent': 'OmniVPN-Updater' };
    if (config.githubToken?.trim()) {
      headers.Authorization = `Bearer ${config.githubToken.trim()}`;
    }

    const res = await fetch(info.downloadUrl, { headers, signal: AbortSignal.timeout(180000) });
    if (!res.ok || !res.body) {
      return { ok: false, message: `下载安装包失败: HTTP ${res.status}` };
    }

    const totalBytes = Number(res.headers.get('content-length') || info.assetSize || 0);
    const updateDir = path.join(os.tmpdir(), 'omnivpn-updates');
    fs.mkdirSync(updateDir, { recursive: true });
    const safeName = info.assetName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const targetFile = path.join(updateDir, safeName);

    const fileStream = fs.createWriteStream(targetFile);
    const reader = res.body.getReader();
    let downloadedBytes = 0;
    let lastPct = -1;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        fileStream.write(Buffer.from(value));
        downloadedBytes += value.byteLength;
        const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes * 100) / totalBytes)) : 0;
        if (percent !== lastPct) {
          lastPct = percent;
          onProgress?.({ percent, downloadedBytes, totalBytes });
        }
      }
    }
    await new Promise<void>((resolve) => fileStream.end(resolve));
    onProgress?.({ percent: 100, downloadedBytes, totalBytes: totalBytes || downloadedBytes });

    if (process.platform === 'linux') {
      try { fs.chmodSync(targetFile, 0o755); } catch { /* ignore */ }
    }

    // 直接在本地拉起安装程序/安装包，绝不打开浏览器跳转 GitHub
    const openErr = await shell.openPath(targetFile);
    if (openErr) {
      return { ok: false, message: `安装包已下载至 ${targetFile}，但自动拉起失败：${openErr}` };
    }
    return { ok: true, message: `已下载并启动新版安装程序：${safeName}` };
  } catch (err) {
    return { ok: false, message: `更新下载失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}
