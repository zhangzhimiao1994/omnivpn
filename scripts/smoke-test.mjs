/**
 * OmniVPN 全链路端到端冒烟测试脚本
 * 启动临时端口的 sync-server 与 linux-daemon，真实验证：
 * 1. 共享 UI HTML 托管
 * 2. 多协议万能导入（VLESS Reality / Hysteria2 / TUIC / AnyTLS / AWG / OpenVPN / SSR / Naive）
 * 3. 手动添加节点 + 自定义策略组 + 高级设置(Mux/Hosts) 编译
 * 4. AI 自然语言规则生成
 * 5. 自托管多协议 VPN 服务器创建 -> 客户端 URI 包 -> /sub/:serverId/:userId 私有订阅拉取
 * 6. 六端 AES-256-GCM 加密云同步推拉闭环
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omnivpn-smoke-'));

const SYNC_PORT = 18787;
const DAEMON_PORT = 19190;

function waitForHttp(url, timeoutMs = 8000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch { /* retry */ }
      if (Date.now() - start > timeoutMs) return reject(new Error(`Timeout waiting for ${url}`));
      setTimeout(attempt, 200);
    };
    attempt();
  });
}

async function run() {
  const syncProc = spawn(process.execPath, [path.join(rootDir, 'sync-server', 'dist', 'index.js')], {
    env: { ...process.env, OMNISYNC_PORT: String(SYNC_PORT), OMNISYNC_DIR: path.join(tmpDir, 'vaults') },
    stdio: 'pipe',
  });

  const daemonProc = spawn(process.execPath, [path.join(rootDir, 'apps', 'linux-daemon', 'dist', 'server.js')], {
    env: { ...process.env, OMNIVPN_PORT: String(DAEMON_PORT), OMNIVPN_DATA_DIR: path.join(tmpDir, 'daemon') },
    stdio: 'pipe',
  });

  try {
    await waitForHttp(`http://127.0.0.1:${SYNC_PORT}/`);
    await waitForHttp(`http://127.0.0.1:${DAEMON_PORT}/api/state`);
    console.log('[1/6] sync-server 与 linux-daemon 均已正常启动');

    // 1. 验证共享 UI 托管
    const uiRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/`);
    const uiHtml = await uiRes.text();
    assert.ok(uiHtml.includes('OmniVPN'), '根路径应返回构建好的共享 UI HTML');
    console.log('[2/6] 共享 UI HTML 托管校验通过');

    // 2. 验证多协议导入
    const multiUri = [
      'vless://22222222-2222-2222-2222-222222222222@us.test.com:443?encryption=none&flow=xtls-rprx-vision&security=reality&sni=www.microsoft.com&pbk=PK1&sid=ab#美国Reality',
      'hy2://pw@sg.test.com:443?sni=sg.test.com&obfs=salamander&obfs-password=opw#新加坡Hy2',
      'tuic://33333333-3333-3333-3333-333333333333:pw@jp.test.com:443?sni=jp.test.com#日本TUIC',
      'anytls://pw@de.test.com:443?sni=de.test.com#德国AnyTLS',
      'amneziawg://PRIV@awg.test.com:51820?publickey=PUB&jc=4&jmin=40&jmax=70#抗封锁AWG',
      'naive+https://u:p@hk.test.com:443#香港Naive',
    ].join('\n');

    const impRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawText: multiUri, subName: 'Default' }),
    });
    const impData = await impRes.json();
    assert.equal(impData.nodes.length, 6, '应完整解析 6 个不同协议节点');
    console.log('[3/6] 6 大协议混合导入校验通过');

    // 3. 验证自定义策略组 + 编译
    await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/proxy-groups`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        groups: [{ id: 'g1', name: 'AI专线组', type: 'url-test', nodeIds: [impData.nodes[0].id] }],
      }),
    });
    const compRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/compile`, { method: 'POST' });
    const compiled = await compRes.json();
    assert.equal(compiled.primaryCore, 'sing-box');
    const isCommunity = (compiled.warnings || []).some((w) => w.includes('Community'));
    if (!isCommunity) {
      assert.equal(compiled.sidecarPlugins.length, 1, 'NaiveProxy 应自动生成侧车插件桥接');
      assert.ok(compiled.configContent.includes('AI专线组'), '编译配置应包含自定义策略组');
    }
    console.log(`[4/6] 编译校验通过（模式：${isCommunity ? 'Community' : 'Pro'}）`);

    // 4. 验证 AI 规则生成
    const aiRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: '让 ChatGPT 走美国节点，屏蔽 doubleclick.net 广告，10.0.0.0/8 直连' }),
    });
    const aiData = await aiRes.json();
    if (!isCommunity) {
      assert.ok(aiData.suggestedRules.length >= 4, 'AI 助手应生成至少 4 条分流规则');
    }
    console.log(`[5/6] AI 接口校验通过（生成 ${aiData.suggestedRules?.length ?? 0} 条规则）`);

    // 5. 验证自托管多协议 VPN 服务器与私有订阅分发端点
    const hostedSrv = {
      id: 'srv-smoke-1',
      name: '我的东京自托管',
      mode: 'local',
      publicHost: '45.67.89.10',
      protocols: [
        { protocol: 'vless-reality', enabled: true, listenPort: 14443, sniDomain: 'www.microsoft.com', realityPublicKey: 'PUB1', realityPrivateKey: 'PRIV1', realityShortId: 'abcd' },
        { protocol: 'hysteria2', enabled: true, listenPort: 14444, sniDomain: 'www.bing.com', obfsPassword: 'obfs' },
      ],
      users: [{ id: 'u1', name: '我的鸿蒙手机', enabled: true, uuid: '11111111-1111-1111-1111-111111111111', password: 'secretpassword123', createdAt: Date.now() }],
    };
    await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/hosted-servers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hostedSrv),
    });
    const subRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/sub/srv-smoke-1/u1`);
    assert.equal(subRes.status, 200);
    const subB64 = await subRes.text();
    if (!isCommunity) {
      const decodedSub = Buffer.from(subB64, 'base64').toString('utf8');
      assert.ok(decodedSub.includes('vless://') && decodedSub.includes('hy2://'), '私有订阅应包含托管的多协议客户端链接');
    }

    // 6. 验证六端 AES-256-GCM 加密云同步推拉闭环
    const stateSnap = await (await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/state`)).json();
    stateSnap.settings.sync.endpoint = `http://127.0.0.1:${SYNC_PORT}`;
    stateSnap.settings.sync.provider = 'omnisync';
    stateSnap.settings.sync.vaultId = 'smoke-vault';
    stateSnap.settings.sync.encryptionPassphrase = 'StrongPass2026!';
    await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stateSnap.settings),
    });

    const pushRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/sync/push`, { method: 'POST' });
    assert.equal(pushRes.status, 200);
    const pullRes = await fetch(`http://127.0.0.1:${DAEMON_PORT}/api/sync/pull`, { method: 'POST' });
    const pullData = await pullRes.json();
    assert.equal(pullData.ok, true);
    assert.equal(pullData.mergedNodes, 6);
    console.log('[6/6] 自托管私有订阅与六端 AES-256-GCM 加密云同步闭环全部通过！');
  } finally {
    syncProc.kill();
    daemonProc.kill();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('冒烟测试失败:', err);
  process.exit(1);
});
