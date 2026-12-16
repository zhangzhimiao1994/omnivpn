/**
 * @omnivpn/core 全功能单元测试
 * 覆盖：20+ 协议解析、6 种订阅格式嗅探、Sub-Store 清洗导出、多内核编排编译、
 * 链式代理防环、智能打分/故障切换、AI 自然语言规则引擎、VPS 脚本提取、AES-GCM 六端同步
 */
import { describe, expect, it } from 'vitest';
import {
  BUILTIN_SCENARIOS,
  DEFAULT_SUBSTORE_PIPELINE,
  FailoverManager,
  SlidingWindowRateLimiter,
  autoImportContent,
  compileHostedServerConfig,
  compileRuntimeBundle,
  compareSemver,
  createDefaultHostedServer,
  createDefaultSettings,
  decodeSyncPairingUri,
  decryptSyncPayload,
  encodeBase64,
  encodeSyncPairingUri,
  encryptSyncPayload,
  exportNodesToFormat,
  extractDeployedUri,
  extractSubscriptionUrl,
  generateClientUrisForUser,
  generateVpsDeployScript,
  getCoreEditionInfo,
  mergeSyncPayloads,
  parseGitHubReleaseToUpdateInfo,
  parseNaturalLanguageToRules,
  parseNodeUri,
  parseSubscriptionUserInfo,
  rankNodes,
  resolveScenarioNodes,
  runSmartDiagnostics,
  runSubStorePipeline,
  runUnlockProbeSuite,
  sealPayload,
  signSubscriptionToken,
  simulateRouteDecision,
  unsealPayload,
  validateChainProxy,
  verifySubscriptionToken,
} from '../src/index.js';
import type { SyncPayload, UnifiedNode } from '../src/index.js';

const isPro = getCoreEditionInfo().edition === 'pro';

describe('全协议 URI 解析器 (20+ 协议)', () => {
  it('能准确解析全部主流与前沿代理/VPN 协议 URI', () => {
    const ssCred = encodeBase64('2022-blake3-aes-128-gcm:secretKey123');
    const ssrRaw = encodeBase64(
      `1.2.3.4:8388:auth_aes128_md5:aes-256-cfb:tls1.2_ticket_auth:${encodeBase64('ssrpass')}/?remarks=${encodeBase64('日本SSR')}`,
    );
    const vmessJson = encodeBase64(
      JSON.stringify({ v: '2', ps: '香港VMess', add: 'hk.example.com', port: '443', id: '11111111-1111-1111-1111-111111111111', aid: '0', net: 'ws', path: '/ws', tls: 'tls' }),
    );

    const uris = [
      `ss://${ssCred}@ss.example.com:8388#美国SS2022`,
      `ssr://${ssrRaw}`,
      `vmess://${vmessJson}`,
      'vless://22222222-2222-2222-2222-222222222222@us.example.com:443?encryption=none&flow=xtls-rprx-vision&security=reality&sni=www.microsoft.com&fp=chrome&pbk=PUBKEY123&sid=abcd#美国Reality家宽',
      'trojan://pass123@jp.example.com:443?sni=jp.example.com#日本Trojan',
      'hy2://hy2pass@sg.example.com:443?sni=sg.example.com&obfs=salamander&obfs-password=obfspw&mport=20000-30000#新加坡Hy2',
      'tuic://33333333-3333-3333-3333-333333333333:tuicpass@kr.example.com:443?sni=kr.example.com&congestion_control=bbr#韩国TUIC',
      'anytls://anypass@de.example.com:443?sni=de.example.com#德国AnyTLS',
      'shadowtls://stpass@uk.example.com:443?version=3&sni=www.bing.com#英国ShadowTLS',
      'wireguard://PRIVKEY@wg.example.com:51820?publickey=PUBKEY&address=10.0.0.2/32&mtu=1280#美国WG',
      'amneziawg://PRIVKEY@awg.example.com:51820?publickey=PUBKEY&jc=5&jmin=40&jmax=80&h1=11&h2=22#抗封锁AWG',
      'ssh://root:sshpass@ssh.example.com:22#SSH隧道',
      'naive+https://user:pass@naive.example.com:443#Naive节点',
      'juicity://44444444-4444-4444-4444-444444444444:jpass@j.example.com:443?sni=j.example.com#Juicity节点',
      'mieru://muser:mpass@m.example.com:8443?transport=TCP#Mieru节点',
      'socks5://suser:spass@127.0.0.1:1080#本地SOCKS5',
      'https://huser:hpass@proxy.example.com:8443#HTTPS代理',
      'tailscale://100.64.0.1:41641?exit_node=vps-us#Tailscale出口',
    ];

    const parsed = uris.map((u) => parseNodeUri(u));
    expect(parsed.every((n) => n !== null)).toBe(true);

    const protocols = parsed.map((n) => n!.protocol);
    expect(protocols).toEqual([
      'shadowsocks',
      'shadowsocksr',
      'vmess',
      'vless',
      'trojan',
      'hysteria2',
      'tuic',
      'anytls',
      'shadowtls',
      'wireguard',
      'amneziawg',
      'ssh',
      'naive',
      'juicity',
      'mieru',
      'socks5',
      'http',
      'tailscale',
    ]);

    const vless = parsed[3]!;
    expect(vless.flow).toBe('xtls-rprx-vision');
    expect(vless.tls?.reality?.publicKey).toBe('PUBKEY123');
    expect(parsed[10]!.wireguard?.amnezia?.jc).toBe(5);
  });
});

describe('多格式自动嗅探导入 (Clash / sing-box / Xray / Surge / WG / OpenVPN)', () => {
  it('自动识别 Clash YAML、sing-box JSON、Surge INI、AmneziaWG .conf 与 OpenVPN .ovpn', () => {
    const clashYaml = `
proxies:
  - name: "新加坡 IPLC 0.5x"
    type: vless
    server: sg.test.com
    port: 443
    uuid: 11111111-1111-1111-1111-111111111111
    tls: true
rules:
  - DOMAIN-SUFFIX,openai.com,PROXY
  - MATCH,PROXY
`;
    const r1 = autoImportContent(clashYaml);
    expect(r1.detectedFormat).toBe('clash-yaml');
    expect(r1.nodes).toHaveLength(1);
    expect(r1.rules).toHaveLength(2);

    const awgConf = `
[Interface]
PrivateKey = AAAA
Address = 10.66.66.2/32
Jc = 4
Jmin = 40
Jmax = 70
H1 = 101
[Peer]
PublicKey = BBBB
Endpoint = 1.1.1.1:51820
`;
    const r2 = autoImportContent(awgConf);
    expect(r2.detectedFormat).toBe('amneziawg-conf');
    expect(r2.nodes[0].protocol).toBe('amneziawg');

    const ovpn = `
client
dev tun
proto udp
remote vpn.corp.com 1194
cipher AES-256-GCM
<ca>
MOCK-CA
</ca>
`;
    const r3 = autoImportContent(ovpn);
    expect(r3.detectedFormat).toBe('openvpn-ovpn');
    expect(r3.nodes[0].protocol).toBe('openvpn');
    expect(r3.nodes[0].openvpn?.ca).toBe('MOCK-CA');

    const surgeIni = `
[Proxy]
日本高速 = trojan, jp.test.com, 443, password=abc, sni=jp.test.com
[Rule]
DOMAIN-SUFFIX,netflix.com,PROXY
[URL Rewrite]
^https://ads.example.com - reject
`;
    const r4 = autoImportContent(surgeIni);
    expect(r4.detectedFormat).toBe('surge-ini');
    expect(r4.nodes).toHaveLength(1);
    expect(r4.rewrites).toHaveLength(1);
  });
});

describe('Sub-Store 订阅清洗、去重、标签识别与导出', () => {
  it('能过滤信息节点、去重、自动识别国旗倍率并导出 Clash YAML', () => {
    const raw: UnifiedNode[] = [
      { id: '1', name: '剩余流量：120GB', protocol: 'shadowsocks', server: 'info.com', port: 80 },
      { id: '2', name: '美国洛杉矶 原生家宽 IPLC 0.5x', protocol: 'vless', server: 'us1.com', port: 443, uuid: 'u1', tls: { enabled: true, reality: { publicKey: 'k' } } },
      { id: '3', name: '美国重复节点', protocol: 'vless', server: 'us1.com', port: 443, uuid: 'u1' },
      { id: '4', name: '日本东京 流媒体 2倍', protocol: 'hysteria2', server: 'jp1.com', port: 443, password: 'p1' },
    ];

    const res = runSubStorePipeline(raw, DEFAULT_SUBSTORE_PIPELINE);
    expect(res.removedCount).toBe(1);
    expect(res.deduplicatedCount).toBe(1);
    expect(res.nodes).toHaveLength(2);
    expect(res.nodes[0].emoji).toBe('🇺🇸');
    expect(res.nodes[0].multiplier).toBe(0.5);
    expect(res.nodes[0].tags).toContain('家宽');
    expect(res.nodes[0].tags).toContain('Reality');
    expect(res.nodes[1].multiplier).toBe(2);

    const exported = exportNodesToFormat(res.nodes, 'clash-yaml');
    expect(exported).toContain('proxies:');
    expect(exported).toContain('us1.com');
  });
});

describe('多内核编排编译与链式代理防环校验', () => {
  it('自动编排 sing-box/Mihomo/Xray/OpenVPN/插件侧车并拦截环路链式代理', () => {
    const settings = createDefaultSettings('windows');
    const n1: UnifiedNode = { id: 'relay', name: '香港中转', protocol: 'shadowsocks', server: 'hk.com', port: 8388, method: 'aes-256-gcm', password: 'p' };
    const n2: UnifiedNode = { id: 'land', name: '美国家宽落地', protocol: 'vless', server: 'us.com', port: 443, uuid: 'u', tls: { enabled: true, reality: { publicKey: 'pk' } } };
    const n3: UnifiedNode = { id: 'naive1', name: '日本Naive', protocol: 'naive', server: 'jp.com', port: 443, username: 'u', password: 'p' };

    // 正常链式代理
    const validChain = { id: 'c1', name: '香港->美国家宽', enabled: true, hopNodeIds: ['relay', 'land'] };
    expect(validateChainProxy(validChain, [n1, n2]).valid).toBe(true);

    // 环路链式代理应报错
    const cyclicChain = { id: 'c2', name: '环路', enabled: true, hopNodeIds: ['relay', 'land', 'relay'] };
    expect(validateChainProxy(cyclicChain, [n1, n2]).valid).toBe(false);

    // 编译 sing-box 且包含 Naive 侧车插件与链式 detour
    const bundle = compileRuntimeBundle({
      nodes: [n1, n2, n3],
      activeNodeId: 'land',
      chains: [validChain],
      activeChainId: 'c1',
      rules: [],
      scenarios: BUILTIN_SCENARIOS,
      settings,
    });
    expect(bundle.primaryCore).toBe('sing-box');
    if (isPro) {
      expect(bundle.sidecarPlugins).toHaveLength(1);
      expect(bundle.sidecarPlugins[0].plugin).toBe('naive');
      const parsedSb = JSON.parse(bundle.configContent);
      const landOb = parsedSb.outbounds.find((o: { tag: string }) => o.tag === 'land');
      expect(landOb.detour).toBe('relay');

      // Mihomo 编译验证 dialer-proxy
      const mihomoBundle = compileRuntimeBundle({
        nodes: [n1, n2],
        activeNodeId: 'land',
        chains: [validChain],
        activeChainId: 'c1',
        rules: [],
        scenarios: BUILTIN_SCENARIOS,
        settings: { ...settings, preferredCore: 'mihomo' },
      });
      expect(mihomoBundle.primaryCore).toBe('mihomo');
      expect(mihomoBundle.configContent).toContain('dialer-proxy: relay');
    }
  });
});

describe('智能评分、无感故障切换与 AI 自然语言规则引擎', () => {
  it('综合评分正确排序并在连续超时后自动无感切节点', () => {
    const slow: UnifiedNode = { id: 'a', name: '慢节点', protocol: 'shadowsocks', server: 'a.com', port: 80, metrics: { latencyMs: 550 } };
    const fast: UnifiedNode = { id: 'b', name: '高速Reality', protocol: 'vless', server: 'b.com', port: 443, tls: { enabled: true, reality: { publicKey: 'k' } }, metrics: { latencyMs: 42 } };
    const ranked = rankNodes([slow, fast]);
    expect(ranked[0].id).toBe('b');

    const fm = new FailoverManager({
      enabled: true,
      checkIntervalSec: 10,
      maxLatencyMs: 500,
      failureThreshold: 2,
      cooldownSec: 60,
      minSwitchIntervalSec: 5,
    });
    const r1 = fm.reportProbeResult({ currentNodeId: 'a', latencyMs: -1, allNodes: [slow, fast], now: 10000 });
    expect(r1.shouldSwitch).toBe(false);
    if (isPro) {
      const r2 = fm.reportProbeResult({ currentNodeId: 'a', latencyMs: -1, allNodes: [slow, fast], now: 20000 });
      expect(r2.shouldSwitch).toBe(true);
      expect(r2.nextNodeId).toBe('b');
    }
  });

  it('AI 离线自然语言编译器能准确生成多条分流规则并执行诊断', () => {
    const nodes: UnifiedNode[] = [
      { id: 'us1', name: '美国节点', region: '美国', protocol: 'vless', server: 'us.com', port: 443 },
      { id: 'sg1', name: '新加坡节点', region: '新加坡', protocol: 'hysteria2', server: 'sg.com', port: 443 },
    ];
    const { rules } = parseNaturalLanguageToRules(
      '让 ChatGPT 走美国节点，Netflix 走新加坡，公司内网 10.20.0.0/16 直连，屏蔽 doubleclick.net 广告',
      nodes,
    );
    if (isPro) {
      expect(rules.some((r) => r.value === 'openai.com' && r.target === 'us1')).toBe(true);
      expect(rules.some((r) => r.value === 'netflix.com' && r.target === 'sg1')).toBe(true);
      expect(rules.some((r) => r.value === '10.20.0.0/16' && r.target === 'DIRECT')).toBe(true);
      expect(rules.some((r) => r.value === 'doubleclick.net' && r.target === 'REJECT')).toBe(true);
    }

    const diag = runSmartDiagnostics({
      status: {
        connected: false,
        connecting: false,
        proxyMode: 'rule',
        systemProxy: false,
        tunMode: false,
        uptimeSec: 0,
        platform: 'windows',
        traffic: { upBytesPerSec: 0, downBytesPerSec: 0, totalUpBytes: 0, totalDownBytes: 0, activeConnections: 0, timestamp: Date.now() },
      },
      settings: createDefaultSettings('windows'),
      nodes,
      cores: [],
      recentLogs: ['bind: address already in use'],
    });
    if (isPro) {
      expect(diag.diagnostics?.some((d) => d.title.includes('端口冲突'))).toBe(true);
    } else {
      expect(diag.message.length).toBeGreaterThan(0);
    }
  });
});

describe('一键 VPS 部署脚本与 AES-256-GCM 六端云同步', () => {
  it('能生成部署脚本并提取节点 URI', () => {
    const script = generateVpsDeployScript({
      host: '1.2.3.4',
      port: 22,
      username: 'root',
      authType: 'password',
      protocol: 'vless-reality',
      listenPort: 443,
      sniDomain: 'www.microsoft.com',
      nodeRemark: 'MyUS',
    });
    if (isPro) {
      expect(script).toContain('xtls-rprx-vision');
      expect(script).toContain('OMNIVPN_RESULT_BEGIN');
    } else {
      expect(script).toContain('#!/usr/bin/env bash');
    }

    const extracted = extractDeployedUri('ok\nOMNIVPN_RESULT_BEGIN\nvless://u@1.2.3.4:443#MyUS\nOMNIVPN_RESULT_END\n');
    expect(extracted).toBe('vless://u@1.2.3.4:443#MyUS');
  });

  it('AES-256-GCM 端到端加密解密与六端冲突合并闭环通过', async () => {
    const local: SyncPayload = {
      schemaVersion: 1,
      updatedAt: 1000,
      deviceId: 'win-1',
      devicePlatform: 'windows',
      subscriptions: [],
      nodes: [{ id: 'n1', name: '香港', protocol: 'vless', server: 'hk.com', port: 443, uuid: 'u1' }],
      proxyGroups: [],
      chains: [],
      rules: [],
      rewrites: [],
      scenarios: BUILTIN_SCENARIOS,
      subStorePipeline: DEFAULT_SUBSTORE_PIPELINE,
    };
    const remote: SyncPayload = {
      ...local,
      updatedAt: 2000,
      deviceId: 'harmony-1',
      devicePlatform: 'harmonyos',
      nodes: [{ id: 'n2', name: '日本', protocol: 'hysteria2', server: 'jp.com', port: 443, password: 'p2' }],
    };

    const envelope = await encryptSyncPayload(remote, 'OmniSecretPass123');
    expect(envelope.ciphertext).not.toContain('jp.com');
    const decrypted = await decryptSyncPayload(envelope, 'OmniSecretPass123');
    expect(decrypted.devicePlatform).toBe('harmonyos');

    const merged = mergeSyncPayloads(local, decrypted);
    expect(merged.nodes).toHaveLength(2);
  });

  it('自托管多协议 VPN 服务器能编译多协议服务端配置并为多用户生成客户端连接 URI', () => {
    const server = createDefaultHostedServer('remote-vps', '45.67.89.10', '我的东京自托管');
    const compiled = compileHostedServerConfig(server);
    const parsed = JSON.parse(compiled.singBoxServerJson);
    if (isPro) {
      expect(parsed.inbounds.length).toBeGreaterThanOrEqual(3);
      expect(compiled.dockerComposeYaml).toContain('ghcr.io/sagernet/sing-box');
      expect(compiled.remoteDeployScript).toContain('omnivpn-server.service');

      const bundle = generateClientUrisForUser(server, server.users[0]);
      expect(bundle.uris.some((u) => u.startsWith('vless://'))).toBe(true);
      expect(bundle.uris.some((u) => u.startsWith('hy2://'))).toBe(true);
      expect(bundle.uris.some((u) => u.startsWith('ss://'))).toBe(true);
      expect(bundle.base64Sub.length).toBeGreaterThan(20);
    } else {
      expect(Array.isArray(parsed.inbounds)).toBe(true);
    }
  });

  it('自定义策略组与高级设置 (Mux / TLS Fragment / Hosts) 能准确编译到各内核', () => {
    const settings = {
      ...createDefaultSettings('windows'),
      mux: { enabled: true, protocol: 'h2mux' as const, maxConnections: 4, padding: true },
      tlsFragment: { enabled: true, length: '50-100', interval: '10-20' },
      customHosts: { 'nas.local': '192.168.1.99' },
    };
    const n1: UnifiedNode = { id: 'n1', name: '节点1', protocol: 'vless', server: 'a.com', port: 443, uuid: 'u1', tls: { enabled: true } };
    const sb = compileRuntimeBundle({
      nodes: [n1],
      proxyGroups: [{ id: 'g1', name: 'AI专线组', type: 'url-test', nodeIds: ['n1'] }],
      chains: [],
      rules: [],
      scenarios: BUILTIN_SCENARIOS,
      settings,
    });
    const sbDoc = JSON.parse(sb.configContent);
    if (isPro) {
      expect(sbDoc.outbounds.some((o: { tag: string }) => o.tag === 'AI专线组')).toBe(true);
      const nodeOb = sbDoc.outbounds.find((o: { tag: string }) => o.tag === 'n1');
      expect(nodeOb.multiplex.enabled).toBe(true);

      const xray = compileRuntimeBundle({
        nodes: [n1],
        chains: [],
        rules: [],
        scenarios: BUILTIN_SCENARIOS,
        settings: { ...settings, preferredCore: 'xray' },
      });
      expect(xray.configContent).toContain('"tlshello"');
      expect(xray.configContent).toContain('192.168.1.99');
    } else {
      expect(sbDoc.outbounds.some((o: { tag: string }) => o.tag === 'n1')).toBe(true);
    }
  });

  it('准确识别其他软件订阅深链与普通订阅 URL，且不会误解析为 HTTP 代理节点', () => {
    const subUrl = 'https://sub.example.com/api/v1/client/subscribe?token=abc123';
    expect(parseNodeUri(subUrl)).toBeNull();
    expect(extractSubscriptionUrl(subUrl)?.url).toBe(subUrl);
    expect(extractSubscriptionUrl(`我的机场订阅：${subUrl}`)?.url).toBe(subUrl);

    const clashLink = `clash://install-config?url=${encodeURIComponent(subUrl)}&name=MyAirport`;
    expect(extractSubscriptionUrl(clashLink)).toEqual({ url: subUrl, name: 'MyAirport' });

    const sbLink = `sing-box://import-remote-profile?url=${encodeURIComponent(subUrl)}#SBSub`;
    expect(extractSubscriptionUrl(sbLink)).toEqual({ url: subUrl, name: 'SBSub' });

    const subB64 = `sub://${encodeBase64(subUrl)}#RocketSub`;
    expect(extractSubscriptionUrl(subB64)).toEqual({ url: subUrl, name: 'RocketSub' });

    const hiddifyLink = `hiddify://import/${subUrl}#HidSub`;
    expect(extractSubscriptionUrl(hiddifyLink)).toEqual({ url: subUrl, name: 'HidSub' });

    const userInfo = parseSubscriptionUserInfo('upload=1024; download=2048; total=10737418240; expire=1800000000');
    expect(userInfo.uploadBytes).toBe(1024);
    expect(userInfo.downloadBytes).toBe(2048);
    expect(userInfo.totalBytes).toBe(10737418240);
    expect(userInfo.expireAt).toBe(1800000000 * 1000);
  });

  it('应用内 GitHub 更新引擎能正确比较版本并匹配各平台安装包', () => {
    expect(compareSemver('1.0.2', '1.0.1')).toBe(1);
    expect(compareSemver('1.0.1', '1.0.1')).toBe(0);
    const info = parseGitHubReleaseToUpdateInfo({
      currentVersion: '1.0.0',
      platform: 'android',
      mirrorPrefix: 'https://ghfast.top/',
      releaseJson: {
        tag_name: 'v1.0.2',
        body: '修复订阅导入',
        assets: [
          { name: 'OmniVPN-Setup-1.0.2-win-x64.exe', browser_download_url: 'https://github.com/a/b/win.exe', size: 80000000 },
          { name: 'OmniVPN-1.0.2-android.apk', browser_download_url: 'https://github.com/a/b/app.apk', size: 5000000 },
        ],
      },
    });
    expect(info.hasUpdate).toBe(true);
    expect(info.assetName).toBe('OmniVPN-1.0.2-android.apk');
    expect(info.downloadUrl).toBe('https://ghfast.top/https://github.com/a/b/app.apk');
  });

  it('Clash proxy-providers / rule-providers 提取与 JS 覆写脚本安全执行', () => {
    const providerYaml = `
proxy-providers:
  airport-a:
    type: http
    url: "https://sub.example.com/provider-a.yaml"
    interval: 3600
rule-providers:
  reject:
    type: http
    behavior: domain
    url: "https://rules.example.com/reject.yaml"
rules:
  - MATCH,PROXY
`;
    const parsed = autoImportContent(providerYaml);
    expect(parsed.detectedFormat).toBe('clash-yaml');
    expect(parsed.proxyProviderUrls).toHaveLength(1);
    expect(parsed.proxyProviderUrls?.[0].url).toBe('https://sub.example.com/provider-a.yaml');
    expect(parsed.ruleProviderUrls).toHaveLength(1);

    const n1: UnifiedNode = { id: 'n1', name: '节点1', protocol: 'vless', server: 'a.com', port: 443, uuid: 'u1', tls: { enabled: true } };
    const bundle = compileRuntimeBundle({
      nodes: [n1],
      chains: [],
      rules: [],
      scenarios: BUILTIN_SCENARIOS,
      settings: createDefaultSettings('windows'),
      overrideScripts: [
        { id: 'ov1', name: '改日志级别', enabled: true, code: 'config.log.level = "debug"; return config;', updatedAt: 1 },
        { id: 'ov2', name: '异常脚本隔离', enabled: true, code: 'throw new Error("boom");', updatedAt: 2 },
      ],
    });
    const cfg = JSON.parse(bundle.configContent);
    if (isPro) {
      expect(cfg.log.level).toBe('debug');
      expect(cfg.dns.servers[0].type).toBe('https');
      expect(cfg.route.default_domain_resolver).toBe('local-dns');
      expect(bundle.warnings.some((w) => w.includes('异常脚本隔离'))).toBe(true);
    } else {
      expect(cfg.route.default_domain_resolver).toBe('local-dns');
    }
  });

  it('QUIC 协议不注入 uTLS、非 TUN 模式不误用 Fake-IP 且桌面端默认开启系统代理', () => {
    const winSettings = createDefaultSettings('windows');
    expect(winSettings.systemProxy).toBe(true);
    expect(winSettings.fakeIp).toBe(false);

    const hy2: UnifiedNode = { id: 'hy2-1', name: 'HY2', protocol: 'hysteria2', server: 'hy2.com', port: 443, password: 'p', tls: { enabled: true, sni: 'hy2.com' } };
    const tuic: UnifiedNode = { id: 'tuic-1', name: 'TUIC', protocol: 'tuic', server: 'tuic.com', port: 443, uuid: 'u', password: 'p', tls: { enabled: true, sni: 'tuic.com' } };
    const bundle = compileRuntimeBundle({
      nodes: [hy2, tuic],
      chains: [],
      rules: [],
      scenarios: BUILTIN_SCENARIOS,
      settings: winSettings,
    });
    const cfg = JSON.parse(bundle.configContent);
    const hy2Ob = cfg.outbounds.find((o: { tag: string }) => o.tag === 'hy2-1');
    expect(hy2Ob.tls.utls).toBeUndefined();
    if (isPro) {
      const tuicOb = cfg.outbounds.find((o: { tag: string }) => o.tag === 'tuic-1');
      expect(tuicOb.tls.utls).toBeUndefined();
    }
    expect(cfg.dns.servers.some((s: { type: string }) => s.type === 'fakeip')).toBe(false);
  });

  it('跨端同步配对二维码 URI 编解码往返一致', () => {
    const uri = encodeSyncPairingUri({
      enabled: true,
      provider: 'webdav',
      endpoint: 'https://dav.jianguoyun.com/dav/OmniVPN',
      username: 'user@example.com',
      token: 'app-pass-123',
      vaultId: 'default',
      encryptionPassphrase: 'my-secret-pass',
      autoSyncOnChange: false,
      deviceId: 'dev1',
      devicePlatform: 'windows',
    });
    expect(uri.startsWith('omnivpn-sync://')).toBe(true);
    const decoded = decodeSyncPairingUri(uri);
    expect(decoded?.provider).toBe('webdav');
    expect(decoded?.username).toBe('user@example.com');
    expect(decoded?.token).toBe('app-pass-123');
    expect(decoded?.encryptionPassphrase).toBe('my-secret-pass');
  });

  it('不误把 Domain 猜成 AI可用，且 8 平台解锁探测准确区分全解锁/仅自制剧/送中', async () => {
    const cleaned = runSubStorePipeline(
      [{ id: 'd1', name: 'jingshu-Domain', protocol: 'vless', server: '1.2.3.4', port: 443, uuid: 'u1', tls: { enabled: true, reality: { publicKey: 'k' } } }],
      DEFAULT_SUBSTORE_PIPELINE,
    );
    expect(cleaned.nodes[0].tags).toContain('Reality');
    expect(cleaned.nodes[0].tags).not.toContain('AI可用');

    const { details, unlockedServices } = await runUnlockProbeSuite(async (url) => {
      if (url.includes('claude.ai/cdn-cgi/trace')) return { ok: true, status: 200, body: 'loc=US\n' };
      if (url.includes('claude.ai/login')) return { ok: true, status: 200, body: '<html>Login</html>' };
      if (url.includes('chatgpt.com/cdn-cgi/trace')) return { ok: true, status: 200, body: 'loc=JP\n' };
      if (url.includes('ios.chat.openai.com')) return { ok: true, status: 200, body: '{"status":"normal"}' };
      if (url.includes('gemini.google.com')) return { ok: true, status: 200, body: '45631641,null,true' };
      if (url.includes('grok.com/cdn-cgi/trace')) return { ok: true, status: 200, body: 'loc=US\n' };
      if (url.includes('grok.com')) return { ok: true, status: 200, body: '<html>Grok</html>' };
      if (url.includes('youtube.com/premium')) return { ok: true, status: 200, body: '{"countryCode":"CN"}' };
      if (url.includes('://x.com')) return { ok: true, status: 200, body: '<html>X</html>' };
      if (url.includes('netflix.com/title/80018499')) return { ok: true, status: 200, body: 'ok', headers: { 'x-originating-url': 'https://www.netflix.com/us/title/80018499' } };
      if (url.includes('netflix.com/title/70143836')) return { ok: false, status: 404, body: 'Not Found' };
      if (url.includes('tiktok.com')) return { ok: true, status: 200, body: '{"region":"US"}' };
      return { ok: false, status: 404, body: '' };
    });

    expect(details).toHaveLength(8);
    if (isPro) {
      expect(details.find((d) => d.id === 'claude')?.status).toBe('full');
      expect(details.find((d) => d.id === 'chatgpt')?.region).toBe('JP');
      expect(details.find((d) => d.id === 'youtube')?.status).toBe('blocked');
      expect(details.find((d) => d.id === 'youtube')?.note).toBe('送中(CN)');
      expect(details.find((d) => d.id === 'netflix')?.status).toBe('partial');
      expect(details.find((d) => d.id === 'netflix')?.region).toBe('US');
      expect(details.find((d) => d.id === 'tiktok')?.status).toBe('full');
      expect(unlockedServices).toContain('Netflix(仅自制)');
      expect(unlockedServices).not.toContain('YouTube(CN)');
    } else {
      expect(details.every((d) => d.status === 'unknown')).toBe(true);
    }
  });

  it('安全加密模块：AES-256-GCM AAD 防篡改、HMAC 订阅防盗链与滑动窗口限流全部生效', async () => {
    const edition = getCoreEditionInfo();
    expect(['pro', 'community']).toContain(edition.edition);
    expect(edition.appId).toBe('com.omnivpn.app');

    // 1. AES-256-GCM + AAD 封装与篡改拦截
    const env = await sealPayload('secret-vps-key-123', 'my-strong-secret-key', 'com.omnivpn.app');
    expect(env.format).toBe('omnivpn-seal-v1');
    const plain = await unsealPayload(env, 'my-strong-secret-key', 'com.omnivpn.app');
    expect(plain).toBe('secret-vps-key-123');
    await expect(unsealPayload(env, 'my-strong-secret-key', 'com.fake.repack')).rejects.toThrow(/AAD/);

    // 2. HMAC-SHA256 订阅防盗链签名校验（正常 / 篡改 / 过期）
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const sig = await signSubscriptionToken('srv1', 'usr1', 'sub-secret-key', futureExp);
    expect((await verifySubscriptionToken('srv1', 'usr1', 'sub-secret-key', futureExp, sig)).valid).toBe(true);
    expect((await verifySubscriptionToken('srv1', 'usr2', 'sub-secret-key', futureExp, sig)).valid).toBe(false);
    const pastExp = Math.floor(Date.now() / 1000) - 10;
    const expiredSig = await signSubscriptionToken('srv1', 'usr1', 'sub-secret-key', pastExp);
    expect((await verifySubscriptionToken('srv1', 'usr1', 'sub-secret-key', pastExp, expiredSig)).valid).toBe(false);

    // 3. 按 IP 滑动窗口防刷限流
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    expect(limiter.allow('1.2.3.4', 1000).allowed).toBe(true);
    expect(limiter.allow('1.2.3.4', 2000).allowed).toBe(true);
    expect(limiter.allow('1.2.3.4', 3000).allowed).toBe(false);
    expect(limiter.allow('5.6.7.8', 3000).allowed).toBe(true);
  });

  it('智能分流防错乱：同源单出口、主节点受限固定兜底、绝不误判海外 IP 及 sing-box 规则集编译校验', () => {
    const hkNode: UnifiedNode = {
      id: 'hk1',
      name: '🇭🇰 香港高速',
      region: '香港',
      protocol: 'vless',
      server: 'hk.example.com',
      port: 443,
      metrics: { latencyMs: 38, unlockedServices: ['YouTube'] },
    };
    const usNode: UnifiedNode = {
      id: 'us1',
      name: '🇺🇸 美国原生',
      region: '美国',
      protocol: 'vless',
      server: 'us.example.com',
      port: 443,
      metrics: { latencyMs: 145, unlockedServices: ['ChatGPT', 'Claude', 'Gemini'] },
    };

    const aiScenario = BUILTIN_SCENARIOS.find((s) => s.id === 'ai-services')!;
    const picked = resolveScenarioNodes(aiScenario, [hkNode, usNode]);
    expect(picked.map((n) => n.id)).toEqual(['us1']);

    const settings = createDefaultSettings('android');
    const wechatDomain = simulateRouteDecision('weixin.qq.com', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings, activeNodeId: 'hk1' });
    expect(wechatDomain.target).toBe('DIRECT');

    // 微信上海核心 IP 段直连
    const wechatIp = simulateRouteDecision('101.226.142.171', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings, activeNodeId: 'hk1' });
    expect(wechatIp.target).toBe('DIRECT');

    // 日本/海外云 IP 绝不能被粗粒度大网段误判为国内直连
    const jpIp = simulateRouteDecision('116.193.100.1', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings, activeNodeId: 'hk1' });
    expect(jpIp.target).toBe('PROXY');

    // smart-rescue + 香港主节点 -> ChatGPT 触发固定兜底到 us1
    const chatgptFromHk = simulateRouteDecision('https://chatgpt.com/c/123', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings, activeNodeId: 'hk1' });
    expect(chatgptFromHk.target).toBe('PROXY');
    expect(chatgptFromHk.resolvedNode?.id).toBe('us1');

    // smart-rescue + 美国主节点 -> ChatGPT 保持跟随主节点（绝不乱拆出口）
    const chatgptFromUs = simulateRouteDecision('https://chatgpt.com/c/123', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings, activeNodeId: 'us1' });
    expect(chatgptFromUs.resolvedNode?.id).toBe('us1');
    expect(chatgptFromUs.reason).toContain('保持同出口 IP 一致');

    // unified 严格单出口 -> 即使香港主节点也不拆分
    const chatgptUnified = simulateRouteDecision('https://chatgpt.com/c/123', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings: { ...settings, scenarioSplitMode: 'unified' }, activeNodeId: 'hk1' });
    expect(chatgptUnified.resolvedNode?.id).toBe('hk1');

    // 仅当开启 adblockEnabled 时拦截广告域名
    const adEnabled = simulateRouteDecision('doubleclick.net', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings: { ...settings, adblockEnabled: true }, activeNodeId: 'hk1' });
    expect(adEnabled.target).toBe('REJECT');

    const unknownGfwProxy = simulateRouteDecision('random-domestic-site.org', { rules: [], scenarios: BUILTIN_SCENARIOS, nodes: [hkNode, usNode], settings: { ...settings, routingStrategy: 'gfw-proxy' }, activeNodeId: 'hk1' });
    expect(unknownGfwProxy.target).toBe('DIRECT');

    if (isPro) {
      // 香港主节点 + smart-rescue：固定兜底到 us1（无 60s 漂移 urltest）且不含激进 ads 规则集
      const bundleHk = compileRuntimeBundle({
        nodes: [hkNode, usNode],
        activeNodeId: 'hk1',
        chains: [],
        rules: [],
        scenarios: BUILTIN_SCENARIOS,
        settings,
      });
      const cfgHk = JSON.parse(bundleHk.configContent);
      expect(cfgHk.route.rules[0]).toEqual({ action: 'sniff', timeout: '300ms' });
      expect(cfgHk.route.rules.some((r: { domain_suffix?: string[]; outbound?: string }) => r.domain_suffix?.includes('chatgpt.com') && r.outbound === 'us1')).toBe(true);
      expect(cfgHk.route.rule_set.some((rs: { tag: string }) => rs.tag === 'geosite-cn')).toBe(true);
      expect(cfgHk.route.rule_set.some((rs: { tag: string }) => rs.tag === 'geoip-cn')).toBe(true);
      expect(cfgHk.route.rule_set.some((rs: { tag: string }) => rs.tag === 'geosite-geolocation-!cn')).toBe(true);
      expect(cfgHk.route.rule_set.some((rs: { tag: string }) => rs.tag === 'geosite-category-ads-all')).toBe(false);
      expect(cfgHk.dns.independent_cache).toBeUndefined();
      expect(cfgHk.experimental.cache_file).toBeUndefined();

      // 美国主节点 + smart-rescue：ChatGPT 走 PROXY 单出口不拆 IP
      const bundleUs = compileRuntimeBundle({
        nodes: [hkNode, usNode],
        activeNodeId: 'us1',
        chains: [],
        rules: [],
        scenarios: BUILTIN_SCENARIOS,
        settings,
      });
      const cfgUs = JSON.parse(bundleUs.configContent);
      expect(cfgUs.route.rules.some((r: { domain_suffix?: string[]; outbound?: string }) => r.domain_suffix?.includes('chatgpt.com') && r.outbound === 'PROXY')).toBe(true);
    }
  });
});
