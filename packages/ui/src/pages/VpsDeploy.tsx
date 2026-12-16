/**
 * 自托管 VPN 服务器中心（托管本机 + 远程自有 VPS 多协议共存 + 多用户凭证分发 + 快捷 SSH 部署）
 */
import React, { useState } from 'react';
import {
  Check,
  Code,
  Copy,
  Play,
  Plus,
  QrCode,
  Rocket,
  Server,
  Square,
  Terminal,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { createDefaultHostedServer, createHostedUser } from '@omnivpn/core';
import type { AppStateSnapshot, HostedServerProfile, VpsDeployConfig } from '@omnivpn/core';
import { QrCodeModal } from '../components/QrCodeModal';

interface Props {
  state: AppStateSnapshot;
  onSaveHostedServer: (server: HostedServerProfile) => Promise<void>;
  onDeleteHostedServer: (serverId: string) => Promise<void>;
  onStartLocalServer: (serverId: string) => Promise<void>;
  onStopLocalServer: (serverId: string) => Promise<void>;
  onDeployRemoteServer: (serverId: string, onOutput: (chunk: string) => void) => Promise<{ ok: boolean; logs: string; error?: string }>;
  onGenerateBundle: (serverId: string, userId: string) => Promise<{
    uris: string[];
    base64Sub: string;
    singBoxServerJson: string;
    dockerComposeYaml: string;
    firewallCommands: string;
  }>;
  onImportUris: (urisText: string, groupName: string) => Promise<void>;
  onPreviewScript: (cfg: VpsDeployConfig) => Promise<string>;
  onDeployQuickVps: (cfg: VpsDeployConfig, onOutput: (chunk: string) => void) => Promise<{ ok: boolean; logs: string; error?: string }>;
}

export const VpsDeploy: React.FC<Props> = ({
  state,
  onSaveHostedServer,
  onDeleteHostedServer,
  onStartLocalServer,
  onStopLocalServer,
  onDeployRemoteServer,
  onGenerateBundle,
  onImportUris,
  onPreviewScript,
  onDeployQuickVps,
}) => {
  const [subTab, setSubTab] = useState<'hosting' | 'quick-ssh'>('hosting');
  const [selectedServerId, setSelectedServerId] = useState<string>(state.hostedServers[0]?.id || '');
  const [newUserName, setNewUserName] = useState('');
  const [bundlePreview, setBundlePreview] = useState<{
    userName: string;
    uris: string[];
    base64Sub: string;
    singBoxServerJson: string;
    dockerComposeYaml: string;
    firewallCommands: string;
  } | null>(null);
  const [qrTarget, setQrTarget] = useState<{ title: string; value: string } | null>(null);
  const [deployLogs, setDeployLogs] = useState('');
  const [running, setRunning] = useState(false);

  // 快捷单协议部署表单
  const [quickCfg, setQuickCfg] = useState<VpsDeployConfig>({
    host: '',
    port: 22,
    username: 'root',
    authType: 'password',
    password: '',
    protocol: 'vless-reality',
    listenPort: 443,
    sniDomain: 'www.microsoft.com',
    nodeRemark: '我的自建VPS',
  });
  const [scriptPreview, setScriptPreview] = useState('');

  const selectedServer = state.hostedServers.find((s) => s.id === selectedServerId) || state.hostedServers[0];

  const handleCreateServer = async (mode: 'local' | 'remote-vps') => {
    const srv = createDefaultHostedServer(mode, mode === 'local' ? '127.0.0.1' : '');
    await onSaveHostedServer(srv);
    setSelectedServerId(srv.id);
  };

  const handleAddUser = async () => {
    if (!selectedServer || !newUserName.trim()) return;
    const updated: HostedServerProfile = {
      ...selectedServer,
      users: [...selectedServer.users, createHostedUser(newUserName.trim(), selectedServer.users.length + 2)],
    };
    await onSaveHostedServer(updated);
    setNewUserName('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Server className="w-5 h-5 text-cyan-400" />
            自托管 VPN 服务器中心
          </h1>
          <p className="text-xs text-slate-400">
            一键把本机或自有 VPS 变为多协议 VPN 服务器（VLESS Reality + Hysteria2 + SS2022 + Trojan + TUIC + AnyTLS + AmneziaWG），支持多用户签发与六端私有订阅分发
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            onClick={() => setSubTab('hosting')}
            className={`px-3.5 py-2 rounded-xl ${subTab === 'hosting' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'bg-slate-800'}`}
          >
            我的自托管服务器 ({state.hostedServers.length})
          </button>
          <button
            onClick={() => setSubTab('quick-ssh')}
            className={`px-3.5 py-2 rounded-xl ${subTab === 'quick-ssh' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'bg-slate-800'}`}
          >
            快捷单协议 SSH 部署
          </button>
        </div>
      </div>

      {subTab === 'hosting' ? (
        <div className="space-y-5">
          {/* 创建按钮条 */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleCreateServer('local')}
              className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs px-4 py-2 rounded-xl"
            >
              <Plus className="w-4 h-4" />
              新建本机托管 VPN 服务器（Win/Mac/Linux/NAS）
            </button>
            <button
              onClick={() => handleCreateServer('remote-vps')}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs px-4 py-2 rounded-xl"
            >
              <Server className="w-4 h-4 text-emerald-400" />
              托管远程自有 VPS（多协议同机共存）
            </button>
          </div>

          {state.hostedServers.length === 0 ? (
            <div className="glass-card p-10 text-center space-y-2 text-xs text-slate-400">
              <p>你还没有创建自托管 VPN 服务器。</p>
              <p>点击上方按钮即可在 10 秒内把本机或海外 VPS 配置为支持多用户、多协议、Docker/Systemd 一键运行的专属 VPN 服务端。</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* 左侧服务器列表 */}
              <div className="space-y-2">
                {state.hostedServers.map((srv) => (
                  <div
                    key={srv.id}
                    onClick={() => setSelectedServerId(srv.id)}
                    className={`glass-card p-4 cursor-pointer transition text-xs space-y-1.5 ${
                      selectedServer?.id === srv.id ? 'border-cyan-400 ring-1 ring-cyan-400/40' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate">{srv.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] ${srv.running ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                        {srv.running ? '运行中' : srv.mode === 'local' ? '本机托管' : '远程 VPS'}
                      </span>
                    </div>
                    <div className="text-slate-400 font-mono">{srv.publicHost || '未填写公网 IP'}</div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span>已启用 {srv.protocols.filter((p) => p.enabled).length} 协议 · {srv.users.length} 用户</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDeleteHostedServer(srv.id); }}
                        className="hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 右侧托管服务器详情与控制 */}
              {selectedServer && (
                <div className="lg:col-span-2 space-y-4">
                  <div className="glass-card p-5 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-bold text-sm">服务器参数与启停控制</h2>
                      <div className="flex gap-2">
                        {selectedServer.mode === 'local' ? (
                          selectedServer.running ? (
                            <button
                              onClick={() => onStopLocalServer(selectedServer.id)}
                              className="flex items-center gap-1.5 bg-rose-500/20 text-rose-300 border border-rose-500/40 px-3.5 py-1.5 rounded-xl"
                            >
                              <Square className="w-3.5 h-3.5" /> 停止本机服务
                            </button>
                          ) : (
                            <button
                              onClick={() => onStartLocalServer(selectedServer.id)}
                              className="flex items-center gap-1.5 bg-emerald-500 text-slate-950 font-semibold px-3.5 py-1.5 rounded-xl"
                            >
                              <Play className="w-3.5 h-3.5" /> 启动本机 VPN 服务器
                            </button>
                          )
                        ) : (
                          <button
                            disabled={running}
                            onClick={async () => {
                              setRunning(true);
                              setDeployLogs('[OmniVPN 自托管] 正在通过 SSH 推送多协议服务端配置并重载...\n');
                              try {
                                const res = await onDeployRemoteServer(selectedServer.id, (c) => setDeployLogs((p) => p + c));
                                if (!res.ok && res.error) setDeployLogs((p) => `${p}\n[提示] ${res.error}\n${res.logs}`);
                              } finally {
                                setRunning(false);
                              }
                            }}
                            className="flex items-center gap-1.5 bg-cyan-500 text-slate-950 font-semibold px-3.5 py-1.5 rounded-xl"
                          >
                            <Rocket className="w-3.5 h-3.5" /> SSH 一键部署 / 热更新多用户
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <label className="space-y-1">
                        <span className="text-slate-400">服务器名称</span>
                        <input
                          value={selectedServer.name}
                          onChange={(e) => onSaveHostedServer({ ...selectedServer, name: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">公网 IP / 域名（客户端连接地址）</span>
                        <input
                          value={selectedServer.publicHost}
                          onChange={(e) => onSaveHostedServer({ ...selectedServer, publicHost: e.target.value, sshHost: e.target.value })}
                          placeholder="例如：45.67.89.10 或 vpn.yourdomain.com"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono"
                        />
                      </label>
                      {selectedServer.mode === 'remote-vps' && (
                        <label className="space-y-1">
                          <span className="text-slate-400">SSH Root 密码</span>
                          <input
                            type="password"
                            value={selectedServer.sshPassword || ''}
                            onChange={(e) => onSaveHostedServer({ ...selectedServer, sshPassword: e.target.value })}
                            placeholder="用于一键推送与热更新"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
                          />
                        </label>
                      )}
                    </div>

                    {/* 多协议同机共存开关 */}
                    <div className="space-y-2">
                      <div className="font-semibold text-slate-300">多协议入站槽位（同机自由勾选共存）：</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {selectedServer.protocols.map((slot, idx) => (
                          <div key={slot.protocol} className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={slot.enabled}
                                onChange={(e) => {
                                  const next = selectedServer.protocols.map((p, i) =>
                                    i === idx ? { ...p, enabled: e.target.checked } : p,
                                  );
                                  onSaveHostedServer({ ...selectedServer, protocols: next });
                                }}
                                className="accent-cyan-400"
                              />
                              <span className="font-mono font-semibold uppercase">{slot.protocol}</span>
                            </label>
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-500">端口</span>
                              <input
                                type="number"
                                value={slot.listenPort}
                                onChange={(e) => {
                                  const next = selectedServer.protocols.map((p, i) =>
                                    i === idx ? { ...p, listenPort: Number(e.target.value) || p.listenPort } : p,
                                  );
                                  onSaveHostedServer({ ...selectedServer, protocols: next });
                                }}
                                className="w-20 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-right font-mono"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 多用户凭证与客户端分发 */}
                  <div className="glass-card p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-400" />
                        多用户凭证与六端客户端分发（{selectedServer.users.length} 个设备/用户）
                      </h3>
                    </div>

                    <div className="flex gap-2">
                      <input
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        placeholder="新增设备/用户备注（如：我的鸿蒙手机 / 家人iPhone）"
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
                      />
                      <button
                        onClick={handleAddUser}
                        className="flex items-center gap-1.5 bg-cyan-500 text-slate-950 font-semibold px-4 py-2 rounded-xl"
                      >
                        <UserPlus className="w-4 h-4" /> 签发新凭证
                      </button>
                    </div>

                    <div className="space-y-2">
                      {selectedServer.users.map((u) => (
                        <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5">
                          <div>
                            <div className="font-semibold">{u.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">UUID: {u.uuid}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={async () => {
                                const b = await onGenerateBundle(selectedServer.id, u.id);
                                setBundlePreview({ userName: u.name, ...b });
                              }}
                              className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-cyan-300"
                            >
                              生成六端连接 & Docker 配置
                            </button>
                            {selectedServer.users.length > 1 && (
                              <button
                                onClick={() =>
                                  onSaveHostedServer({
                                    ...selectedServer,
                                    users: selectedServer.users.filter((x) => x.id !== u.id),
                                  })
                                }
                                className="text-slate-500 hover:text-rose-400"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 生成的客户端链接 / Docker Compose / 服务端配置预览 */}
          {bundlePreview && (
            <div className="glass-card p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-cyan-300">
                  用户「{bundlePreview.userName}」的全协议连接凭证与服务端部署包
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await onImportUris(bundlePreview.uris.join('\n'), selectedServer?.name || '自托管节点');
                    }}
                    className="flex items-center gap-1 bg-emerald-500 text-slate-950 font-semibold px-3 py-1.5 rounded-lg"
                  >
                    <Check className="w-3.5 h-3.5" /> 一键导入到本机节点池
                  </button>
                  <button
                    onClick={() => navigator.clipboard?.writeText(bundlePreview.uris.join('\n'))}
                    className="flex items-center gap-1 bg-slate-800 px-3 py-1.5 rounded-lg"
                  >
                    <Copy className="w-3.5 h-3.5" /> 复制全部 URI
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-slate-400">客户端分享链接（支持手机扫码直接导入）：</div>
                <div className="space-y-1.5">
                  {bundlePreview.uris.map((uri, i) => (
                    <div key={i} className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                      <code className="flex-1 truncate text-[11px] font-mono text-emerald-300">{uri}</code>
                      <button
                        onClick={() => setQrTarget({ title: `${bundlePreview.userName} · 节点 ${i + 1}`, value: uri })}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 shrink-0"
                      >
                        <QrCode className="w-3.5 h-3.5" /> 二维码
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-slate-400">Docker Compose（一键在自有服务器/NAS 启动）：</div>
                  <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] max-h-52 overflow-auto">{bundlePreview.dockerComposeYaml}</pre>
                </div>
                <div className="space-y-1">
                  <div className="text-slate-400">sing-box 多协议服务端配置（config.json）：</div>
                  <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] max-h-52 overflow-auto">{bundlePreview.singBoxServerJson}</pre>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-[11px] text-amber-300">
                防火墙放行命令：{bundlePreview.firewallCommands}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 快捷单协议 SSH 部署 Tab */
        <div className="glass-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">VPS IP / 域名</span>
            <input value={quickCfg.host} onChange={(e) => setQuickCfg({ ...quickCfg, host: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">协议</span>
            <select value={quickCfg.protocol} onChange={(e) => setQuickCfg({ ...quickCfg, protocol: e.target.value as VpsDeployConfig['protocol'] })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <option value="vless-reality">VLESS + XTLS-Vision + Reality</option>
              <option value="hysteria2">Hysteria2 + Salamander</option>
              <option value="amneziawg">AmneziaWG (抗 DPI)</option>
              <option value="outline-ss">Shadowsocks-2022 (Outline)</option>
              <option value="tuic">TUIC v5</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">SSH 密码</span>
            <input type="password" value={quickCfg.password || ''} onChange={(e) => setQuickCfg({ ...quickCfg, password: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
          </label>
          <div className="md:col-span-3 flex gap-2">
            <button onClick={async () => setScriptPreview(await onPreviewScript(quickCfg))} className="flex items-center gap-1.5 bg-slate-800 px-4 py-2 rounded-xl">
              <Code className="w-4 h-4 text-cyan-400" /> 预览脚本
            </button>
            <button
              disabled={running || !quickCfg.host.trim()}
              onClick={async () => {
                setRunning(true);
                setDeployLogs('[OmniVPN] 正在通过 SSH 连接服务器...\n');
                try {
                  const res = await onDeployQuickVps(quickCfg, (c) => setDeployLogs((p) => p + c));
                  if (!res.ok && res.error) setDeployLogs((p) => `${p}\n[提示] ${res.error}`);
                } finally {
                  setRunning(false);
                }
              }}
              className="flex items-center gap-1.5 bg-cyan-500 text-slate-950 font-semibold px-4 py-2 rounded-xl"
            >
              <Rocket className="w-4 h-4" /> 一键部署
            </button>
          </div>
          {scriptPreview && (
            <pre className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] max-h-60 overflow-auto">
              {scriptPreview}
            </pre>
          )}
        </div>
      )}

      {deployLogs && (
        <div className="glass-card p-4 space-y-2">
          <div className="text-xs font-semibold flex items-center gap-1.5 text-emerald-300">
            <Terminal className="w-4 h-4" /> SSH 实时执行终端
          </div>
          <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-emerald-200 max-h-64 overflow-auto whitespace-pre-wrap">
            {deployLogs}
          </pre>
        </div>
      )}
      {qrTarget && (
        <QrCodeModal title={qrTarget.title} value={qrTarget.value} onClose={() => setQrTarget(null)} />
      )}
    </div>
  );
};
