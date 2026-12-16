/**
 * 全平台高清应用图标生成器（纯 Node + node:zlib，零原生图像库依赖）
 * 自动输出：
 * - Desktop: apps/desktop/build/icon.png (512x512) + apps/desktop/build/icon.ico (16/32/48/256px 多尺寸)
 * - Android: res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png & ic_launcher_round.png
 * - Web UI:  packages/ui/public/favicon.png (128x128)
 * - iOS:     apps/ios/OmniVPN/Resources/AppIcon.png (512x512)
 * - Harmony: apps/harmonyos/AppScope/resources/base/media/app_icon.png (256x256)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/** 渲染指定尺寸的 OmniVPN 图标 PNG（圆角方形、纯圆形或苹果要求的纯不透明方形） */
function renderIconPng(size, roundShape = false, opaqueSquare = false) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const dist = Math.hypot(nx, ny);

      // 裁切外轮廓（iOS AppIcon 要求不透明 1024x1024，由系统自动裁圆角）
      let outside = false;
      if (!opaqueSquare) {
        if (roundShape) {
          outside = dist > 0.96;
        } else {
          const ax = Math.abs(nx);
          const ay = Math.abs(ny);
          const corner = Math.hypot(Math.max(0, ax - 0.68), Math.max(0, ay - 0.68));
          outside = corner > 0.28;
        }
      }
      if (outside) {
        raw[idx] = 0; raw[idx + 1] = 0; raw[idx + 2] = 0; raw[idx + 3] = 0;
        continue;
      }

      // 深海蓝渐变背景
      const bgT = (nx + ny + 2) / 4;
      let r = Math.round(10 + 14 * bgT);
      let g = Math.round(18 + 26 * bgT);
      let b = Math.round(42 + 34 * bgT);

      // 极光青蓝外环 + 中心能量核（类盾/全维环）
      if (dist >= 0.44 && dist <= 0.66) {
        const t = (nx + 1) / 2;
        r = Math.round(14 + 34 * t);
        g = Math.round(184 + 36 * (1 - t));
        b = Math.round(238 - 46 * t);
      } else if (dist <= 0.28) {
        const t = (ny + 1) / 2;
        r = Math.round(52 - 18 * t);
        g = Math.round(224 - 24 * t);
        b = Math.round(196 + 38 * t);
      } else if (Math.abs(nx) < 0.09 && ny > 0.24 && ny < 0.72) {
        // 底部连接竖柱（形成现代 O/电源盾徽识）
        r = 56; g = 218; b = 228;
      }

      raw[idx] = r; raw[idx + 1] = g; raw[idx + 2] = b; raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/** 将多尺寸 PNG 封装为标准 Windows .ico 文件（Vista+ 支持内嵌 PNG） */
function buildIcoFromPngs(pngList) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = ICO
  header.writeUInt16LE(pngList.length, 4);

  const entries = [];
  let offset = 6 + pngList.length * 16;
  for (const item of pngList) {
    const entry = Buffer.alloc(16);
    entry[0] = item.size >= 256 ? 0 : item.size;
    entry[1] = item.size >= 256 ? 0 : item.size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(item.buf.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += item.buf.length;
  }
  return Buffer.concat([header, ...entries, ...pngList.map((i) => i.buf)]);
}

function writeOut(relPath, buf) {
  const full = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buf);
}

// 1. Desktop (PNG + 多尺寸 ICO)
const png512 = renderIconPng(512, false);
writeOut('apps/desktop/build/icon.png', png512);
const ico = buildIcoFromPngs([
  { size: 16, buf: renderIconPng(16, false) },
  { size: 32, buf: renderIconPng(32, false) },
  { size: 48, buf: renderIconPng(48, false) },
  { size: 256, buf: renderIconPng(256, false) },
]);
writeOut('apps/desktop/build/icon.ico', ico);

// 2. Android 全套 mipmap 图标（方形与圆形）
const androidSizes = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
];
for (const [folder, sz] of androidSizes) {
  writeOut(`apps/android/app/src/main/res/${folder}/ic_launcher.png`, renderIconPng(sz, false));
  writeOut(`apps/android/app/src/main/res/${folder}/ic_launcher_round.png`, renderIconPng(sz, true));
}

// 3. Web UI Favicon / iOS Asset Catalog (1024x1024 不透明) / HarmonyOS
writeOut('packages/ui/public/favicon.png', renderIconPng(128, false));
writeOut('apps/ios/OmniVPN/Resources/AppIcon.png', png512);
writeOut('apps/ios/OmniVPN/Assets.xcassets/Contents.json', Buffer.from(JSON.stringify({
  info: { author: 'xcode', version: 1 },
}, null, 2) + '\n', 'utf8'));
writeOut('apps/ios/OmniVPN/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png', renderIconPng(1024, false, true));
writeOut('apps/ios/OmniVPN/Assets.xcassets/AppIcon.appiconset/Contents.json', Buffer.from(JSON.stringify({
  images: [
    {
      filename: 'AppIcon-1024.png',
      idiom: 'universal',
      platform: 'ios',
      size: '1024x1024',
    },
  ],
  info: { author: 'xcode', version: 1 },
}, null, 2) + '\n', 'utf8'));
writeOut('apps/harmonyos/AppScope/resources/base/media/app_icon.png', renderIconPng(256, false));

console.log('全平台高清图标已生成完成 (Desktop PNG/ICO, Android mipmap x5, Web Favicon, iOS AppIcon 1024px, HarmonyOS)');
