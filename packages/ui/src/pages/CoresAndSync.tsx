/**
 * 多内核调度中心 + 六端零知识加密云同步（支持 GitHub Gist 自动建库 / WebDAV / 自建 OmniSync 与扫码一键配对）
 */
import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  CloudDownload,
  CloudUpload,
  Cpu,
  Download,
  Laptop,
  Lock,
  QrCode,
  Smartphone,
} from 'lucide-react';
import { decodeSyncPairingUri, encodeSyncPairingUri } from '@omnivpn/core';
import type { AppSettings, AppStateSnapshot, CoreType } from '@omnivpn/core';
import { QrCodeModal } from '../components/QrCodeModal';

interface Props {
  state: AppStateSnapshot;
  onDownloadCore: (core: CoreType) => Promise<void>;
  onSaveSettings: (settings: AppSettings) => void;
  onSyncPush: () => Promise<void>;
  onSyncPull: () => Promise<void>;
}

const SIX_PLATFORMS = [
  { name: 'Windows 桌面端', tech: 'Electron + 内置 sing-box + 系统代理 + TUN', path: 'apps/desktop', status: '已就绪' },
  { name: 'macOS 桌面端', tech: 'Electron + arm64/x64 内置 sing-box', path: 'apps/desktop', status: '已就绪' },
  { name: 'Linux / NAS / OpenWrt', tech: 'AppImage/deb + Daemon + Docker + fw4', path: 'apps/linux-daemon', status: '已就绪' },
  { name: 'Android 安卓端', tech: 'Kotlin + libsingbox.so + TUN + 悬浮窗 + 扫码', path: 'apps/android', status: '已就绪' },
  { name: 'iOS 苹果端', tech: 'SwiftUI + NEPacketTunnelProvider + Libbox', path: 'apps/ios', status: '已就绪 (.ipa)' },
  { name: 'HarmonyOS NEXT 鸿蒙端', tech: 'ArkTS + VpnExtensionAbility + NAPI', path: 'apps/harmonyos', status: '源码工程' },
];

export const CoresAndSync: React.FC<Props> = ({
  state,
  onDownloadCore,
  onSaveSettings,
  onSyncPush,
  onSyncPull,
}) => {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [pairingQr, setPairingQr] = useState<string | null>(null);
  const [showPastePair, setShowPastePair] = useState(false);
  const [pairInput, setPairInput] = useState('');
  const [pairMsg, setPairMsg] = useState<string | null>(null);

  const sync = state.settings.sync;

  const updateSync = (patch: Partial<AppSettings['sync']>) => {
    onSaveSettings({
      ...state.settings,
      sync: { ...sync, ...patch },
    });
  };

  const handleDownload = async (core: CoreType) => {
    setDownloading(core);
    try {
      await onDownloadCore(core);
    } finally {
      setDownloading(null);
    }
  };

  const handleSync = async (dir: 'push' | 'pull') => {
    setSyncing(true);
    try {
      if (dir === 'push') await onSyncPush();
      else await onSyncPull();
    } finally {
      setSyncing(false);
    }
  };

  const handleImportPairingCode = async (raw: string) => {
    const decoded = decodeSyncPairingUri(raw);
    if (!decoded) {
      setPairMsg('配对码格式无效，需以 omnivpn-sync:// 开头');
      return;
    }
    updateSync(decoded);
    setPairInput('');
    setShowPastePair(false);
    setPairMsg('已自动写入多端同步参数，正在拉取云端配置...');
    setTimeout(() => {
      handleSync('pull').catch(() => {});
    }, 300);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">多内核管理与多端加密云同步</h1>
        <p className="text-xs text-slate-400">
          统一调度 sing-box / Mihomo / Xray / WireGuard / AmneziaWG / OpenVPN，并通过 PBKDF2 + AES-256-GCM 零知识加密同步至所有设备
        </p>
      </div>

      {/* 多端零知识加密云同步（置顶方便配置） */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              多端端到端加密云同步（PBKDF2 + AES-256-GCM）
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              本地加密后再上传，云端只存密文；一台设备配好后点「生成配对二维码」，其他设备扫码即可秒同步
              {sync.lastSyncedAt ? ` · 上次同步：${new Date(sync.lastSyncedAt).toLocaleString()}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={syncing}
              onClick={() => handleSync('push')}
              className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-xs px-3.5 py-1.5 rounded-xl"
            >
              <CloudUpload className="w-4 h-4" />
              {syncing ? '同步中...' : '加密推送'}
            </button>
            <button
              disabled={syncing}
              onClick={() => handleSync('pull')}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs px-3.5 py-1.5 rounded-xl"
            >
              <CloudDownload className="w-4 h-4 text-cyan-400" />
              拉取合并
            </button>
            <button
              onClick={() => setPairingQr(encodeSyncPairingUri(sync))}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs px-3 py-1.5 rounded-xl text-emerald-300"
            >
              <QrCode className="w-4 h-4" />
              生成配对二维码
            </button>
            <button
              onClick={() => {
                if (window.omniAndroidBridge) {
                  window.omniAndroidBridge.invoke('scanQrCode', '{}');
                } else {
                  setShowPastePair((v) => !v);
                }
              }}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs px-3 py-1.5 rounded-xl text-cyan-300"
            >
              <ClipboardPaste className="w-4 h-4" />
              {window.omniAndroidBridge ? '扫码配对' : '导入配对码'}
            </button>
          </div>
        </div>

        {/* 3 步快速指引 */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl px-3.5 py-2.5 text-[11px] text-slate-300 space-y-1">
          {sync.provider === 'gist' && (
            <div>
              <span className="text-cyan-400 font-semibold">最简用法（GitHub Gist，免费无需自建服务器）：</span>
              ① 填一个勾选了 <code className="text-emerald-300">gist</code> 权限的 GitHub Token；② 设一个加密口令；③ 点「加密推送」自动创建私有 Gist；④ 点「生成配对二维码」，手机扫一下就完成配对。
            </div>
          )}
          {sync.provider === 'webdav' && (
            <div>
              <span className="text-cyan-400 font-semibold">WebDAV 用法（坚果云 / Nextcloud / 群晖 NAS）：</span>
              先在网盘新建一个目录（如 <code className="text-emerald-300">OmniVPN</code>），填入 WebDAV 地址（坚果云例：<code className="text-emerald-300">https://dav.jianguoyun.com/dav/OmniVPN</code>）、账号、应用密码和加密口令即可。
            </div>
          )}
          {sync.provider === 'omnisync' && (
            <div>
              <span className="text-cyan-400 font-semibold">自建 OmniSync 中枢：</span>
              在 VPS/NAS 运行仓库中的 <code className="text-emerald-300">sync-server</code>（默认端口 8787），填入公网或内网地址、保险库 ID 和加密口令即可。
            </div>
          )}
        </div>

        {/* 动态参数表单 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">同步通道</span>
            <select
              value={sync.provider}
              onChange={(e) => updateSync({ provider: e.target.value as AppSettings['sync']['provider'] })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2"
            >
              <option value="gist">GitHub Gist（推荐，免费免自建）</option>
              <option value="webdav">WebDAV（坚果云 / Nextcloud / 群晖）</option>
              <option value="omnisync">自建 OmniSync 零知识中枢</option>
            </select>
          </label>

          {sync.provider !== 'gist' && (
            <label className="space-y-1">
              <span className="text-slate-400">
                {sync.provider === 'webdav' ? 'WebDAV 目录地址' : 'OmniSync 服务端地址'}
              </span>
              <input
                value={sync.endpoint}
                onChange={(e) => updateSync({ endpoint: e.target.value })}
                placeholder={sync.provider === 'webdav' ? 'https://dav.jianguoyun.com/dav/OmniVPN' : 'http://your-vps:8787'}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 font-mono"
              />
            </label>
          )}

          {sync.provider === 'webdav' && (
            <label className="space-y-1">
              <span className="text-slate-400">WebDAV 用户名 / 邮箱</span>
              <input
                value={sync.username || ''}
                onChange={(e) => updateSync({ username: e.target.value })}
                placeholder="your-email@example.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2"
              />
            </label>
          )}

          <label className="space-y-1">
            <span className="text-slate-400">
              {sync.provider === 'gist'
                ? 'GitHub Token (gist 权限)'
                : sync.provider === 'webdav'
                  ? 'WebDAV 应用密码'
                  : '访问 Token（可选）'}
            </span>
            <input
              type="password"
              value={sync.token || ''}
              onChange={(e) => updateSync({ token: e.target.value })}
              placeholder={sync.provider === 'gist' ? 'ghp_xxxx...' : '应用密码或 Token'}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 font-mono"
            />
          </label>

          {sync.provider !== 'webdav' && (
            <label className="space-y-1">
              <span className="text-slate-400">
                {sync.provider === 'gist' ? 'Gist ID（首次留空自动创建）' : '保险库 ID'}
              </span>
              <input
                value={sync.vaultId || ''}
                onChange={(e) => updateSync({ vaultId: e.target.value })}
                placeholder={sync.provider === 'gist' ? '首次推送自动生成' : 'default'}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 font-mono"
              />
            </label>
          )}

          <label className="space-y-1">
            <span className="text-slate-400">端到端加密口令（本地加解密）</span>
            <input
              type="password"
              value={sync.encryptionPassphrase}
              onChange={(e) => updateSync({ encryptionPassphrase: e.target.value })}
              placeholder="至少 4 位，所有设备一致"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2"
            />
          </label>
        </div>

        {/* 桌面端粘贴配对码输入框 */}
        {showPastePair && (
          <div className="flex flex-wrap gap-2 text-xs pt-2 border-t border-slate-800">
            <input
              value={pairInput}
              onChange={(e) => setPairInput(e.target.value)}
              placeholder="粘贴来自另一台设备的 omnivpn-sync://... 配对码"
              className="flex-1 min-w-[220px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono"
            />
            <button
              onClick={() => handleImportPairingCode(pairInput)}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold"
            >
              确认配对并拉取
            </button>
          </div>
        )}
        {pairMsg && <div className="text-xs text-cyan-300">{pairMsg}</div>}
      </div>

      {/* 多内核矩阵 */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            底层代理与 VPN 内核引擎
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">调度策略：</span>
            <select
              value={state.settings.preferredCore}
              onChange={(e) =>
                onSaveSettings({
                  ...state.settings,
                  preferredCore: e.target.value as AppSettings['preferredCore'],
                })
              }
              className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1"
            >
              <option value="auto">智能自动选择最优内核（推荐）</option>
              <option value="sing-box">强制 sing-box</option>
              <option value="mihomo">强制 Mihomo (Clash Meta)</option>
              <option value="xray">强制 Xray-core</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {state.cores.map((c) => (
            <div key={c.core} className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-sm">{c.displayName}</div>
                {c.installed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    {c.version || '已就绪'}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">未安装</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {c.supportedProtocols.slice(0, 8).map((p) => (
                  <span key={p} className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                    {p}
                  </span>
                ))}
              </div>
              <button
                disabled={downloading === c.core}
                onClick={() => handleDownload(c.core)}
                className="w-full flex items-center justify-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 py-1.5 rounded-lg transition"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                {downloading === c.core ? '正在拉取...' : c.installed ? '检查更新 / 重新拉取' : '一键下载安装'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 全平台客户端状态矩阵 */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-violet-400" />
          全平台客户端同步矩阵（共享 @omnivpn/core + @omnivpn/ui）
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {SIX_PLATFORMS.map((p) => (
            <div key={p.name} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-cyan-400" />
                  {p.name}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-300">
                  {p.status}
                </span>
              </div>
              <div className="text-slate-400">{p.tech}</div>
              <div className="text-[10px] font-mono text-slate-500">{p.path}</div>
            </div>
          ))}
        </div>
      </div>

      {pairingQr && (
        <QrCodeModal
          title="跨端同步配对二维码"
          subtitle="用另一台设备的 OmniVPN 扫码或复制下方链接导入即可自动同步（含加密口令，请勿外泄）"
          value={pairingQr}
          onClose={() => setPairingQr(null)}
        />
      )}
    </div>
  );
};
