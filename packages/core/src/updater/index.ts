/**
 * 应用内 GitHub Releases 自动更新引擎（不跳转浏览器）
 * 支持版本比较、按平台自动匹配安装包资产、镜像前缀加速与可选私有仓库 Token
 */
import type { PlatformOS } from '../types/index.js';

export const APP_VERSION = '1.0.13';

export const DEFAULT_GITHUB_MIRRORS = [
  'https://ghfast.top/',
  'https://gh-proxy.com/',
] as const;

export interface UpdaterConfig {
  enabled: boolean;
  githubRepo: string;    // 如 zhangzhimiao1994/omnivpn
  mirrorPrefix?: string; // 可选下载加速前缀，如 https://ghfast.top/
  githubToken?: string;  // 私有仓库访问 Token，公开仓库留空即可
}

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseNotes: string;
  assetName?: string;
  downloadUrl?: string;
  assetSize?: number;
  publishedAt?: string;
  error?: string;
}

export interface UpdateDownloadProgress {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  speedBytesPerSec?: number;
  stage?: string;
  route?: string;
}

/** Semver 版本号比较：a > b 返回 1，a < b 返回 -1，相等返回 0 */
export function compareSemver(a: string, b: string): number {
  const pa = a.trim().replace(/^v/i, '').split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.trim().replace(/^v/i, '').split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

/** 按当前平台与 CPU 架构从 Release 资产列表中挑出最匹配的安装包 */
export function selectReleaseAssetForPlatform(
  assets: GitHubReleaseAsset[],
  platform: PlatformOS,
  arch: 'arm64' | 'x64' = 'x64',
): GitHubReleaseAsset | undefined {
  const lower = (s: string) => s.toLowerCase();
  if (platform === 'android') {
    if (arch === 'arm64') {
      return (
        assets.find((a) => lower(a.name).includes('arm64') && lower(a.name).endsWith('.apk')) ||
        assets.find((a) => lower(a.name).endsWith('.apk'))
      );
    }
    return (
      assets.find(
        (a) =>
          lower(a.name).endsWith('.apk') &&
          !lower(a.name).includes('arm64') &&
          !lower(a.name).includes('armeabi') &&
          !lower(a.name).includes('x86'),
      ) || assets.find((a) => lower(a.name).endsWith('.apk'))
    );
  }
  if (platform === 'windows') {
    return (
      assets.find((a) => lower(a.name).includes('setup') && lower(a.name).endsWith('.exe')) ||
      assets.find((a) => lower(a.name).endsWith('.exe'))
    );
  }
  if (platform === 'macos') {
    return (
      assets.find((a) => lower(a.name).includes(arch) && lower(a.name).endsWith('.dmg')) ||
      assets.find((a) => lower(a.name).endsWith('.dmg'))
    );
  }
  if (platform === 'linux') {
    return (
      assets.find((a) => lower(a.name).endsWith('.appimage')) ||
      assets.find((a) => lower(a.name).endsWith('.deb'))
    );
  }
  if (platform === 'ios') {
    return (
      assets.find((a) => lower(a.name).endsWith('.ipa') && !lower(a.name).includes('unsigned')) ||
      assets.find((a) => lower(a.name).endsWith('.ipa'))
    );
  }
  return undefined;
}

/** 拼接可选镜像加速前缀 */
export function buildUpdateDownloadUrl(rawUrl: string, mirrorPrefix?: string): string {
  const prefix = (mirrorPrefix || '').trim();
  if (!prefix) return rawUrl;
  return `${prefix.replace(/\/$/, '')}/${rawUrl}`;
}

/** 生成按优先级排序的多线路更新候选地址（自定义镜像 / GitHub 直连 / 内置加速镜像） */
export function buildUpdateCandidateUrls(
  rawUrl: string,
  mirrorPrefix?: string,
): Array<{ url: string; label: string; isMirror: boolean }> {
  const trimmed = rawUrl.trim();
  const candidates: Array<{ url: string; label: string; isMirror: boolean }> = [];
  const seen = new Set<string>();
  const add = (url: string, label: string, isMirror: boolean) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    candidates.push({ url, label, isMirror });
  };

  const ghIdx = trimmed.indexOf('https://github.com/');
  const pureGithubUrl = ghIdx >= 0 ? trimmed.slice(ghIdx) : '';
  const prefix = (mirrorPrefix || '').trim();

  if (prefix) {
    const withPrefix = trimmed.startsWith(prefix.replace(/\/$/, ''))
      ? trimmed
      : buildUpdateDownloadUrl(pureGithubUrl || trimmed, prefix);
    add(withPrefix, '自定义镜像', true);
  }

  add(pureGithubUrl || trimmed, 'GitHub 直连', false);

  if (pureGithubUrl) {
    for (const mirror of DEFAULT_GITHUB_MIRRORS) {
      let host: string = mirror;
      try {
        host = new URL(mirror).hostname;
      } catch { /* ignore */ }
      add(`${mirror.replace(/\/$/, '')}/${pureGithubUrl}`, `加速镜像 ${host}`, true);
    }
  }

  return candidates;
}

/** 解析 GitHub Releases API JSON 为标准 AppUpdateInfo */
export function parseGitHubReleaseToUpdateInfo(params: {
  releaseJson: {
    tag_name?: string;
    body?: string;
    published_at?: string;
    assets?: GitHubReleaseAsset[];
  };
  currentVersion?: string;
  platform: PlatformOS;
  arch?: 'arm64' | 'x64';
  mirrorPrefix?: string;
}): AppUpdateInfo {
  const currentVersion = (params.currentVersion || APP_VERSION).replace(/^v/i, '');
  const latestVersion = (params.releaseJson.tag_name || currentVersion).replace(/^v/i, '');
  const asset = selectReleaseAssetForPlatform(params.releaseJson.assets || [], params.platform, params.arch);

  return {
    currentVersion,
    latestVersion,
    hasUpdate: compareSemver(latestVersion, currentVersion) > 0,
    releaseNotes: params.releaseJson.body || '',
    assetName: asset?.name,
    downloadUrl: asset ? buildUpdateDownloadUrl(asset.browser_download_url, params.mirrorPrefix) : undefined,
    assetSize: asset?.size,
    publishedAt: params.releaseJson.published_at,
  };
}
