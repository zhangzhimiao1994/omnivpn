/**
 * OmniVPN 官方下载着陆页逻辑
 * - 集中配置 TestFlight / Telegram / 镜像线路
 * - 自动拉取 GitHub Releases 最新版本（带 15 分钟缓存与 v1.0.14 兜底）
 * - 自动探测访客操作系统与架构并高亮推荐下载
 * - 交互式 8 平台解锁实测演示与 Docker 命令一键复制
 */
const SITE_CONFIG = {
  repo: 'zhangzhimiao1994/omnivpn',
  fallbackVersion: '1.0.16',
  // 开通 iOS TestFlight 公开公测链接后填入此处（例如 https://testflight.apple.com/join/XXXXXXXX）
  testflightUrl: '',
  // Telegram 官方频道与社区入口
  telegramChannelUrl: 'https://t.me/omnivpn_official',
  telegramGroupUrl: 'https://t.me/omnivpn_official',
  mirrors: [
    { id: 'ghproxy', label: '国内镜像 1 (gh-proxy)', prefix: 'https://gh-proxy.com/' },
    { id: 'ghproxy2', label: '国内镜像 2 (ghproxy.net)', prefix: 'https://ghproxy.net/' },
    { id: 'direct', label: 'GitHub 官方直连', prefix: '' },
  ],
};

const DEMO_NODES = [
  {
    id: 'us-home',
    name: '🇺🇸 美国洛杉矶 原生家宽',
    proto: 'VLESS / REALITY',
    latency: '128 ms',
    speed: '312 Mbps',
    score: '98 分',
    tip: '全平台原生绿灯：主出口即可直连 Claude / ChatGPT / Gemini / Netflix / TikTok，无需切节点。',
    unlocks: [
      { name: 'Claude', status: 'full', text: '全解锁 · US' },
      { name: 'ChatGPT', status: 'full', text: '全解锁 · US' },
      { name: 'Gemini', status: 'full', text: '全解锁 · US' },
      { name: 'Grok', status: 'full', text: '全解锁 · US' },
      { name: 'YouTube', status: 'full', text: '无送中 · US' },
      { name: 'X (Twitter)', status: 'full', text: '直通可用' },
      { name: 'Netflix', status: 'full', text: '完整剧库 · US' },
      { name: 'TikTok', status: 'full', text: '全解锁 · US' },
    ],
  },
  {
    id: 'jp-game',
    name: '🇯🇵 日本东京 IIJ 低延迟',
    proto: 'HYSTERIA2',
    latency: '54 ms',
    speed: '480 Mbps',
    score: '94 分',
    tip: '低延迟主力节点：AI 与日区流媒体全开，Netflix 仅自制剧清晰标注黄点，拒绝盲连踩坑。',
    unlocks: [
      { name: 'Claude', status: 'full', text: '全解锁 · JP' },
      { name: 'ChatGPT', status: 'full', text: '全解锁 · JP' },
      { name: 'Gemini', status: 'full', text: '全解锁 · JP' },
      { name: 'Grok', status: 'full', text: '全解锁 · JP' },
      { name: 'YouTube', status: 'full', text: '无送中 · JP' },
      { name: 'X (Twitter)', status: 'full', text: '直通可用' },
      { name: 'Netflix', status: 'partial', text: '仅自制剧 · JP' },
      { name: 'TikTok', status: 'full', text: '全解锁 · JP' },
    ],
  },
  {
    id: 'hk-line',
    name: '🇭🇰 香港 IEPL 极速专线',
    proto: 'TROJAN / TLS',
    latency: '26 ms',
    speed: '620 Mbps',
    score: '91 分',
    tip: '开启「防应用错乱真智能分流」：日常网页走 26ms 香港专线，访问 Claude/ChatGPT 自动固定兜底至已解锁美/日节点！',
    unlocks: [
      { name: 'Claude', status: 'blocked', text: '受限 · 自动兜底' },
      { name: 'ChatGPT', status: 'blocked', text: '受限 · 自动兜底' },
      { name: 'Gemini', status: 'blocked', text: '受限 · 自动兜底' },
      { name: 'Grok', status: 'full', text: '全解锁 · HK' },
      { name: 'YouTube', status: 'full', text: '无送中 · HK' },
      { name: 'X (Twitter)', status: 'full', text: '直通可用' },
      { name: 'Netflix', status: 'full', text: '完整剧库 · HK' },
      { name: 'TikTok', status: 'blocked', text: '港版受限' },
    ],
  },
];

let currentVersion = SITE_CONFIG.fallbackVersion;
let currentMirrorId = 'ghproxy';
let detectedPlatform = 'windows';

function buildAssetUrl(filename) {
  const raw = `https://github.com/${SITE_CONFIG.repo}/releases/download/v${currentVersion}/${filename}`;
  const mirror = SITE_CONFIG.mirrors.find((m) => m.id === currentMirrorId) || SITE_CONFIG.mirrors[0];
  return `${mirror.prefix}${raw}`;
}

function detectUserPlatform() {
  const ua = navigator.userAgent || '';
  const plat = (navigator.platform || '').toLowerCase();
  if (/harmonyos|openharmony/i.test(ua)) return 'harmonyos';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (plat === 'macintel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/mac/i.test(ua) || /mac/i.test(plat)) return 'macos';
  if (/linux/i.test(ua) || /linux/i.test(plat)) return 'linux';
  return 'windows';
}

function getRecommendedDownload(platform) {
  const v = currentVersion;
  switch (platform) {
    case 'android':
      return {
        label: 'Android (64位主流手机 · ~28MB)',
        btnText: `下载 Android 精简版 (v${v})`,
        href: buildAssetUrl(`OmniVPN-${v}-android-arm64.apk`),
        cardId: 'card-android',
      };
    case 'macos':
      return {
        label: 'macOS (Apple Silicon M1~M4 官方签名)',
        btnText: `下载 macOS Apple Silicon (v${v})`,
        href: buildAssetUrl(`OmniVPN-${v}-mac-arm64.dmg`),
        cardId: 'card-macos',
      };
    case 'ios':
      return {
        label: 'iOS / iPadOS (内置 Libbox 1.14.9)',
        btnText: SITE_CONFIG.testflightUrl ? '加入 iOS TestFlight 免费公测' : `查看 iOS TestFlight / IPA 安装指南`,
        href: SITE_CONFIG.testflightUrl || `https://github.com/${SITE_CONFIG.repo}/blob/main/docs/IOS_GUIDE.md`,
        cardId: 'card-ios',
      };
    case 'linux':
      return {
        label: 'Linux 桌面 / NAS / OpenWrt',
        btnText: `下载 Linux AppImage (v${v})`,
        href: buildAssetUrl(`OmniVPN-${v}-linux-x86_64.AppImage`),
        cardId: 'card-linux',
      };
    case 'harmonyos':
      return {
        label: 'HarmonyOS NEXT (纯血鸿蒙)',
        btnText: '查看鸿蒙一键编译装机指南',
        href: `https://github.com/${SITE_CONFIG.repo}/blob/main/docs/HARMONYOS_GUIDE.md`,
        cardId: 'card-harmonyos',
      };
    default:
      return {
        label: 'Windows 10 / 11 (64位 · 内置 sing-box)',
        btnText: `下载 Windows 安装版 (v${v})`,
        href: buildAssetUrl(`OmniVPN-Setup-${v}-win-x64.exe`),
        cardId: 'card-windows',
      };
  }
}

function refreshAllLinks() {
  const v = currentVersion;
  document.querySelectorAll('[data-version]').forEach((el) => {
    el.textContent = `v${v}`;
  });

  // 更新全部带 data-asset 的下载按钮
  document.querySelectorAll('[data-asset]').forEach((el) => {
    const tpl = el.getAttribute('data-asset');
    if (!tpl) return;
    const filename = tpl.replace(/\{v\}/g, v);
    el.setAttribute('href', buildAssetUrl(filename));
  });

  // 更新 iOS TestFlight 与社区入口
  const tfBtn = document.getElementById('ios-testflight-btn');
  if (tfBtn) {
    if (SITE_CONFIG.testflightUrl) {
      tfBtn.setAttribute('href', SITE_CONFIG.testflightUrl);
      tfBtn.querySelector('.dl-btn-main').textContent = '加入 TestFlight 免费公测';
    } else {
      tfBtn.setAttribute('href', `https://github.com/${SITE_CONFIG.repo}/blob/main/docs/IOS_GUIDE.md`);
    }
  }

  const tgChannel = document.getElementById('link-tg-channel');
  if (tgChannel && SITE_CONFIG.telegramChannelUrl) {
    tgChannel.setAttribute('href', SITE_CONFIG.telegramChannelUrl);
  }
  const tgGroup = document.getElementById('link-tg-group');
  if (tgGroup && SITE_CONFIG.telegramGroupUrl) {
    tgGroup.setAttribute('href', SITE_CONFIG.telegramGroupUrl);
  }

  // 更新首屏智能推荐 CTA
  const rec = getRecommendedDownload(detectedPlatform);
  const detectedEl = document.getElementById('detected-os');
  const primaryBtn = document.getElementById('hero-primary-download');
  if (detectedEl) detectedEl.textContent = rec.label;
  if (primaryBtn) {
    primaryBtn.textContent = `⬇ ${rec.btnText}`;
    primaryBtn.setAttribute('href', rec.href);
  }

  // 高亮对应下载卡片
  document.querySelectorAll('.dl-card').forEach((card) => card.classList.remove('recommended'));
  const targetCard = document.getElementById(rec.cardId);
  if (targetCard) targetCard.classList.add('recommended');
}

function renderMirrorTabs() {
  const wrap = document.getElementById('mirror-tabs');
  if (!wrap) return;
  wrap.innerHTML = '';
  SITE_CONFIG.mirrors.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mirror-btn${m.id === currentMirrorId ? ' active' : ''}`;
    btn.textContent = m.label;
    btn.addEventListener('click', () => {
      currentMirrorId = m.id;
      renderMirrorTabs();
      refreshAllLinks();
    });
    wrap.appendChild(btn);
  });
}

function renderDemo(nodeId) {
  const node = DEMO_NODES.find((n) => n.id === nodeId) || DEMO_NODES[0];
  document.querySelectorAll('.demo-node-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-node') === node.id);
  });
  const protoEl = document.getElementById('demo-proto');
  const latEl = document.getElementById('demo-latency');
  const spdEl = document.getElementById('demo-speed');
  const scoreEl = document.getElementById('demo-score');
  const tipEl = document.getElementById('demo-tip');
  const gridEl = document.getElementById('demo-unlock-grid');

  if (protoEl) protoEl.textContent = node.proto;
  if (latEl) latEl.textContent = node.latency;
  if (spdEl) spdEl.textContent = node.speed;
  if (scoreEl) scoreEl.textContent = node.score;
  if (tipEl) tipEl.textContent = `💡 ${node.tip}`;

  if (gridEl) {
    gridEl.innerHTML = node.unlocks
      .map(
        (u) => `
      <div class="unlock-item ${u.status}">
        <div class="unlock-left">
          <span class="dot ${u.status}"></span>
          <span>${u.name}</span>
        </div>
        <span class="unlock-status">${u.text}</span>
      </div>`,
      )
      .join('');
  }
}

async function fetchLatestReleaseVersion() {
  const cacheKey = 'omnivpn_latest_release_v1';
  try {
    const cachedRaw = localStorage.getItem(cacheKey);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && cached.version && Date.now() - cached.ts < 15 * 60 * 1000) {
        currentVersion = cached.version;
        refreshAllLinks();
        return;
      }
    }
  } catch {
    // 忽略本地存储读取异常
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`https://api.github.com/repos/${SITE_CONFIG.repo}/releases/latest`, {
      signal: ctrl.signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    clearTimeout(timer);
    if (!res.ok) return;
    const data = await res.json();
    const tag = String(data.tag_name || '').replace(/^v/i, '').trim();
    if (/^\d+\.\d+\.\d+/.test(tag)) {
      currentVersion = tag;
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ version: tag, ts: Date.now() }));
      } catch {
        // 忽略缓存写入异常
      }
      refreshAllLinks();
    }
  } catch {
    // 网络受限时保持 fallbackVersion，无需报错
  }
}

function setupInteractiveControls() {
  // 8 平台解锁示例切换
  document.querySelectorAll('.demo-node-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderDemo(btn.getAttribute('data-node'));
    });
  });

  // Docker 一键复制
  const copyDockerBtn = document.getElementById('copy-docker-btn');
  const dockerCode = document.getElementById('docker-cmd');
  if (copyDockerBtn && dockerCode) {
    copyDockerBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(dockerCode.textContent.trim());
        const old = copyDockerBtn.textContent;
        copyDockerBtn.textContent = '✓ 已复制命令';
        setTimeout(() => {
          copyDockerBtn.textContent = old;
        }, 2000);
      } catch {
        copyDockerBtn.textContent = '请手动选中复制';
      }
    });
  }

  // FAQ 手风琴
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (item) item.classList.toggle('open');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  detectedPlatform = detectUserPlatform();
  renderMirrorTabs();
  refreshAllLinks();
  renderDemo(DEMO_NODES[0].id);
  setupInteractiveControls();
  void fetchLatestReleaseVersion();
});
