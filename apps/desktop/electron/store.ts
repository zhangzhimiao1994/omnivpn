/**
 * 桌面端原子持久化存储（开发模式存放于 E:\antigravity\omnivpn\data\，打包后存放于 userData）
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILTIN_SCENARIOS,
  DEFAULT_SUBSTORE_PIPELINE,
  createDefaultSettings,
} from '@omnivpn/core';
import type {
  AdblockRewriteRule,
  AppSettings,
  ChainProxyConfig,
  HostedServerProfile,
  OverrideScript,
  PlatformOS,
  ProxyGroupConfig,
  RoutingRule,
  ScenarioProfile,
  SubStorePipelineConfig,
  SubscriptionSource,
  UnifiedNode,
} from '@omnivpn/core';

export interface PersistedData {
  settings: AppSettings;
  subscriptions: SubscriptionSource[];
  nodes: UnifiedNode[];
  proxyGroups: ProxyGroupConfig[];
  chains: ChainProxyConfig[];
  hostedServers: HostedServerProfile[];
  rules: RoutingRule[];
  rewrites: AdblockRewriteRule[];
  scenarios: ScenarioProfile[];
  subStorePipeline: SubStorePipelineConfig;
  overrideScripts: OverrideScript[];
  activeNodeId?: string;
  activeChainId?: string;
}

export function detectDesktopPlatform(): PlatformOS {
  if (process.platform === 'win32') return 'windows';
  if (process.platform === 'darwin') return 'macos';
  return 'linux';
}

export class DesktopStore {
  private readonly filePath: string;
  private data: PersistedData;

  constructor(private readonly dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, 'omnivpn-state.json');
    this.data = this.load();
  }

  getDataDir(): string {
    return this.dataDir;
  }

  get(): PersistedData {
    return this.data;
  }

  save(patch?: Partial<PersistedData>): PersistedData {
    if (patch) {
      this.data = { ...this.data, ...patch };
    }
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
    return this.data;
  }

  private load(): PersistedData {
    const defaults: PersistedData = {
      settings: createDefaultSettings(detectDesktopPlatform()),
      subscriptions: [],
      nodes: [],
      proxyGroups: [],
      chains: [],
      hostedServers: [],
      rules: [],
      rewrites: [],
      scenarios: BUILTIN_SCENARIOS,
      subStorePipeline: DEFAULT_SUBSTORE_PIPELINE,
      overrideScripts: [],
    };

    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as Partial<PersistedData>;
        return {
          ...defaults,
          ...parsed,
          settings: { ...defaults.settings, ...(parsed.settings || {}) },
        };
      }
    } catch {
      // 损坏时安全回退默认配置
    }
    return defaults;
  }
}
