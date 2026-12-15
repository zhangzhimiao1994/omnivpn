/**
 * AI 智能助手引擎
 * 1. 支持对接 OpenAI 兼容 API（OpenAI / DeepSeek / Ollama）与原生 Gemini API
 * 2. 内置强鲁棒性离线中文自然语言规则编译器 & 网络故障诊断专家系统（无 API Key 也能完整工作）
 */
import type {
  AiAssistantConfig,
  AiAssistantReply,
  AppSettings,
  CoreBinaryInfo,
  RoutingRule,
  RuntimeStatus,
  UnifiedNode,
} from '../types/index.js';
import { generateId } from '../utils.js';

/** 常见服务名到域名后缀的内置知识库 */
const SERVICE_DOMAIN_MAP: Array<{ keywords: string[]; domains: string[]; label: string }> = [
  { keywords: ['chatgpt', 'openai', 'gpt'], domains: ['openai.com', 'chatgpt.com', 'oaistatic.com'], label: 'ChatGPT/OpenAI' },
  { keywords: ['claude', 'anthropic'], domains: ['claude.ai', 'anthropic.com'], label: 'Claude' },
  { keywords: ['gemini', 'bard'], domains: ['gemini.google.com', 'generativelanguage.googleapis.com'], label: 'Gemini' },
  { keywords: ['cursor'], domains: ['cursor.sh', 'cursor.com'], label: 'Cursor' },
  { keywords: ['netflix', '奈飞', '网飞'], domains: ['netflix.com', 'nflxvideo.net'], label: 'Netflix' },
  { keywords: ['youtube', '油管'], domains: ['youtube.com', 'googlevideo.com', 'youtu.be'], label: 'YouTube' },
  { keywords: ['disney', '迪士尼'], domains: ['disneyplus.com', 'bamgrid.com'], label: 'Disney+' },
  { keywords: ['tiktok', '国际抖音'], domains: ['tiktok.com', 'tiktokv.com'], label: 'TikTok' },
  { keywords: ['spotify'], domains: ['spotify.com'], label: 'Spotify' },
  { keywords: ['github'], domains: ['github.com', 'githubusercontent.com'], label: 'GitHub' },
  { keywords: ['telegram', '电报', 'tg'], domains: ['telegram.org', 't.me'], label: 'Telegram' },
  { keywords: ['discord'], domains: ['discord.com', 'discord.gg'], label: 'Discord' },
  { keywords: ['steam'], domains: ['steampowered.com', 'steamcommunity.com'], label: 'Steam' },
  { keywords: ['twitter', '推特'], domains: ['x.com', 'twitter.com', 'twimg.com'], label: 'X/Twitter' },
  { keywords: ['google', '谷歌'], domains: ['google.com', 'googleapis.com'], label: 'Google' },
  { keywords: ['bilibili', 'b站', '哔哩哔哩'], domains: ['bilibili.com', 'hdslb.com'], label: 'Bilibili' },
  { keywords: ['百度', 'baidu'], domains: ['baidu.com'], label: '百度' },
  { keywords: ['微信', 'wechat'], domains: ['weixin.qq.com', 'wechat.com'], label: '微信' },
];

const REGION_KEYWORDS: Array<{ keyword: string; region: string }> = [
  { keyword: '美国', region: '美国' },
  { keyword: '美区', region: '美国' },
  { keyword: '新加坡', region: '新加坡' },
  { keyword: '狮城', region: '新加坡' },
  { keyword: '日本', region: '日本' },
  { keyword: '东京', region: '日本' },
  { keyword: '香港', region: '香港' },
  { keyword: '台湾', region: '台湾' },
  { keyword: '韩国', region: '韩国' },
  { keyword: '英国', region: '英国' },
  { keyword: '德国', region: '德国' },
];

/** 从自然语言子句中推断目标动作/节点 */
function resolveTargetFromClause(clause: string, nodes: UnifiedNode[]): { target: string; desc: string } {
  if (/(屏蔽|拦截|禁止|阻断|去广告|reject|block)/i.test(clause)) {
    return { target: 'REJECT', desc: '拦截 (REJECT)' };
  }
  if (/(直连|不走代理|本地|direct)/i.test(clause)) {
    return { target: 'DIRECT', desc: '直连 (DIRECT)' };
  }
  for (const rk of REGION_KEYWORDS) {
    if (clause.includes(rk.keyword)) {
      const matched = nodes.find((n) => n.region === rk.region || n.name.includes(rk.region));
      if (matched) {
        return { target: matched.id, desc: `${rk.region}节点 (${matched.name})` };
      }
      return { target: 'PROXY', desc: `${rk.region}优选代理 (当前无匹配地区节点，暂指向 PROXY)` };
    }
  }
  return { target: 'PROXY', desc: '智能代理 (PROXY)' };
}

/** 离线中文自然语言规则编译器 */
export function parseNaturalLanguageToRules(prompt: string, nodes: UnifiedNode[]): {
  rules: RoutingRule[];
  summaryLines: string[];
} {
  const rules: RoutingRule[] = [];
  const summaryLines: string[] = [];

  // 按标点或连词拆分独立指令子句
  const clauses = prompt
    .split(/[，,。；;！!\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    const { target, desc } = resolveTargetFromClause(clause, nodes);
    let matchedAnything = false;

    // 1. 匹配 CIDR IP 段
    const cidrMatches = clause.match(/\b(?:\d{1,3}\.){3}\d{1,3}\/\d{1,2}\b/g);
    if (cidrMatches) {
      for (const cidr of cidrMatches) {
        rules.push({
          id: generateId('ai_rule'),
          type: 'IP-CIDR',
          value: cidr,
          target,
          enabled: true,
          source: 'ai',
          comment: `AI 生成：${cidr} -> ${desc}`,
        });
        summaryLines.push(`IP 段 \`${cidr}\` → ${desc}`);
        matchedAnything = true;
      }
    }

    // 2. 匹配显式域名（如 example.com, doubleclick.net）
    const domainMatches = clause.match(/\b(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b/g);
    if (domainMatches) {
      for (const dom of domainMatches) {
        rules.push({
          id: generateId('ai_rule'),
          type: 'DOMAIN-SUFFIX',
          value: dom.toLowerCase(),
          target,
          enabled: true,
          source: 'ai',
          comment: `AI 生成：${dom} -> ${desc}`,
        });
        summaryLines.push(`域名 \`${dom.toLowerCase()}\` → ${desc}`);
        matchedAnything = true;
      }
    }

    // 3. 匹配已知服务关键词
    const lowerClause = clause.toLowerCase();
    for (const svc of SERVICE_DOMAIN_MAP) {
      if (svc.keywords.some((kw) => lowerClause.includes(kw))) {
        for (const dom of svc.domains) {
          if (!rules.some((r) => r.value === dom && r.target === target)) {
            rules.push({
              id: generateId('ai_rule'),
              type: 'DOMAIN-SUFFIX',
              value: dom,
              target,
              enabled: true,
              source: 'ai',
              comment: `AI 生成：${svc.label} -> ${desc}`,
            });
          }
        }
        summaryLines.push(`${svc.label}（${svc.domains.join(', ')}）→ ${desc}`);
        matchedAnything = true;
      }
    }

    // 4. 若提到广告屏蔽但未指明域名
    if (!matchedAnything && /(广告|弹窗|追踪)/i.test(clause) && target === 'REJECT') {
      const adDomains = ['doubleclick.net', 'googlesyndication.com', 'adservice.google.com'];
      for (const d of adDomains) {
        rules.push({
          id: generateId('ai_rule'),
          type: 'DOMAIN-SUFFIX',
          value: d,
          target: 'REJECT',
          enabled: true,
          source: 'ai',
          comment: 'AI 生成：常见广告联盟拦截',
        });
      }
      summaryLines.push(`常见广告域名（${adDomains.join(', ')}）→ 拦截 (REJECT)`);
    }
  }

  return { rules, summaryLines };
}

/** 全链路智能网络诊断专家系统 */
export function runSmartDiagnostics(params: {
  status: RuntimeStatus;
  settings: AppSettings;
  nodes: UnifiedNode[];
  cores: CoreBinaryInfo[];
  recentLogs: string[];
}): AiAssistantReply {
  const { status, settings, nodes, cores, recentLogs } = params;
  const diagnostics: NonNullable<AiAssistantReply['diagnostics']> = [];

  // 1. 检查内核是否已安装
  const installedCores = cores.filter((c) => c.installed);
  if (installedCores.length === 0) {
    diagnostics.push({
      level: 'error',
      title: '尚未安装任何代理内核二进制',
      detail: '请在「多内核与六端同步」页面一键下载 sing-box / Mihomo / Xray 内核，或指定本机已有内核路径。',
      fixAction: '前往内核管理页安装 sing-box',
    });
  } else {
    diagnostics.push({
      level: 'ok',
      title: `已就绪 ${installedCores.length} 个代理内核`,
      detail: `可用内核：${installedCores.map((c) => `${c.displayName}(${c.version || '已安装'})`).join('、')}`,
    });
  }

  // 2. 检查节点状态
  if (nodes.length === 0) {
    diagnostics.push({
      level: 'warn',
      title: '当前节点列表为空',
      detail: '请前往「节点与订阅」粘贴任意格式订阅/节点链接，或前往「一键 VPS 部署」自建抗封锁节点。',
    });
  } else {
    const alive = nodes.filter((n) => (n.metrics?.latencyMs ?? 0) > 0);
    const dead = nodes.filter((n) => n.metrics?.latencyMs === -1);
    diagnostics.push({
      level: dead.length === nodes.length ? 'error' : 'ok',
      title: `共 ${nodes.length} 个节点（已测可用 ${alive.length} 个，超时 ${dead.length} 个）`,
      detail: dead.length > 0 ? '建议开启「智能故障切换」并在节点页执行批量测速以淘汰失效节点。' : '节点池健康度良好。',
    });
  }

  // 3. 检查代理接管状态
  if (status.connected && !status.systemProxy && !status.tunMode) {
    diagnostics.push({
      level: 'warn',
      title: '内核已运行但未开启系统代理或 TUN 模式',
      detail: `当前本地代理监听在 127.0.0.1:${settings.mixedPort}，浏览器流量不会自动走代理，请开启「系统代理」或「TUN 虚拟网卡」。`,
      fixAction: '开启系统代理',
    });
  }

  // 4. 分析内核日志中的高频故障特征
  const joinedLogs = recentLogs.join('\n');
  if (/address already in use|bind.*failed/i.test(joinedLogs)) {
    diagnostics.push({
      level: 'error',
      title: '检测到本地端口冲突',
      detail: `端口 ${settings.mixedPort} 或 API 端口 ${settings.apiPort} 被其他代理软件占用，请在「系统设置」修改端口或关闭冲突软件。`,
    });
  }
  if (/tls|handshake|x509|reality/i.test(joinedLogs) && /error|fail|eof/i.test(joinedLogs)) {
    diagnostics.push({
      level: 'warn',
      title: '检测到 TLS / Reality 握手异常',
      detail: '可能原因：本机系统时间偏差超过 90 秒、Reality 公钥/ShortID 不匹配或 SNI 域名被阻断。',
    });
  }
  if (/dns|timeout|i\/o timeout/i.test(joinedLogs)) {
    diagnostics.push({
      level: 'warn',
      title: '检测到 DNS 解析超时或污染风险',
      detail: `建议确保开启 Fake-IP 模式，并使用加密 DoH 上游（当前远程 DNS：${settings.remoteDns}）。`,
    });
  }

  const errorCount = diagnostics.filter((d) => d.level === 'error').length;
  const warnCount = diagnostics.filter((d) => d.level === 'warn').length;

  return {
    message:
      errorCount > 0
        ? `体检完成：发现 ${errorCount} 项关键问题和 ${warnCount} 项优化建议，请按下方诊断卡片逐项处理。`
        : warnCount > 0
          ? `体检完成：核心链路正常，发现 ${warnCount} 项可优化配置。`
          : '体检完成：所有核心模块与网络配置状态健康！',
    diagnostics,
    usedFallbackOffline: true,
  };
}

/** 统一 AI 助手对话入口（优先调用用户配置的 LLM，失败或离线模式自动无缝降级到离线引擎） */
export async function askAiAssistant(params: {
  prompt: string;
  config: AiAssistantConfig;
  nodes: UnifiedNode[];
  status: RuntimeStatus;
  settings: AppSettings;
  cores: CoreBinaryInfo[];
  recentLogs: string[];
}): Promise<AiAssistantReply> {
  const { prompt, config, nodes, status, settings, cores, recentLogs } = params;

  // 若用户意图明显为体检/诊断
  if (/(诊断|体检|连不上|断连|为什么慢|排查|dns污染|报错)/i.test(prompt)) {
    return runSmartDiagnostics({ status, settings, nodes, cores, recentLogs });
  }

  // 若配置了远程 OpenAI / Ollama 兼容 API 且填写了 Key（或本地 Ollama）
  if (config.mode !== 'offline' && (config.apiKey || config.mode === 'ollama') && typeof fetch === 'function') {
    try {
      const endpoint =
        config.mode === 'gemini'
          ? `${config.apiBaseUrl.replace(/\/$/, '')}/models/${config.model}:generateContent?key=${encodeURIComponent(config.apiKey || '')}`
          : `${config.apiBaseUrl.replace(/\/$/, '')}/chat/completions`;

      const systemPrompt =
        '你是 OmniVPN 智能网络路由助手。请用简体中文回复，并尽可能将用户的分流需求转为严格 JSON 数组放在 ```json ... ``` 中，每项包含 {type, value, target, comment}，其中 type 为 DOMAIN-SUFFIX/DOMAIN/IP-CIDR/DOMAIN-KEYWORD，target 为 PROXY/DIRECT/REJECT。';

      const body =
        config.mode === 'gemini'
          ? JSON.stringify({
              contents: [{ parts: [{ text: `${systemPrompt}\n\n用户需求：${prompt}` }] }],
            })
          : JSON.stringify({
              model: config.model || 'gpt-4o-mini',
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt },
              ],
              temperature: 0.2,
            });

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (config.mode !== 'gemini' && config.apiKey) {
        headers.Authorization = `Bearer ${config.apiKey}`;
      }

      const resp = await fetch(endpoint, { method: 'POST', headers, body });
      if (resp.ok) {
        const data = (await resp.json()) as Record<string, unknown>;
        let text = '';
        if (config.mode === 'gemini') {
          const candidates = data.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
          text = candidates?.[0]?.content?.parts?.[0]?.text || '';
        } else {
          const choices = data.choices as Array<{ message?: { content?: string } }> | undefined;
          text = choices?.[0]?.message?.content || '';
        }

        if (text) {
          const suggestedRules: RoutingRule[] = [];
          const jsonMatch = text.match(/```json\s*([\s\S]*?)```/i);
          if (jsonMatch) {
            try {
              const arr = JSON.parse(jsonMatch[1]) as Array<Record<string, string>>;
              if (Array.isArray(arr)) {
                for (const item of arr) {
                  if (item.type && item.value && item.target) {
                    suggestedRules.push({
                      id: generateId('ai_rule'),
                      type: item.type as RoutingRule['type'],
                      value: item.value,
                      target: item.target,
                      enabled: true,
                      source: 'ai',
                      comment: item.comment || 'AI 生成规则',
                    });
                  }
                }
              }
            } catch { /* 解析失败则仅返回文本 */ }
          }
          return { message: text, suggestedRules, usedFallbackOffline: false };
        }
      }
    } catch {
      // 网络或 API 异常时自动平滑降级到内置离线规则引擎
    }
  }

  // 离线自然语言规则编译器
  const { rules, summaryLines } = parseNaturalLanguageToRules(prompt, nodes);
  if (rules.length > 0) {
    return {
      message: `已为你智能解析出 **${rules.length} 条分流规则**（离线引擎零延迟生成）：\n${summaryLines.map((l) => `- ${l}`).join('\n')}\n\n点击下方「一键应用规则」即可立即写入分流配置并生效。`,
      suggestedRules: rules,
      usedFallbackOffline: true,
    };
  }

  return {
    message:
      '你可以直接用自然语言告诉我分流需求，例如：\n- “让 ChatGPT 和 Claude 走美国节点，Netflix 走新加坡”\n- “屏蔽 doubleclick.net 广告，公司内网 10.20.0.0/16 直连”\n- “帮我全面体检诊断当前网络为什么连不上”',
    usedFallbackOffline: true,
  };
}
