/**
 * 内置智能场景分流模板与默认全局设置
 */
import type {
  AiProviderMode,
  AppSettings,
  PlatformOS,
  RoutingRule,
  ScenarioProfile,
  UnifiedNode,
} from '../types/index.js';
import { generateId } from '../utils.js';

/** 中国大陆高频直连域名后缀（离线零延迟生效，含微信/腾讯/阿里/字节/百度/京东/美团/小红书/B站/地图/厂商推送） */
export const CHINA_DIRECT_DOMAIN_SUFFIXES: string[] = [
  'cn', 'qq.com', 'weixin.qq.com', 'wechat.com', 'tenpay.com', 'qpic.cn', 'qlogo.cn', 'gtimg.com',
  'tencent.com', 'tencent-cloud.net', 'myqcloud.com', 'weixinbridge.com', 'servicewechat.com', 'wx.qq.com',
  'baidu.com', 'bdstatic.com', 'bdimg.com', 'bcebos.com',
  'taobao.com', 'tmall.com', 'alicdn.com', 'alipay.com', 'alipayobjects.com', 'aliyun.com', 'aliyuncs.com', 'amap.com', 'autonavi.com',
  'jd.com', '360buyimg.com', 'pinduoduo.com', 'yangkeduo.com',
  'bilibili.com', 'hdslb.com', 'bilivideo.com', 'zhihu.com', 'zhimg.com',
  'douyin.com', 'douyinpic.com', 'douyinvod.com', 'bytedance.com', 'byteimg.com', 'snssdk.com', 'toutiao.com', 'pstatp.com', 'ixigua.com',
  'xiaohongshu.com', 'xhscdn.com', 'weibo.com', 'sinaimg.cn', 'meituan.com', 'meituan.net', 'dianping.com',
  '163.com', '126.net', 'netease.com', 'didi.cn', 'didiglobal.com',
  'mi.com', 'miui.com', 'xiaomi.com', 'huawei.com', 'hicloud.com', 'oppo.com', 'vivo.com', 'vivo.com.cn',
  'dingtalk.com', 'feishu.cn', 'larkoffice.com', 'wps.cn', 'csdn.net', 'gitee.com', '12306.cn',
];

/** 100% 确认仅属中国大陆的窄范围 DNS 与微信核心 IPv4 兜底段（绝不使用会误伤日/新/港/韩的粗粒度 /9 /10 大网段；全量精确中国 IP 由内置离线 geoip-cn.srs 负责） */
export const CHINA_DIRECT_IP_CIDRS: string[] = [
  '223.5.5.5/32', '223.6.6.6/32', '119.29.29.29/32', '114.114.114.114/32', '180.76.76.76/32',
  '101.226.0.0/16', '101.227.0.0/16', '183.3.224.0/19', '14.17.32.0/19', '14.18.175.0/24',
];

/** Android 智能分流模式下默认内核级绕过的国内主流 App 包名（零延迟原生直连，彻底杜绝微信/支付/出行卡顿） */
export const CHINA_BYPASS_ANDROID_PACKAGES: string[] = [
  'com.tencent.mm',                // 微信
  'com.tencent.mobileqq',          // QQ
  'com.tencent.wework',            // 企业微信
  'com.eg.android.AlipayGphone',   // 支付宝
  'com.taobao.taobao',             // 淘宝
  'com.tmall.wireless',            // 天猫
  'com.jingdong.app.mall',         // 京东
  'com.xunmeng.pinduoduo',         // 拼多多
  'com.ss.android.ugc.aweme',      // 抖音
  'com.smile.gifmaker',            // 快手
  'com.xingin.xhs',                // 小红书
  'tv.danmaku.bili',               // 哔哩哔哩
  'com.sina.weibo',                // 微博
  'com.sankuai.meituan',           // 美团
  'me.ele',                        // 饿了么
  'com.dianping.v1',               // 大众点评
  'com.autonavi.minimap',          // 高德地图
  'com.baidu.BaiduMap',            // 百度地图
  'com.baidu.searchbox',           // 百度
  'com.sdu.didi.psnger',           // 滴滴出行
  'com.MobileTicket',              // 铁路 12306
  'com.alibaba.android.rimet',     // 钉钉
  'com.netease.cloudmusic',        // 网易云音乐
  'com.tencent.qqmusic',           // QQ 音乐
  'com.zhihu.android',             // 知乎
  'com.unionpay',                  // 云闪付
  'cmb.pb',                        // 招商银行
  'com.icbc',                      // 工商银行
  'com.chinamworld.main',          // 建设银行
  'com.android.bankabc',           // 农业银行
  'com.chinamworld.bocmbci',       // 中国银行
  'ctrip.android.view',            // 携程
  'com.xiaomi.market',             // 小米应用商店
  'com.huawei.appmarket',          // 华为应用市场
  'com.bbk.appstore',              // vivo 应用商店
  'com.heytap.market',             // OPPO 软件商店
];

/** 9 大主流 AI 模型提供方预设（切换时自动填充 API 地址与推荐模型） */
export interface AiProviderPreset {
  id: AiProviderMode;
  name: string;
  defaultBaseUrl: string;
  defaultModel: string;
  needsKey: boolean;
  needsProxy: boolean;
  placeholderKey: string;
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek（国内直连推荐）',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    needsKey: true,
    needsProxy: false,
    placeholderKey: 'sk-...',
  },
  {
    id: 'openai',
    name: 'OpenAI (GPT-4o / o3)',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    needsKey: true,
    needsProxy: true,
    placeholderKey: 'sk-proj-...',
  },
  {
    id: 'gemini',
    name: 'Google Gemini API',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    needsKey: true,
    needsProxy: true,
    placeholderKey: 'AIza...',
  },
  {
    id: 'claude',
    name: 'Anthropic Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    needsKey: true,
    needsProxy: true,
    placeholderKey: 'sk-ant-...',
  },
  {
    id: 'siliconflow',
    name: '硅基流动 SiliconFlow（国内直连）',
    defaultBaseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-72B-Instruct',
    needsKey: true,
    needsProxy: false,
    placeholderKey: 'sk-...',
  },
  {
    id: 'qwen',
    name: '阿里通义千问 DashScope（国内直连）',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    needsKey: true,
    needsProxy: false,
    placeholderKey: 'sk-...',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter（聚合多模型）',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    needsKey: true,
    needsProxy: true,
    placeholderKey: 'sk-or-...',
  },
  {
    id: 'ollama',
    name: '本地 Ollama（免 Key）',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen2.5:7b',
    needsKey: false,
    needsProxy: false,
    placeholderKey: '本地无需填写',
  },
  {
    id: 'offline',
    name: '内置离线智能引擎（免 Key）',
    defaultBaseUrl: '',
    defaultModel: 'builtin-offline',
    needsKey: false,
    needsProxy: false,
    placeholderKey: '离线引擎无需填写',
  },
];

export const BUILTIN_SCENARIOS: ScenarioProfile[] = [
  {
    id: 'ai-services',
    name: 'AI 服务专区',
    icon: 'Sparkles',
    description: 'ChatGPT / Claude / Gemini / Cursor / Copilot，优先干净原生非香港节点防降智',
    enabled: true,
    strategy: 'auto-best',
    preferredRegions: ['美国', '新加坡', '日本', '台湾'],
    excludedRegions: ['香港', '俄罗斯'],
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'openai.com' },
      { type: 'DOMAIN-SUFFIX', value: 'chatgpt.com' },
      { type: 'DOMAIN-SUFFIX', value: 'oaistatic.com' },
      { type: 'DOMAIN-SUFFIX', value: 'oaiusercontent.com' },
      { type: 'DOMAIN-SUFFIX', value: 'auth0.openai.com' },
      { type: 'DOMAIN-SUFFIX', value: 'anthropic.com' },
      { type: 'DOMAIN-SUFFIX', value: 'claude.ai' },
      { type: 'DOMAIN-SUFFIX', value: 'claudeusercontent.com' },
      { type: 'DOMAIN-SUFFIX', value: 'gemini.google.com' },
      { type: 'DOMAIN-SUFFIX', value: 'aistudio.google.com' },
      { type: 'DOMAIN-SUFFIX', value: 'generativelanguage.googleapis.com' },
      { type: 'DOMAIN-SUFFIX', value: 'grok.com' },
      { type: 'DOMAIN-SUFFIX', value: 'x.ai' },
      { type: 'DOMAIN-SUFFIX', value: 'perplexity.ai' },
      { type: 'DOMAIN-SUFFIX', value: 'cursor.sh' },
      { type: 'DOMAIN-SUFFIX', value: 'cursor.com' },
      { type: 'DOMAIN-SUFFIX', value: 'githubcopilot.com' },
    ],
  },
  {
    id: 'streaming',
    name: '国际流媒体',
    icon: 'Tv',
    description: 'Netflix / Disney+ / YouTube / Spotify / TikTok，优先解锁节点',
    enabled: true,
    strategy: 'auto-best',
    preferredRegions: ['新加坡', '日本', '台湾', '美国'],
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'netflix.com' },
      { type: 'DOMAIN-SUFFIX', value: 'nflxvideo.net' },
      { type: 'DOMAIN-SUFFIX', value: 'nflximg.net' },
      { type: 'DOMAIN-SUFFIX', value: 'disneyplus.com' },
      { type: 'DOMAIN-SUFFIX', value: 'youtube.com' },
      { type: 'DOMAIN-SUFFIX', value: 'youtu.be' },
      { type: 'DOMAIN-SUFFIX', value: 'googlevideo.com' },
      { type: 'DOMAIN-SUFFIX', value: 'spotify.com' },
      { type: 'DOMAIN-SUFFIX', value: 'tiktok.com' },
      { type: 'DOMAIN-SUFFIX', value: 'tiktokv.com' },
    ],
  },
  {
    id: 'telegram-social',
    name: 'Telegram / X / 海外社交',
    icon: 'Globe',
    description: 'Telegram（含官方 IP 段）、X/Twitter、Instagram、Reddit 稳定低延迟分流',
    enabled: true,
    strategy: 'auto-best',
    preferredRegions: ['新加坡', '日本', '香港', '台湾', '美国'],
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'telegram.org' },
      { type: 'DOMAIN-SUFFIX', value: 't.me' },
      { type: 'DOMAIN-SUFFIX', value: 'tdesktop.com' },
      { type: 'DOMAIN-SUFFIX', value: 'x.com' },
      { type: 'DOMAIN-SUFFIX', value: 'twitter.com' },
      { type: 'DOMAIN-SUFFIX', value: 'twimg.com' },
      { type: 'DOMAIN-SUFFIX', value: 'instagram.com' },
      { type: 'DOMAIN-SUFFIX', value: 'reddit.com' },
      { type: 'IP-CIDR', value: '91.108.4.0/22' },
      { type: 'IP-CIDR', value: '91.108.8.0/22' },
      { type: 'IP-CIDR', value: '91.108.12.0/22' },
      { type: 'IP-CIDR', value: '91.108.16.0/22' },
      { type: 'IP-CIDR', value: '91.108.20.0/22' },
      { type: 'IP-CIDR', value: '91.108.56.0/22' },
      { type: 'IP-CIDR', value: '149.154.160.0/20' },
    ],
  },
  {
    id: 'gaming',
    name: '低延迟游戏',
    icon: 'Gamepad2',
    description: 'Steam / Discord / Twitch，优先 UDP 友好协议（Hysteria2/TUIC/WireGuard）',
    enabled: true,
    strategy: 'auto-best',
    preferredRegions: ['香港', '日本', '新加坡', '韩国'],
    preferredProtocols: ['hysteria2', 'tuic', 'wireguard', 'amneziawg'],
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'steampowered.com' },
      { type: 'DOMAIN-SUFFIX', value: 'discord.com' },
      { type: 'DOMAIN-SUFFIX', value: 'discord.gg' },
      { type: 'DOMAIN-SUFFIX', value: 'twitch.tv' },
    ],
  },
  {
    id: 'dev-academic',
    name: '开发与学术',
    icon: 'Code2',
    description: 'GitHub / Docker / npm / PyPI / Google Scholar / arXiv',
    enabled: true,
    strategy: 'auto-best',
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'github.com' },
      { type: 'DOMAIN-SUFFIX', value: 'githubusercontent.com' },
      { type: 'DOMAIN-SUFFIX', value: 'docker.io' },
      { type: 'DOMAIN-SUFFIX', value: 'npmjs.org' },
      { type: 'DOMAIN-SUFFIX', value: 'pypi.org' },
      { type: 'DOMAIN-SUFFIX', value: 'arxiv.org' },
    ],
  },
  {
    id: 'adblock',
    name: '广告与隐私追踪拦截',
    icon: 'ShieldBan',
    description: '拦截常见广告联盟、遥测上报与恶意弹窗域名',
    enabled: true,
    strategy: 'reject',
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'doubleclick.net' },
      { type: 'DOMAIN-SUFFIX', value: 'googlesyndication.com' },
      { type: 'DOMAIN-SUFFIX', value: 'googleadservices.com' },
      { type: 'DOMAIN-SUFFIX', value: 'adservice.google.com' },
      { type: 'DOMAIN-SUFFIX', value: 'ads.tiktok.com' },
      { type: 'DOMAIN-KEYWORD', value: 'adsystem' },
    ],
  },
  {
    id: 'apple-ms-cn',
    name: 'Apple / 微软 / Steam 国内 CDN',
    icon: 'Zap',
    description: 'App Store / iCloud 中国、Windows 更新、Steam 国内下载满速直连不耗流量',
    enabled: true,
    strategy: 'direct',
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'aaplimg.com' },
      { type: 'DOMAIN-SUFFIX', value: 'cdn-apple.com' },
      { type: 'DOMAIN-SUFFIX', value: 'mzstatic.com' },
      { type: 'DOMAIN-SUFFIX', value: 'icloud.com.cn' },
      { type: 'DOMAIN-SUFFIX', value: 'windowsupdate.com' },
      { type: 'DOMAIN-SUFFIX', value: 'msftconnecttest.com' },
      { type: 'DOMAIN-SUFFIX', value: 'steamcontent.com' },
      { type: 'DOMAIN-SUFFIX', value: 'dl.steam.clngaa.com' },
    ],
  },
  {
    id: 'domestic-direct',
    name: '国内与局域网直连',
    icon: 'Home',
    description: '中国大陆主流站点与私有内网网段高速直连不绕路',
    enabled: true,
    strategy: 'direct',
    rules: [
      { type: 'DOMAIN-SUFFIX', value: 'cn' },
      { type: 'DOMAIN-SUFFIX', value: 'baidu.com' },
      { type: 'DOMAIN-SUFFIX', value: 'qq.com' },
      { type: 'DOMAIN-SUFFIX', value: 'weixin.qq.com' },
      { type: 'DOMAIN-SUFFIX', value: 'wechat.com' },
      { type: 'DOMAIN-SUFFIX', value: 'tenpay.com' },
      { type: 'DOMAIN-SUFFIX', value: 'alipay.com' },
      { type: 'DOMAIN-SUFFIX', value: 'bilibili.com' },
      { type: 'DOMAIN-SUFFIX', value: 'taobao.com' },
      { type: 'DOMAIN-SUFFIX', value: 'jd.com' },
      { type: 'DOMAIN-SUFFIX', value: 'douyin.com' },
      { type: 'DOMAIN-SUFFIX', value: 'xiaohongshu.com' },
      { type: 'DOMAIN-SUFFIX', value: 'meituan.com' },
      { type: 'DOMAIN-SUFFIX', value: 'amap.com' },
      { type: 'DOMAIN-SUFFIX', value: 'weibo.com' },
      { type: 'DOMAIN-SUFFIX', value: 'zhihu.com' },
      { type: 'IP-CIDR', value: '10.0.0.0/8' },
      { type: 'IP-CIDR', value: '172.16.0.0/12' },
      { type: 'IP-CIDR', value: '192.168.0.0/16' },
    ],
  },
];

/** 关键外网真测速目标点（用于逐节点真代理测速与多点连通性基准测试） */
export const EXTERNAL_TEST_TARGETS: Array<{ id: string; name: string; url: string }> = [
  { id: 'google', name: 'Google', url: 'https://www.google.com/generate_204' },
  { id: 'gstatic', name: 'Google Static', url: 'https://www.gstatic.com/generate_204' },
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/generate_204' },
  { id: 'cloudflare', name: 'Cloudflare', url: 'https://cp.cloudflare.com/generate_204' },
  { id: 'github', name: 'GitHub', url: 'https://github.com/favicon.ico' },
  { id: 'openai', name: 'OpenAI / ChatGPT', url: 'https://chat.openai.com/cdn-cgi/trace' },
];

export function createDefaultSettings(platform: PlatformOS = 'windows'): AppSettings {
  const isDesktop = platform === 'windows' || platform === 'macos' || platform === 'linux';
  return {
    proxyMode: 'rule',
    routingStrategy: 'cn-direct',
    scenarioSplitMode: 'smart-rescue',
    preferredCore: 'auto',
    mixedPort: 7890,
    socksPort: 7891,
    httpPort: 7892,
    apiPort: 9090,
    allowLan: false,
    lanAuth: { enabled: false, username: '', password: '' },
    maskServerIp: false,
    connectivityTestUrl: 'https://www.google.com/generate_204',
    probeTimeoutMs: 5000,
    probeConcurrency: 6,
    systemProxy: isDesktop,
    tunMode: false,
    tunStack: 'mixed',
    tunMtu: 9000,
    strictRoute: true,
    bypassLan: true,
    fakeIp: false,
    fakeIpRange: '198.18.0.0/15',
    ipv6: false,
    ipv6Mode: 'prefer_ipv4',
    domesticDns: '223.5.5.5',
    remoteDns: 'https://1.1.1.1/dns-query',
    dnsStrategy: 'prefer_ipv4',
    customHosts: {},
    sniffing: true,
    mux: { enabled: false, protocol: 'h2mux', maxConnections: 4, padding: true },
    tlsFragment: { enabled: false, length: '100-200', interval: '10-20' },
    defaultFingerprint: 'chrome',
    geoRules: {
      autoUpdate: true,
      geoipUrl: 'https://github.com/SagerNet/sing-geoip/releases/latest/download/geoip.db',
      geositeUrl: 'https://github.com/SagerNet/sing-geosite/releases/latest/download/geosite.db',
      useProxyToUpdate: true,
    },
    adblockEnabled: false,
    strictAdblock: false,
    perAppMode: 'off',
    perAppList: [],
    bypassChinaApps: true,
    autoStart: false,
    minimizeToTrayOnClose: true,
    silentStart: false,
    theme: 'dark',
    failover: {
      enabled: true,
      checkIntervalSec: 30,
      maxLatencyMs: 800,
      failureThreshold: 2,
      cooldownSec: 120,
      minSwitchIntervalSec: 15,
    },
    ai: {
      mode: 'offline',
      apiBaseUrl: 'https://api.deepseek.com/v1',
      apiKey: '',
      model: 'deepseek-chat',
      autoExecuteSafeActions: false,
    },
    sync: {
      enabled: false,
      provider: 'omnisync',
      endpoint: 'http://127.0.0.1:8787',
      username: '',
      token: '',
      vaultId: 'default',
      encryptionPassphrase: '',
      autoSyncOnChange: false,
      deviceId: generateId('dev'),
      devicePlatform: platform,
    },
    updater: {
      enabled: true,
      githubRepo: 'zhangzhimiao1994/omnivpn',
      mirrorPrefix: '',
      githubToken: '',
    },
  };
}

/** 合并内置场景（保留老用户已有开关与自定义目标，同时自动补齐新版本新增的内置场景） */
export function mergeBuiltinScenarios(existing?: ScenarioProfile[]): ScenarioProfile[] {
  if (!Array.isArray(existing) || existing.length === 0) {
    return BUILTIN_SCENARIOS.map((s) => ({ ...s, rules: [...s.rules] }));
  }
  const map = new Map(existing.map((s) => [s.id, s]));
  const merged = existing.map((s) => ({ ...s }));
  for (const builtin of BUILTIN_SCENARIOS) {
    if (!map.has(builtin.id)) {
      merged.push({ ...builtin, rules: [...builtin.rules] });
    }
  }
  return merged;
}

/** 为智能分流场景自动筛选并排序最匹配的候选节点（按排除地区、真实解锁结果、优选地区、协议与延迟综合打分） */
export function resolveScenarioNodes(scenario: ScenarioProfile, nodes: UnifiedNode[]): UnifiedNode[] {
  const matchesRegion = (node: UnifiedNode, region: string) =>
    (node.region || '').includes(region) || node.name.includes(region);

  const candidates = nodes.filter((n) => {
    if (n.metrics?.latencyMs === -1) return false;
    if (scenario.excludedRegions?.some((r) => matchesRegion(n, r))) return false;
    return true;
  });

  if (candidates.length === 0) return [];

  const scoreForScenario = (n: UnifiedNode): number => {
    let score = 0;
    const details = n.metrics?.unlockDetails || [];
    const unlockedNames = n.metrics?.unlockedServices || [];

    if (scenario.id === 'ai-services') {
      const aiFull = details.filter(
        (d) => d.status === 'full' && ['claude', 'chatgpt', 'gemini', 'grok'].includes(d.id),
      ).length;
      const aiLegacy = unlockedNames.filter((s) => /chatgpt|claude|gemini|grok/i.test(s)).length;
      score += aiFull > 0 ? Math.min(50, aiFull * 15) : aiLegacy > 0 ? 35 : 0;
    } else if (scenario.id === 'streaming') {
      const stFull = details.filter(
        (d) => d.status === 'full' && ['netflix', 'youtube', 'tiktok'].includes(d.id),
      ).length;
      const stLegacy = unlockedNames.filter((s) => /netflix|youtube|tiktok|disney/i.test(s)).length;
      score += stFull > 0 ? Math.min(50, stFull * 18) : stLegacy > 0 ? 35 : 0;
    }

    if (scenario.preferredRegions?.some((r) => matchesRegion(n, r))) {
      score += 30;
    }
    if (scenario.preferredProtocols?.includes(n.protocol)) {
      score += 20;
    }
    const lat = n.metrics?.latencyMs;
    if (typeof lat === 'number' && lat > 0) {
      score += Math.max(0, 30 - lat / 25);
    } else {
      score += 5;
    }
    return score;
  };

  return [...candidates].sort((a, b) => scoreForScenario(b) - scoreForScenario(a));
}

/**
 * 判断在「真智能防错乱 (smart-rescue)」模式下，当前主节点是否明确无法访问该场景而需要兜底分流：
 * - 若主节点本身已支持（例如美/新/日节点访问 AI），返回 false，保持海外统一单出口绝不乱拆串 IP；
 * - 仅当主节点命中排除地区（如香港/俄罗斯访问 AI）或实测明确被封锁时才返回 true。
 */
export function shouldScenarioRescue(
  scenario: ScenarioProfile,
  activeNode: UnifiedNode | undefined,
): boolean {
  if (scenario.strategy !== 'auto-best' || scenario.targetNodeId || !activeNode) return false;
  const matchesRegion = (node: UnifiedNode, region: string) =>
    (node.region || '').includes(region) || node.name.includes(region);
  if (scenario.excludedRegions?.some((r) => matchesRegion(activeNode, r))) {
    return true;
  }
  const details = activeNode.metrics?.unlockDetails || [];
  if (details.length > 0) {
    if (scenario.id === 'ai-services') {
      const aiItems = details.filter((d) => ['claude', 'chatgpt', 'gemini'].includes(d.id));
      if (aiItems.length > 0 && aiItems.every((d) => d.status === 'blocked')) return true;
    } else if (scenario.id === 'streaming') {
      const stItems = details.filter((d) => ['netflix', 'youtube', 'tiktok'].includes(d.id));
      if (stItems.length > 0 && stItems.every((d) => d.status === 'blocked')) return true;
    }
  }
  return false;
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const v = Number(p);
    if (v < 0 || v > 255) return null;
    num = (num << 8) | v;
  }
  return num >>> 0;
}

/** 判断 IPv4 地址是否命中指定 CIDR 网段 */
export function ipInCidr(ip: string, cidr: string): boolean {
  const [netStr, prefixStr] = cidr.split('/');
  const ipNum = ipv4ToInt(ip);
  const netNum = ipv4ToInt(netStr || '');
  const prefix = Number(prefixStr);
  if (ipNum === null || netNum === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return false;
  }
  if (prefix === 0) return true;
  const mask = (~0 << (32 - prefix)) >>> 0;
  return (ipNum & mask) === (netNum & mask);
}

const PRIVATE_CIDRS = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', '169.254.0.0/16'];

function domainMatchesSuffix(host: string, suffix: string): boolean {
  const h = host.toLowerCase();
  const s = suffix.toLowerCase().replace(/^\./, '');
  return h === s || h.endsWith(`.${s}`);
}

export interface RouteSimulationResult {
  target: 'DIRECT' | 'PROXY' | 'REJECT';
  matchedBy: string;
  outboundLabel: string;
  resolvedNode?: UnifiedNode;
  reason: string;
}

/** 实时模拟任意域名 / URL / IPv4 在当前智能分流配置下的真实命中结果 */
export function simulateRouteDecision(
  rawInput: string,
  params: {
    rules: RoutingRule[];
    scenarios: ScenarioProfile[];
    nodes: UnifiedNode[];
    settings: AppSettings;
    activeNodeId?: string;
  },
): RouteSimulationResult {
  const { rules, scenarios, nodes, settings, activeNodeId } = params;
  let host = rawInput.trim().toLowerCase();
  if (!host) {
    return { target: 'DIRECT', matchedBy: '空输入', outboundLabel: '请输入域名或 IP', reason: '请输入待测试的域名、网址或 IPv4 地址' };
  }
  if (/^https?:\/\//i.test(host)) {
    try {
      host = new URL(host).hostname.toLowerCase();
    } catch { /* ignore */ }
  } else {
    host = host.split('/')[0].split(':')[0];
  }

  const isIp = ipv4ToInt(host) !== null;

  if (settings.proxyMode === 'direct') {
    return { target: 'DIRECT', matchedBy: '全局全直连模式', outboundLabel: '直连 (DIRECT)', reason: '当前处于全直连模式，所有流量不经代理' };
  }
  if (settings.proxyMode === 'global') {
    return { target: 'PROXY', matchedBy: '全局代理模式', outboundLabel: '主代理 (PROXY)', reason: '当前处于全局代理模式，包含国内网站在内均走代理' };
  }

  if (isIp && PRIVATE_CIDRS.some((c) => ipInCidr(host, c))) {
    return { target: 'DIRECT', matchedBy: 'ip_is_private', outboundLabel: '直连 (DIRECT)', reason: '局域网 / 本机私有地址始终直连' };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const matchRuleItem = (type: string, value: string): boolean => {
    if (type === 'DOMAIN') return !isIp && host === value.toLowerCase();
    if (type === 'DOMAIN-SUFFIX') return !isIp && domainMatchesSuffix(host, value);
    if (type === 'DOMAIN-KEYWORD') return !isIp && host.includes(value.toLowerCase());
    if (type === 'IP-CIDR') return isIp && ipInCidr(host, value);
    return false;
  };

  for (const r of rules.filter((x) => x.enabled)) {
    if (matchRuleItem(r.type, r.value)) {
      if (r.target === 'REJECT') {
        return { target: 'REJECT', matchedBy: `自定义规则 ${r.type}:${r.value}`, outboundLabel: '自动拦截 (REJECT)', reason: r.comment || '命中用户/AI 自定义拦截规则' };
      }
      if (r.target === 'DIRECT') {
        return { target: 'DIRECT', matchedBy: `自定义规则 ${r.type}:${r.value}`, outboundLabel: '直连 (DIRECT)', reason: r.comment || '命中用户/AI 自定义直连规则' };
      }
      const picked = nodeMap.get(r.target);
      return {
        target: 'PROXY',
        matchedBy: `自定义规则 ${r.type}:${r.value}`,
        outboundLabel: picked ? `指定节点：${picked.name}` : '主代理 (PROXY)',
        resolvedNode: picked,
        reason: r.comment || '命中用户/AI 自定义代理规则',
      };
    }
  }

  for (const sc of scenarios.filter((s) => s.enabled)) {
    if (sc.id === 'adblock' && !settings.adblockEnabled) continue;
    const hit = sc.rules.find((r) => matchRuleItem(r.type, r.value));
    if (!hit) continue;
    if (sc.strategy === 'reject') {
      return { target: 'REJECT', matchedBy: `场景「${sc.name}」(${hit.value})`, outboundLabel: '自动拦截 (REJECT)', reason: '广告与追踪域名拦截生效' };
    }
    if (sc.strategy === 'direct') {
      return { target: 'DIRECT', matchedBy: `场景「${sc.name}」(${hit.value})`, outboundLabel: '高速直连 (DIRECT)', reason: sc.description };
    }
    const manualNode = sc.targetNodeId ? nodeMap.get(sc.targetNodeId) : undefined;
    if (manualNode) {
      return {
        target: 'PROXY',
        matchedBy: `场景「${sc.name}」(${hit.value})`,
        outboundLabel: `指定节点：${manualNode.name}`,
        resolvedNode: manualNode,
        reason: `场景「${sc.name}」已绑定指定节点`,
      };
    }
    const splitMode = settings.scenarioSplitMode || 'smart-rescue';
    const activeNode = (activeNodeId ? nodeMap.get(activeNodeId) : undefined) || nodes[0];
    if (splitMode === 'unified') {
      return {
        target: 'PROXY',
        matchedBy: `场景「${sc.name}」(${hit.value})`,
        outboundLabel: activeNode ? `主节点单出口：${activeNode.name}` : '主代理 (PROXY)',
        resolvedNode: activeNode,
        reason: '严格单出口模式：所有海外流量同 IP 出口，绝不串 IP 导致应用错乱',
      };
    }
    if (splitMode === 'smart-rescue') {
      const needRescue = shouldScenarioRescue(sc, activeNode);
      if (!needRescue) {
        return {
          target: 'PROXY',
          matchedBy: `场景「${sc.name}」(${hit.value})`,
          outboundLabel: activeNode ? `跟随主节点：${activeNode.name}` : '主代理 (PROXY)',
          resolvedNode: activeNode,
          reason: '当前主节点已支持该服务，保持同出口 IP 一致防验证码循环与应用错乱',
        };
      }
      const rescueNode = resolveScenarioNodes(sc, nodes)[0];
      return {
        target: 'PROXY',
        matchedBy: `场景「${sc.name}」(${hit.value})`,
        outboundLabel: rescueNode ? `受限固定兜底：${rescueNode.name}` : '主代理 (PROXY)',
        resolvedNode: rescueNode,
        reason: rescueNode
          ? `检测到当前主节点地区受限，自动固定兜底至「${rescueNode.name}」（不频繁切 IP）`
          : '当前无匹配解锁节点，回退至主代理',
      };
    }
    const autoBest = resolveScenarioNodes(sc, nodes)[0];
    return {
      target: 'PROXY',
      matchedBy: `场景「${sc.name}」(${hit.value})`,
      outboundLabel: autoBest ? `场景独立出口：${autoBest.name}` : '主代理 (PROXY)',
      resolvedNode: autoBest,
      reason: autoBest
        ? `多场景独立出口模式：固定路由至「${autoBest.name}」`
        : '当前无匹配优选节点，自动回退至主代理组',
    };
  }

  if (!isIp) {
    const cnDomain = CHINA_DIRECT_DOMAIN_SUFFIXES.find((s) => domainMatchesSuffix(host, s));
    if (cnDomain) {
      return {
        target: 'DIRECT',
        matchedBy: `国内域名直连库 (.${cnDomain})`,
        outboundLabel: '高速直连 (DIRECT)',
        reason: '命中内置中国大陆域名直连库，并经本地 DNS 223.5.5.5 解析',
      };
    }
  } else {
    const cnCidr = CHINA_DIRECT_IP_CIDRS.find((c) => ipInCidr(host, c));
    if (cnCidr) {
      return {
        target: 'DIRECT',
        matchedBy: `国内 IP 直连库 (${cnCidr})`,
        outboundLabel: '高速直连 (DIRECT)',
        reason: '命中中国大陆运营商 / 微信腾讯 / 阿里字节核心 IP 段，0ms 原生直连',
      };
    }
  }

  const strategy = settings.routingStrategy || 'cn-direct';
  if (strategy === 'gfw-proxy') {
    return {
      target: 'DIRECT',
      matchedBy: '兜底策略（仅海外走代理）',
      outboundLabel: '默认直连 (DIRECT)',
      reason: '未命中海外场景与 geosite-geolocation-!cn，按「仅海外走代理」策略直连（极速省流）',
    };
  }
  return {
    target: 'PROXY',
    matchedBy: '兜底策略（国内直连白名单）',
    outboundLabel: '主代理 (PROXY)',
    reason: '非中国大陆域名/IP，按「国内直连白名单」自动走海外代理节点',
  };
}
