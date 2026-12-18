/**
 * 8 平台 AI 与流媒体解锁测评分享海报弹窗（产品内裂变组件）
 * - 纯浏览器 Canvas 高清绘制，自动脱敏服务器 IP/域名/凭据，保护用户隐私
 * - 支持隐藏节点原名、一键下载高清 PNG、复制图片、复制文字测评报告与弹窗内触发重测
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  EyeOff,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import type { UnifiedNode, UnlockServiceId, UnlockServiceResult } from '@omnivpn/core';

interface Props {
  node: UnifiedNode;
  onClose: () => void;
  onProbeUnlock?: (nodeId: string) => Promise<void>;
}

const SITE_URL = 'https://zhangzhimiao1994.github.io/omnivpn/';
const REPO_SHORT = 'github.com/zhangzhimiao1994/omnivpn';

const PLATFORMS: Array<{ id: UnlockServiceId; label: string; category: 'ai' | 'streaming' }> = [
  { id: 'claude', label: 'Claude', category: 'ai' },
  { id: 'chatgpt', label: 'ChatGPT', category: 'ai' },
  { id: 'gemini', label: 'Gemini', category: 'ai' },
  { id: 'grok', label: 'Grok', category: 'ai' },
  { id: 'youtube', label: 'YouTube', category: 'streaming' },
  { id: 'x', label: 'X (Twitter)', category: 'streaming' },
  { id: 'netflix', label: 'Netflix', category: 'streaming' },
  { id: 'tiktok', label: 'TikTok', category: 'streaming' },
];

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function copyTextCrossPlatform(text: string): Promise<boolean> {
  try {
    if (window.omniAndroidBridge) {
      window.omniAndroidBridge.invoke('writeClipboard', JSON.stringify({ text }));
      return Promise.resolve(true);
    }
    if (window.webkit?.messageHandlers?.omniIosBridge) {
      window.webkit.messageHandlers.omniIosBridge.postMessage({ method: 'writeClipboard', payload: { text } });
      return Promise.resolve(true);
    }
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => false,
      );
    }
  } catch {
    // 忽略异常，回退 false
  }
  return Promise.resolve(false);
}

export const UnlockPosterModal: React.FC<Props> = ({ node, onClose, onProbeUnlock }) => {
  const [hideNodeName, setHideNodeName] = useState(false);
  const [posterUrl, setPosterUrl] = useState<string>('');
  const [rendering, setRendering] = useState(true);
  const [probing, setProbing] = useState(false);
  const [feedback, setFeedback] = useState<string>('');

  const detailMap = useMemo(() => {
    const map = new Map<UnlockServiceId, UnlockServiceResult>();
    for (const item of node.metrics?.unlockDetails || []) {
      map.set(item.id, item);
    }
    return map;
  }, [node.metrics?.unlockDetails]);

  const hasUnlockData = (node.metrics?.unlockDetails?.length ?? 0) > 0;

  const protoLabel =
    node.protocol === 'vless' && node.tls?.reality
      ? 'VLESS / REALITY'
      : node.protocol.toUpperCase();

  const displayTitle = useMemo(() => {
    const flag = node.emoji || '🌐';
    if (hideNodeName) {
      const regionText = node.region ? `${node.region} ` : '';
      return `${flag} ${regionText}${protoLabel} 节点实测`;
    }
    return `${flag} ${node.name}`;
  }, [hideNodeName, node.emoji, node.name, node.region, protoLabel]);

  const summaryStats = useMemo(() => {
    let aiOk = 0;
    let streamOk = 0;
    for (const p of PLATFORMS) {
      const d = detailMap.get(p.id);
      if (d && (d.status === 'full' || d.status === 'partial')) {
        if (p.category === 'ai') aiOk++;
        else streamOk++;
      }
    }
    return { aiOk, streamOk };
  }, [detailMap]);

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2600);
  };

  // 生成高清 Canvas 海报
  useEffect(() => {
    let cancelled = false;
    const renderPoster = async () => {
      setRendering(true);
      try {
        const W = 900;
        const H = 1180;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 1. 深空渐变背景与顶部青绿光晕
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#020617');
        bgGrad.addColorStop(0.55, '#0b132b');
        bgGrad.addColorStop(1, '#042f2e');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        const glow = ctx.createRadialGradient(180, 120, 10, 180, 120, 440);
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
        glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        const glow2 = ctx.createRadialGradient(780, 1020, 10, 780, 1020, 380);
        glow2.addColorStop(0, 'rgba(52, 211, 153, 0.16)');
        glow2.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = glow2;
        ctx.fillRect(0, 0, W, H);

        // 外边框
        drawRoundRect(ctx, 20, 20, W - 40, H - 40, 28);
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const fontSans =
          '"PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

        // 2. 品牌顶栏：盾牌 Logo + 标题 + 脱敏徽章
        const logoGrad = ctx.createLinearGradient(56, 56, 120, 120);
        logoGrad.addColorStop(0, '#22d3ee');
        logoGrad.addColorStop(1, '#34d399');
        drawRoundRect(ctx, 56, 54, 64, 64, 16);
        ctx.fillStyle = logoGrad;
        ctx.fill();

        // 盾牌图形
        ctx.beginPath();
        ctx.moveTo(88, 66);
        ctx.lineTo(106, 73);
        ctx.lineTo(106, 89);
        ctx.bezierCurveTo(106, 100, 98, 107, 88, 111);
        ctx.bezierCurveTo(78, 107, 70, 100, 70, 89);
        ctx.lineTo(70, 73);
        ctx.closePath();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(81, 88);
        ctx.lineTo(86, 94);
        ctx.lineTo(96, 81);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = `800 32px ${fontSans}`;
        ctx.fillText('OmniVPN 全维智联', 138, 86);

        ctx.fillStyle = '#94a3b8';
        ctx.font = `500 17px ${fontSans}`;
        ctx.fillText('8 平台 AI 与流媒体真实解锁测评报告', 138, 114);

        // 右上角隐私脱敏徽章 + 实测时间
        drawRoundRect(ctx, 686, 54, 158, 34, 17);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#6ee7b7';
        ctx.font = `600 14px ${fontSans}`;
        ctx.textAlign = 'center';
        ctx.fillText('🔒 服务器已脱敏', 765, 76);

        const now = new Date();
        const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        ctx.fillStyle = '#64748b';
        ctx.font = `500 14px ${fontMono}`;
        ctx.textAlign = 'right';
        ctx.fillText(timeStr, 844, 113);
        ctx.textAlign = 'left';

        // 3. 节点摘要卡片
        drawRoundRect(ctx, 56, 146, 788, 184, 22);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 28px ${fontSans}`;
        ctx.fillText(truncateText(ctx, displayTitle, 540), 82, 194);

        // 协议标签
        ctx.font = `700 14px ${fontMono}`;
        const protoW = Math.max(108, ctx.measureText(protoLabel).width + 28);
        drawRoundRect(ctx, 844 - 26 - protoW, 168, protoW, 32, 10);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.stroke();
        ctx.fillStyle = '#fcd34d';
        ctx.textAlign = 'center';
        ctx.fillText(protoLabel, 844 - 26 - protoW / 2, 189);
        ctx.textAlign = 'left';

        // 3 项指标格 + 解锁概览
        const lat = node.metrics?.latencyMs;
        const latText = lat === undefined ? '未测' : lat < 0 ? '超时' : `${lat} ms`;
        const latColor = lat === undefined ? '#94a3b8' : lat < 0 ? '#fb7185' : lat < 150 ? '#34d399' : '#fbbf24';
        const speedText = node.metrics?.downloadMbps ? `${node.metrics.downloadMbps} Mbps` : '待测';
        const scoreText = node.metrics?.score !== undefined ? `${node.metrics.score} 分` : '—';
        const unlockOverview = `AI ${summaryStats.aiOk}/4 · 流媒体 ${summaryStats.streamOk}/4`;

        const statItems = [
          { label: '外网真实延迟', value: latText, color: latColor },
          { label: '实测下载带宽', value: speedText, color: '#38bdf8' },
          { label: '节点综合评分', value: scoreText, color: '#22d3ee' },
          { label: '解锁总览', value: unlockOverview, color: '#34d399' },
        ];
        const cardW = 174;
        const gap = 14;
        statItems.forEach((s, i) => {
          const sx = 82 + i * (cardW + gap);
          const sy = 224;
          drawRoundRect(ctx, sx, sy, cardW, 84, 14);
          ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.9)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#94a3b8';
          ctx.font = `500 13px ${fontSans}`;
          ctx.fillText(s.label, sx + 14, sy + 28);

          ctx.fillStyle = s.color;
          ctx.font = `700 ${i === 3 ? 17 : 22}px ${fontSans}`;
          ctx.fillText(s.value, sx + 14, sy + 62);
        });

        // 4. 8 平台解锁矩阵标题
        ctx.fillStyle = '#e2e8f0';
        ctx.font = `700 20px ${fontSans}`;
        ctx.fillText('8 大主流 AI 与流媒体平台实测明细', 56, 376);

        ctx.fillStyle = '#64748b';
        ctx.font = `500 14px ${fontSans}`;
        ctx.textAlign = 'right';
        ctx.fillText('通过端口隔离独立内核实测，非猜名标签', 844, 376);
        ctx.textAlign = 'left';

        // 2 列 x 4 行平台卡片
        const colW = 384;
        const rowH = 120;
        const colGap = 20;
        const rowGap = 16;
        const gridTop = 398;

        PLATFORMS.forEach((p, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = 56 + col * (colW + colGap);
          const y = gridTop + row * (rowH + rowGap);
          const info = detailMap.get(p.id);
          const status = info?.status ?? 'unknown';

          const style =
            status === 'full'
              ? {
                  bg: 'rgba(6, 78, 59, 0.28)',
                  border: 'rgba(16, 185, 129, 0.45)',
                  dot: '#34d399',
                  badgeBg: 'rgba(16, 185, 129, 0.18)',
                  badgeText: '#6ee7b7',
                  statusLabel: '全解锁',
                }
              : status === 'partial'
                ? {
                    bg: 'rgba(120, 53, 15, 0.24)',
                    border: 'rgba(245, 158, 11, 0.45)',
                    dot: '#fbbf24',
                    badgeBg: 'rgba(245, 158, 11, 0.18)',
                    badgeText: '#fcd34d',
                    statusLabel: '部分解锁',
                  }
                : status === 'blocked'
                  ? {
                      bg: 'rgba(15, 23, 42, 0.65)',
                      border: 'rgba(244, 63, 94, 0.35)',
                      dot: '#f43f5e',
                      badgeBg: 'rgba(244, 63, 94, 0.15)',
                      badgeText: '#fda4af',
                      statusLabel: '受限',
                    }
                  : {
                      bg: 'rgba(15, 23, 42, 0.55)',
                      border: 'rgba(51, 65, 85, 0.7)',
                      dot: '#64748b',
                      badgeBg: 'rgba(100, 116, 139, 0.18)',
                      badgeText: '#94a3b8',
                      statusLabel: '未检测',
                    };

          drawRoundRect(ctx, x, y, colW, rowH, 18);
          ctx.fillStyle = style.bg;
          ctx.fill();
          ctx.strokeStyle = style.border;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // 状态点 + 平台名
          ctx.beginPath();
          ctx.arc(x + 26, y + 40, 6, 0, Math.PI * 2);
          ctx.fillStyle = style.dot;
          ctx.fill();

          ctx.fillStyle = '#f8fafc';
          ctx.font = `700 22px ${fontSans}`;
          ctx.fillText(p.label, x + 44, y + 47);

          // 分类角标
          ctx.fillStyle = '#64748b';
          ctx.font = `600 12px ${fontSans}`;
          ctx.fillText(p.category === 'ai' ? 'AI 服务' : '流媒体 / 社交', x + 44, y + 72);

          // 右侧状态徽章
          const badgeText = info?.region && status !== 'blocked' ? `${style.statusLabel} · ${info.region}` : style.statusLabel;
          ctx.font = `700 14px ${fontSans}`;
          const bW = Math.max(82, ctx.measureText(badgeText).width + 24);
          drawRoundRect(ctx, x + colW - 18 - bW, y + 24, bW, 30, 15);
          ctx.fillStyle = style.badgeBg;
          ctx.fill();
          ctx.fillStyle = style.badgeText;
          ctx.textAlign = 'center';
          ctx.fillText(badgeText, x + colW - 18 - bW / 2, y + 44);
          ctx.textAlign = 'left';

          // 底部备注说明
          const noteText = info?.note || (status === 'unknown' ? '点击客户端「8 平台解锁」即可实测' : status === 'full' ? '原生可用，支持直接访问' : status === 'blocked' ? '当前出口 IP 暂不支持该平台' : '受限或仅部分区域内容可用');
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `500 13px ${fontSans}`;
          ctx.fillText(truncateText(ctx, noteText, colW - 40), x + 22, y + 100);
        });

        // 5. 底部品牌裂变引流区 + 真实二维码
        const footerY = 958;
        drawRoundRect(ctx, 56, footerY, 788, 170, 22);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#22d3ee';
        ctx.font = `700 22px ${fontSans}`;
        ctx.fillText('由 OmniVPN 免费开源客户端自动实测生成', 84, footerY + 46);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = `500 16px ${fontSans}`;
        ctx.fillText('20+ 协议多核编排 · 免连接 8 平台解锁 · 防错乱智能分流 · 加密同步', 84, footerY + 80);

        ctx.fillStyle = '#94a3b8';
        ctx.font = `500 14px ${fontSans}`;
        ctx.fillText('覆盖 Windows / macOS / Linux / Android / iOS / 鸿蒙 / Docker 软路由', 84, footerY + 108);

        ctx.fillStyle = '#34d399';
        ctx.font = `600 15px ${fontMono}`;
        ctx.fillText(REPO_SHORT, 84, footerY + 142);

        // 右侧二维码卡片
        const qrDataUrl = await QRCode.toDataURL(SITE_URL, {
          width: 240,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#020617', light: '#ffffff' },
        });
        const qrImg = await loadImage(qrDataUrl);
        drawRoundRect(ctx, 692, footerY + 16, 126, 126, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.drawImage(qrImg, 698, footerY + 22, 114, 114);

        ctx.fillStyle = '#94a3b8';
        ctx.font = `600 12px ${fontSans}`;
        ctx.textAlign = 'center';
        ctx.fillText('扫码免费下载', 755, footerY + 158);
        ctx.textAlign = 'left';

        if (!cancelled) {
          setPosterUrl(canvas.toDataURL('image/png'));
          setRendering(false);
        }
      } catch {
        if (!cancelled) setRendering(false);
      }
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [displayTitle, detailMap, node.metrics?.downloadMbps, node.metrics?.latencyMs, node.metrics?.score, protoLabel, summaryStats]);

  const handleDownloadPng = () => {
    if (!posterUrl) return;
    const safeName = (hideNodeName ? node.region || node.protocol : node.name)
      .replace(/[^\w\u4e00-\u9fa5-]+/g, '_')
      .slice(0, 32);
    const a = document.createElement('a');
    a.href = posterUrl;
    a.download = `OmniVPN-解锁报告-${safeName || 'node'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    flashFeedback('高清海报 PNG 已开始保存');
  };

  const handleCopyImage = async () => {
    if (!posterUrl) return;
    try {
      const resp = await fetch(posterUrl);
      const blob = await resp.blob();
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        flashFeedback('海报图片已复制到剪贴板，可直接粘贴发送！');
        return;
      }
      flashFeedback('当前环境不支持直接复制图片，请点击「保存 PNG」或长按图片保存');
    } catch {
      flashFeedback('复制图片受系统限制，请改用「保存 PNG」或「复制文字报告」');
    }
  };

  const handleCopyText = async () => {
    const lat = node.metrics?.latencyMs;
    const latStr = lat === undefined ? '未测' : lat < 0 ? '超时' : `${lat}ms`;
    const speedStr = node.metrics?.downloadMbps ? ` | 带宽: ${node.metrics.downloadMbps} Mbps` : '';
    const lines = [
      `🛡️ OmniVPN 8 平台解锁实测报告（服务器已脱敏）`,
      `节点：${displayTitle} [${protoLabel}]`,
      `延迟：${latStr}${speedStr} | AI ${summaryStats.aiOk}/4 · 流媒体 ${summaryStats.streamOk}/4`,
      `────────────────────`,
      ...PLATFORMS.map((p) => {
        const d = detailMap.get(p.id);
        const st = d?.status ?? 'unknown';
        const icon = st === 'full' ? '🟢' : st === 'partial' ? '🟡' : st === 'blocked' ? '🔴' : '⚪';
        const text =
          st === 'full'
            ? `全解锁${d?.region ? ` (${d.region})` : ''}`
            : st === 'partial'
              ? `部分解锁${d?.region ? ` (${d.region})` : ''}${d?.note ? ` · ${d.note}` : ''}`
              : st === 'blocked'
                ? '受限'
                : '未检测';
        return `${icon} ${p.label}: ${text}`;
      }),
      `────────────────────`,
      `✨ 开源六端免费测速工具：https://${REPO_SHORT}`,
    ];
    const ok = await copyTextCrossPlatform(lines.join('\n'));
    flashFeedback(ok ? '文字测评报告已复制，可直接发到群聊/论坛！' : '复制失败，请手动保存上方海报');
  };

  const handleReprobe = async () => {
    if (!onProbeUnlock || probing) return;
    setProbing(true);
    try {
      await onProbeUnlock(node.id);
      flashFeedback('8 平台真实解锁实测完成，海报已自动刷新！');
    } finally {
      setProbing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-card w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 bg-slate-900 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏 */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm flex items-center gap-2 text-cyan-300">
              <Sparkles className="w-4 h-4" />
              8 平台解锁测评分享海报
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              已自动剔除服务器 IP、域名、端口与密钥，可安全发到交流群或社区
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 未测提示条 */}
        {!hasUnlockData && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-amber-200">
            <span>该节点尚未实测 8 平台解锁，先测一下生成的海报更有说服力。</span>
            {onProbeUnlock && (
              <button
                disabled={probing}
                onClick={handleReprobe}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-semibold text-xs shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
                {probing ? '实测中...' : '立即实测 8 平台解锁'}
              </button>
            )}
          </div>
        )}

        {/* 隐私与重测控制条 */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2">
          <label className="flex items-center gap-2 cursor-pointer text-slate-300">
            <input
              type="checkbox"
              checked={hideNodeName}
              onChange={(e) => setHideNodeName(e.target.checked)}
              className="accent-cyan-400"
            />
            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            <span>隐藏节点原名（仅显示地区/协议）</span>
          </label>
          {onProbeUnlock && hasUnlockData && (
            <button
              disabled={probing}
              onClick={handleReprobe}
              className="flex items-center gap-1 text-cyan-300 hover:text-cyan-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${probing ? 'animate-spin' : ''}`} />
              {probing ? '正在重测...' : '重新实测刷新'}
            </button>
          )}
        </div>

        {/* 海报预览区 */}
        <div className="flex flex-col items-center gap-2">
          {rendering || !posterUrl ? (
            <div className="w-full max-w-[360px] aspect-[900/1180] rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xs text-slate-400">
              正在绘制高清解锁测评海报...
            </div>
          ) : (
            <img
              src={posterUrl}
              alt="OmniVPN 8 平台解锁测评海报"
              className="w-full max-w-[380px] rounded-2xl border border-slate-700/80 shadow-2xl"
            />
          )}
          <span className="text-[11px] text-slate-500">
            提示：手机端也可直接长按上方海报图片保存到相册
          </span>
        </div>

        {/* 操作反馈 */}
        {feedback && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* 底部操作按钮 */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            onClick={handleCopyText}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            复制文字报告
          </button>
          <button
            onClick={handleCopyImage}
            disabled={!posterUrl}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs"
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            复制图片
          </button>
          <button
            onClick={handleDownloadPng}
            disabled={!posterUrl}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            保存高清海报 (PNG)
          </button>
          <button
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
