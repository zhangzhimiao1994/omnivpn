/**
 * 智能分流、去广告重写、分应用代理与无感故障切换中心
 */
import React, { useEffect, useState } from 'react';
import { Code2, Download, KeyRound, Plus, Power, Search, ShieldBan, ShieldCheck, Split, Trash2, Zap } from 'lucide-react';
import type {
  AdblockRewriteRule,
  AppSettings,
  AppStateSnapshot,
  MitmStatus,
  OverrideScript,
  RoutingRule,
  RuleMatchType,
  ScenarioProfile,
} from '@omnivpn/core';
import {
  CHINA_BYPASS_ANDROID_PACKAGES,
  DEFAULT_OVERRIDE_TEMPLATE,
  generateId,
  resolveScenarioNodes,
  shouldScenarioRescue,
  simulateRouteDecision,
} from '@omnivpn/core';

interface Props {
  state: AppStateSnapshot;
  onSaveScenarios: (scenarios: ScenarioProfile[]) => void;
  onSaveRules: (rules: RoutingRule[]) => void;
  onSaveRewrites: (rewrites: AdblockRewriteRule[]) => void;
  onSaveOverrideScripts: (scripts: OverrideScript[]) => void;
  onSaveSettings: (settings: AppSettings) => void;
  onGetMitmStatus: () => Promise<MitmStatus>;
  onToggleMitm: (enabled: boolean) => Promise<MitmStatus>;
  onGenerateMitmCa: () => Promise<MitmStatus>;
  onExportMitmCaPem: () => Promise<string>;
}

export const SmartRouting: React.FC<Props> = ({
  state,
  onSaveScenarios,
  onSaveRules,
  onSaveRewrites,
  onSaveOverrideScripts,
  onSaveSettings,
  onGetMitmStatus,
  onToggleMitm,
  onGenerateMitmCa,
  onExportMitmCaPem,
}) => {
  const [ruleType, setRuleType] = useState<RuleMatchType>('DOMAIN-SUFFIX');
  const [ruleValue, setRuleValue] = useState('');
  const [ruleTarget, setRuleTarget] = useState('PROXY');
  const [rwPattern, setRwPattern] = useState('');
  const [rwAction, setRwAction] = useState<AdblockRewriteRule['action']>('reject');
  const [rwReplacement, setRwReplacement] = useState('');
  const [appInput, setAppInput] = useState('');
  const [mitmStatus, setMitmStatus] = useState<MitmStatus | null>(null);
  const [scriptName, setScriptName] = useState('自定义配置覆写');
  const [scriptCode, setScriptCode] = useState(DEFAULT_OVERRIDE_TEMPLATE);
  const [installedApps, setInstalledApps] = useState<Array<{ packageName: string; label: string; isSystem: boolean }>>([]);
  const [appSearch, setAppSearch] = useState('');
  const [showSystemApps, setShowSystemApps] = useState(false);
  const [loadingApps, setLoadingApps] = useState(false);
  const [testTarget, setTestTarget] = useState('weixin.qq.com');

  const simResult = testTarget.trim()
    ? simulateRouteDecision(testTarget, {
        rules: state.rules,
        scenarios: state.scenarios,
        nodes: state.nodes,
        settings: state.settings,
        activeNodeId: state.status.activeNodeId,
      })
    : null;
  const routingStrategy = state.settings.routingStrategy || 'cn-direct';
  const splitMode = state.settings.scenarioSplitMode || 'smart-rescue';
  const activeNode = state.nodes.find((n) => n.id === state.status.activeNodeId) || state.nodes[0];

  useEffect(() => {
    onGetMitmStatus().then(setMitmStatus).catch(() => {});
  }, []);

  const loadAndroidApps = () => {
    if (!window.omniAndroidBridge) return;
    setLoadingApps(true);
    try {
      const r = JSON.parse(window.omniAndroidBridge.invoke('listInstalledApps', '{}')) as {
        ok?: boolean;
        apps?: Array<{ packageName: string; label: string; isSystem: boolean }>;
      };
      if (r.ok && Array.isArray(r.apps)) setInstalledApps(r.apps);
    } catch { /* ignore */ } finally {
      setLoadingApps(false);
    }
  };

  const togglePerAppPkg = (pkg: string) => {
    const exists = state.settings.perAppList.includes(pkg);
    const nextList = exists
      ? state.settings.perAppList.filter((x) => x !== pkg)
      : [...state.settings.perAppList, pkg];
    onSaveSettings({ ...state.settings, perAppList: nextList });
  };

  const addRule = () => {
    if (!ruleValue.trim()) return;
    onSaveRules([
      {
        id: generateId('rule'),
        type: ruleType,
        value: ruleValue.trim(),
        target: ruleTarget,
        enabled: true,
        source: 'user',
      },
      ...state.rules,
    ]);
    setRuleValue('');
  };

  const addRewrite = () => {
    if (!rwPattern.trim()) return;
    onSaveRewrites([
      {
        id: generateId('rw'),
        name: `规则 ${rwPattern.slice(0, 18)}`,
        pattern: rwPattern.trim(),
        action: rwAction,
        replacement: rwReplacement.trim() || undefined,
        enabled: true,
      },
      ...state.rewrites,
    ]);
    setRwPattern('');
    setRwReplacement('');
  };

  const handleDownloadCa = async () => {
    const pem = await onExportMitmCaPem();
    if (!pem) return;
    const blob = new Blob([pem], { type: 'application/x-x509-ca-cert' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'omnivpn-root-ca.crt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const addOverrideScript = () => {
    if (!scriptCode.trim()) return;
    const next: OverrideScript = {
      id: generateId('ov'),
      name: scriptName.trim() || '自定义覆写脚本',
      enabled: true,
      code: scriptCode,
      updatedAt: Date.now(),
    };
    onSaveOverrideScripts([next, ...(state.overrideScripts || [])]);
  };

  const addPerApp = () => {
    if (!appInput.trim()) return;
    const list = Array.from(new Set([...state.settings.perAppList, appInput.trim()]));
    onSaveSettings({ ...state.settings, perAppList: list });
    setAppInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">智能分流与规则中心</h1>
        <p className="text-xs text-slate-400">
          按场景自动分流到不同最优节点 + 国内/微信零延迟直连 + 官方 GeoIP/GeoSite 规则集 + 修改规则自动热重载
        </p>
      </div>

      {/* 智能分流总控条：策略模式 + 核心开关 */}
      <div className="glass-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm text-cyan-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              智能分流策略引擎
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {routingStrategy === 'cn-direct'
                ? '国内直连白名单：微信、国内站点、国内 IP 与 Apple/Steam 国内 CDN 直连，其余海外网站自动走代理'
                : '仅海外走代理（极速省流）：仅海外场景与已知海外规则集走代理，其余国内/小众站点全部原生直连'}
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => onSaveSettings({ ...state.settings, routingStrategy: 'cn-direct' })}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                routingStrategy === 'cn-direct'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              国内直连白名单（推荐）
            </button>
            <button
              onClick={() => onSaveSettings({ ...state.settings, routingStrategy: 'gfw-proxy' })}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                routingStrategy === 'gfw-proxy'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              仅海外走代理（极速省流）
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div>
            <div className="font-semibold text-xs text-slate-200">
              防应用错乱出口策略（避免同一 App 串多个国家 IP 触发验证码循环或掉登录）
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {splitMode === 'smart-rescue'
                ? '真智能防错乱（推荐）：海外默认统一走当前主节点不串 IP；仅当前主节点受限（如香港用 ChatGPT）时自动固定兜底到单一解锁节点'
                : splitMode === 'unified'
                  ? '严格单出口（最稳）：所有海外流量严格统一走当前主节点，绝不拆分出口；国内流量走内置精确 geoip-cn / geosite-cn 直连'
                  : '多场景独立出口（进阶）：各场景卡片分别绑定独立节点（固定选择，不 60 秒随机漂移）'}
            </p>
          </div>
          <div className="inline-flex flex-wrap bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1">
            {(
              [
                { id: 'smart-rescue', label: '真智能防错乱（推荐）' },
                { id: 'unified', label: '严格单出口（最稳）' },
                { id: 'per-scenario', label: '多场景独立出口' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => onSaveSettings({ ...state.settings, scenarioSplitMode: m.id })}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
                  splitMode === m.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-800/80">
          <label className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.bypassChinaApps ?? true}
              onChange={(e) => onSaveSettings({ ...state.settings, bypassChinaApps: e.target.checked })}
              className="accent-emerald-400"
            />
            <span>微信 / 支付宝 / 淘宝等纯国内 App 自动绕过（Android 0ms 原生直连）</span>
          </label>
          <label className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.adblockEnabled}
              onChange={(e) => onSaveSettings({ ...state.settings, adblockEnabled: e.target.checked })}
              className="accent-rose-400"
            />
            <span>基础广告拦截（仅纯广告联盟，防误伤）</span>
          </label>
          {state.settings.adblockEnabled && (
            <label className="flex items-center gap-2 bg-slate-950/70 border border-amber-500/30 rounded-xl px-3 py-2 cursor-pointer text-amber-200">
              <input
                type="checkbox"
                checked={Boolean(state.settings.strictAdblock)}
                onChange={(e) => onSaveSettings({ ...state.settings, strictAdblock: e.target.checked })}
                className="accent-amber-400"
              />
              <span>严格全网去广告（geosite-ads，可能影响部分小程序/开屏）</span>
            </label>
          )}
          <label className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.sniffing ?? true}
              onChange={(e) => onSaveSettings({ ...state.settings, sniffing: e.target.checked })}
              className="accent-cyan-400"
            />
            <span>协议域名嗅探（300ms 快速超时不卡微信）</span>
          </label>
        </div>
      </div>

      {/* 实时分流命中测试器 */}
      <div className="glass-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-sm flex items-center gap-1.5">
            <Search className="w-4 h-4 text-cyan-400" />
            分流命中测试器（实时验证任意域名 / IP 会走直连还是哪个节点）
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['weixin.qq.com', '101.226.142.171', 'chatgpt.com', 'netflix.com', 'taobao.com', 'google.com'].map((sample) => (
              <button
                key={sample}
                onClick={() => setTestTarget(sample)}
                className={`px-2 py-0.5 rounded-md font-mono text-[11px] border transition ${
                  testTarget === sample
                    ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={testTarget}
            onChange={(e) => setTestTarget(e.target.value)}
            placeholder="输入任意域名、网址或 IPv4（例如 weixin.qq.com / 101.226.142.171 / chatgpt.com）"
            className="flex-1 min-w-[220px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono"
          />
          {simResult && (
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
                simResult.target === 'DIRECT'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : simResult.target === 'REJECT'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
              }`}
            >
              <span className="font-bold">{simResult.outboundLabel}</span>
              <span className="text-[11px] opacity-80">· 命中：{simResult.matchedBy}</span>
            </div>
          )}
        </div>
        {simResult && (
          <div className="text-[11px] text-slate-400">{simResult.reason}</div>
        )}
      </div>

      {/* 场景分流卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.scenarios.map((sc) => {
          const autoPicked = sc.strategy === 'auto-best' && !sc.targetNodeId ? resolveScenarioNodes(sc, state.nodes)[0] : undefined;
          return (
          <div key={sc.id} className="glass-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <Split className="w-4 h-4 text-cyan-400" />
                  {sc.name}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{sc.description}</p>
              </div>
              <input
                type="checkbox"
                checked={sc.enabled}
                onChange={(e) =>
                  onSaveScenarios(
                    state.scenarios.map((item) =>
                      item.id === sc.id ? { ...item, enabled: e.target.checked } : item,
                    ),
                  )
                }
                className="accent-cyan-400 mt-1"
              />
            </div>

            {sc.strategy === 'auto-best' && !sc.targetNodeId && (
              <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-slate-300">
                {splitMode === 'unified' ? (
                  <span className="text-emerald-300">
                    跟随主节点单出口（同 IP 不错乱）
                  </span>
                ) : splitMode === 'smart-rescue' && !shouldScenarioRescue(sc, activeNode) ? (
                  <span className="text-emerald-300">
                    当前主节点已支持 → 跟随主出口防串 IP
                  </span>
                ) : autoPicked ? (
                  <span>
                    {splitMode === 'smart-rescue' ? '主节点受限 → 固定兜底：' : '独立固定出口：'}
                    <strong className="text-cyan-300">{autoPicked.emoji || ''} {autoPicked.name}</strong>
                    {autoPicked.metrics?.latencyMs && autoPicked.metrics.latencyMs > 0 ? ` · ${autoPicked.metrics.latencyMs}ms` : ''}
                  </span>
                ) : (
                  <span className="text-amber-300/90">
                    暂无匹配优选节点（如 AI 需非香港节点），将回退主代理
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/80">
              <span className="text-slate-400">内置 {sc.rules.length} 条规则</span>
              {sc.strategy !== 'direct' && sc.strategy !== 'reject' ? (
                <select
                  value={sc.targetNodeId || ''}
                  onChange={(e) =>
                    onSaveScenarios(
                      state.scenarios.map((item) =>
                        item.id === sc.id
                          ? { ...item, targetNodeId: e.target.value || undefined, strategy: e.target.value ? 'manual' : 'auto-best' }
                          : item,
                      ),
                    )
                  }
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs max-w-[160px]"
                >
                  <option value="">智能自动优选</option>
                  {state.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.emoji || ''} {n.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className={`px-2 py-0.5 rounded text-[11px] ${sc.strategy === 'reject' ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                  {sc.strategy === 'reject' ? '自动拦截' : '高速直连'}
                </span>
              )}
            </div>
          </div>
          );
        })}
      </div>

      {/* 无感故障切换配置 */}
      <div className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            无感故障切换策略（断流秒切）
          </h2>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.failover.enabled}
              onChange={(e) =>
                onSaveSettings({
                  ...state.settings,
                  failover: { ...state.settings.failover, enabled: e.target.checked },
                })
              }
              className="accent-cyan-400"
            />
            启用自动故障切换
          </label>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">探活周期（秒）</span>
            <input
              type="number"
              value={state.settings.failover.checkIntervalSec}
              onChange={(e) =>
                onSaveSettings({
                  ...state.settings,
                  failover: { ...state.settings.failover, checkIntervalSec: Number(e.target.value) || 30 },
                })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">高延迟切换阈值 (ms)</span>
            <input
              type="number"
              value={state.settings.failover.maxLatencyMs}
              onChange={(e) =>
                onSaveSettings({
                  ...state.settings,
                  failover: { ...state.settings.failover, maxLatencyMs: Number(e.target.value) || 800 },
                })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">连续失败触发次数</span>
            <input
              type="number"
              value={state.settings.failover.failureThreshold}
              onChange={(e) =>
                onSaveSettings({
                  ...state.settings,
                  failover: { ...state.settings.failover, failureThreshold: Number(e.target.value) || 2 },
                })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">故障节点冷却 (秒)</span>
            <input
              type="number"
              value={state.settings.failover.cooldownSec}
              onChange={(e) =>
                onSaveSettings({
                  ...state.settings,
                  failover: { ...state.settings.failover, cooldownSec: Number(e.target.value) || 120 },
                })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
            />
          </label>
        </div>
      </div>

      {/* 自定义分流规则 */}
      <div className="glass-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">自定义 / AI 生成分流规则（{state.rules.length} 条）</h2>
        <div className="flex flex-wrap gap-2">
          <select
            value={ruleType}
            onChange={(e) => setRuleType(e.target.value as RuleMatchType)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
          >
            <option value="DOMAIN-SUFFIX">DOMAIN-SUFFIX</option>
            <option value="DOMAIN">DOMAIN</option>
            <option value="DOMAIN-KEYWORD">DOMAIN-KEYWORD</option>
            <option value="IP-CIDR">IP-CIDR</option>
            <option value="PROCESS-NAME">PROCESS-NAME</option>
            <option value="APP-PACKAGE">APP-PACKAGE</option>
          </select>
          <input
            value={ruleValue}
            onChange={(e) => setRuleValue(e.target.value)}
            placeholder="例如：openai.com 或 10.0.0.0/8"
            className="flex-1 min-w-[180px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
          />
          <select
            value={ruleTarget}
            onChange={(e) => setRuleTarget(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
          >
            <option value="PROXY">PROXY (代理)</option>
            <option value="DIRECT">DIRECT (直连)</option>
            <option value="REJECT">REJECT (拦截)</option>
            {state.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
          <button
            onClick={addRule}
            className="flex items-center gap-1 bg-cyan-500 text-slate-950 font-semibold text-xs px-4 py-2 rounded-xl"
          >
            <Plus className="w-3.5 h-3.5" />
            添加
          </button>
        </div>

        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {state.rules.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between text-xs bg-slate-950/60 border border-slate-800/70 rounded-xl px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px]">{r.type}</span>
                <span className="font-mono truncate">{r.value}</span>
                {r.source === 'ai' && (
                  <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 text-[10px]">AI</span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-300 font-semibold">{r.target}</span>
                <button
                  onClick={() => onSaveRules(state.rules.filter((x) => x.id !== r.id))}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 去广告重写 MITM 代理与分应用代理 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <ShieldBan className="w-4 h-4 text-rose-400" />
              HTTPS MITM 解密去广告与重写代理
            </h2>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                onClick={async () => setMitmStatus(await onGenerateMitmCa())}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="生成或重置本机 Root CA"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                {mitmStatus?.caGenerated ? '重置 CA' : '生成 CA'}
              </button>
              <button
                onClick={handleDownloadCa}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300"
                title="导出 Root CA 证书安装到系统信任库"
              >
                <Download className="w-3.5 h-3.5" /> 导出 .crt
              </button>
              <button
                onClick={async () => setMitmStatus(await onToggleMitm(!mitmStatus?.running))}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                  mitmStatus?.running
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-cyan-500 text-slate-950'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {mitmStatus?.running ? `运行中 :${mitmStatus.port}` : '启动 MITM'}
              </button>
            </div>
          </div>

          {mitmStatus && (
            <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 flex flex-wrap justify-between gap-2">
              <span>已拦截/重写：{mitmStatus.totalRewritten} / 总经手：{mitmStatus.totalIntercepted}</span>
              {mitmStatus.caFingerprint && <span className="font-mono">CA: {mitmStatus.caFingerprint.slice(0, 16)}...</span>}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <select
              value={rwAction}
              onChange={(e) => setRwAction(e.target.value as AdblockRewriteRule['action'])}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs"
            >
              <option value="reject">reject (403拦截)</option>
              <option value="reject-200">reject-200 (空响应)</option>
              <option value="reject-img">reject-img (透明图)</option>
              <option value="redirect">redirect (302跳转)</option>
              <option value="header-replace">header-replace (改Header)</option>
            </select>
            <input
              value={rwPattern}
              onChange={(e) => setRwPattern(e.target.value)}
              placeholder="^https?://ads\\.example\\.com/.*"
              className="flex-1 min-w-[160px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
            />
            {(rwAction === 'redirect' || rwAction === 'header-replace') && (
              <input
                value={rwReplacement}
                onChange={(e) => setRwReplacement(e.target.value)}
                placeholder={rwAction === 'redirect' ? '目标 URL' : 'Header-Name: Value'}
                className="flex-1 min-w-[140px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
              />
            )}
            <button onClick={addRewrite} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs">
              添加
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {state.rewrites.map((rw) => (
              <div key={rw.id} className="flex items-center justify-between gap-2 text-xs bg-slate-950/60 px-3 py-2 rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] shrink-0">{rw.action}</span>
                  <span className="font-mono truncate">{rw.pattern}</span>
                </div>
                <button
                  onClick={() => onSaveRewrites(state.rewrites.filter((x) => x.id !== rw.id))}
                  className="text-slate-500 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">分应用代理（桌面进程 / 安卓与鸿蒙包名）</h2>
            <select
              value={state.settings.perAppMode}
              onChange={(e) =>
                onSaveSettings({ ...state.settings, perAppMode: e.target.value as AppSettings['perAppMode'] })
              }
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs"
            >
              <option value="off">关闭</option>
              <option value="whitelist">仅代理列表内应用</option>
              <option value="blacklist">绕过列表内应用</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              value={appInput}
              onChange={(e) => setAppInput(e.target.value)}
              placeholder="例如：chrome.exe 或 com.tencent.mm"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
            />
            <button onClick={addPerApp} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs">
              添加
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {state.settings.perAppList.map((app) => (
              <span key={app} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-lg text-xs">
                {app}
                <button
                  onClick={() =>
                    onSaveSettings({
                      ...state.settings,
                      perAppList: state.settings.perAppList.filter((x) => x !== app),
                    })
                  }
                  className="text-slate-400 hover:text-rose-400"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          {typeof window !== 'undefined' && window.omniAndroidBridge && (
            <div className="pt-2 border-t border-slate-800/80 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={loadingApps}
                    onClick={loadAndroidApps}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  >
                    {loadingApps ? '正在读取手机应用...' : installedApps.length > 0 ? `刷新应用列表 (${installedApps.length})` : '从手机已安装应用勾选'}
                  </button>
                  <button
                    onClick={() =>
                      onSaveSettings({
                        ...state.settings,
                        perAppMode: 'blacklist',
                        perAppList: Array.from(new Set([...state.settings.perAppList, ...CHINA_BYPASS_ANDROID_PACKAGES])),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  >
                    一键填入国内常用 App
                  </button>
                </div>
                {installedApps.length > 0 && (
                  <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showSystemApps}
                      onChange={(e) => setShowSystemApps(e.target.checked)}
                      className="accent-cyan-400"
                    />
                    显示系统应用
                  </label>
                )}
              </div>
              {installedApps.length > 0 && (
                <>
                  <input
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    placeholder="搜索应用名称或包名..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs"
                  />
                  <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                    {installedApps
                      .filter((a) => (showSystemApps ? true : !a.isSystem))
                      .filter((a) =>
                        !appSearch.trim()
                          ? true
                          : a.label.toLowerCase().includes(appSearch.toLowerCase()) ||
                            a.packageName.toLowerCase().includes(appSearch.toLowerCase()),
                      )
                      .slice(0, 80)
                      .map((a) => {
                        const checked = state.settings.perAppList.includes(a.packageName);
                        return (
                          <label
                            key={a.packageName}
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer ${
                              checked ? 'bg-cyan-500/15 border border-cyan-500/30' : 'bg-slate-950/60'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-medium truncate">{a.label}</div>
                              <div className="text-[10px] font-mono text-slate-400 truncate">{a.packageName}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePerAppPkg(a.packageName)}
                              className="accent-cyan-400 shrink-0"
                            />
                          </label>
                        );
                      })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {/* JS 订阅与内核配置覆写脚本 */}
      <div className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Code2 className="w-4 h-4 text-cyan-400" />
            JavaScript 配置覆写脚本（每次连接自动叠加，防订阅刷新冲掉规则）
          </h2>
          <button
            onClick={() => setScriptCode(DEFAULT_OVERRIDE_TEMPLATE)}
            className="text-xs text-cyan-400 hover:underline"
          >
            恢复示例模板
          </button>
        </div>
        <div className="flex gap-2 text-xs">
          <input
            value={scriptName}
            onChange={(e) => setScriptName(e.target.value)}
            placeholder="脚本名称"
            className="w-56 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
          />
          <button
            onClick={addOverrideScript}
            className="flex items-center gap-1 px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> 保存为覆写脚本
          </button>
        </div>
        <textarea
          rows={5}
          value={scriptCode}
          onChange={(e) => setScriptCode(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-emerald-200"
        />
        {(state.overrideScripts || []).length > 0 && (
          <div className="space-y-1.5">
            {(state.overrideScripts || []).map((sc) => (
              <div key={sc.id} className="flex items-center justify-between text-xs bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sc.enabled}
                    onChange={(e) =>
                      onSaveOverrideScripts(
                        (state.overrideScripts || []).map((x) =>
                          x.id === sc.id ? { ...x, enabled: e.target.checked } : x,
                        ),
                      )
                    }
                    className="accent-cyan-400"
                  />
                  <span className="font-medium">{sc.name}</span>
                </label>
                <button
                  onClick={() =>
                    onSaveOverrideScripts((state.overrideScripts || []).filter((x) => x.id !== sc.id))
                  }
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
