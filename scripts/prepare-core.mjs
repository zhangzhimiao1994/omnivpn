/**
 * OmniVPN Open-Core 构建切换与核心密封脚本 (packages/core prebuild/pretest)
 *
 * 规则：
 * - 若存在私有核心目录（OMNIVPN_PRO_DIR 或同级 ../omnivpn-pro-core）且未指定 OMNIVPN_EDITION=community：
 *   自动复制 4 大私有模块至 .gitignore 忽略的 packages/core/src/pro/，计算 SHA-256 / HMAC-SHA256 完整性密封摘要，
 *   并生成 packages/core/src/active-modules.ts 指向 Pro 核心。
 * - 否则（公开仓库克隆 / 社区 PR / CI）：
 *   自动生成 packages/core/src/active-modules.ts 指向 packages/core/src/community/ 社区核心。
 *
 * 注意：packages/core/src/pro/ 与 packages/core/src/active-modules.ts 均已加入 .gitignore，永不进入公开仓库！
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const coreSrcDir = path.join(repoRoot, 'packages', 'core', 'src');
const proDestDir = path.join(coreSrcDir, 'pro');
const activeModulesFile = path.join(coreSrcDir, 'active-modules.ts');

const envProDir = process.env.OMNIVPN_PRO_DIR;
const defaultSiblingProDir = path.resolve(repoRoot, '..', 'omnivpn-pro-core');
const proRootDir = envProDir ? path.resolve(envProDir) : defaultSiblingProDir;
const proSrcDir = path.join(proRootDir, 'src');

const forceCommunity = (process.env.OMNIVPN_EDITION || '').toLowerCase() === 'community';
const hasProCore = !forceCommunity && fs.existsSync(path.join(proSrcDir, 'compilers', 'orchestrator.ts'));

function collectTsFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectTsFiles(full, base));
    else if (entry.name.endsWith('.ts')) out.push(path.relative(base, full));
  }
  return out.sort();
}

function rewriteProImports(code) {
  return code
    .replace(/from\s+(['"])\.\.\/types\/index\.js\1/g, "from '../../types/index.js'")
    .replace(/from\s+(['"])\.\.\/override\/index\.js\1/g, "from '../../override/index.js'")
    .replace(/from\s+(['"])\.\.\/smart\/scenarios\.js\1/g, "from '../../smart/scenarios.js'")
    .replace(/from\s+(['"])\.\.\/utils\.js\1/g, "from '../../utils.js'");
}

if (hasProCore) {
  fs.rmSync(proDestDir, { recursive: true, force: true });
  const relFiles = collectTsFiles(proSrcDir);
  const hash = crypto.createHash('sha256');

  for (const rel of relFiles) {
    const srcFile = path.join(proSrcDir, rel);
    const dstFile = path.join(proDestDir, rel);
    fs.mkdirSync(path.dirname(dstFile), { recursive: true });
    const raw = fs.readFileSync(srcFile, 'utf8');
    hash.update(rel.replace(/\\/g, '/'));
    hash.update('\0');
    hash.update(raw);
    fs.writeFileSync(dstFile, rewriteProImports(raw), 'utf8');
  }

  const rawDigest = hash.digest('hex');
  const sealKey = process.env.OMNIVPN_PRO_KEY || '';
  const integrityHash = sealKey
    ? crypto.createHmac('sha256', sealKey).update(`com.omnivpn.app:${rawDigest}`).digest('hex')
    : rawDigest;

  const metaTs = `/** 自动生成的 Pro 核心完整性密封元数据（gitignored） */
import type { CoreEditionInfo } from '../security/index.js';

export function getCoreEditionInfo(): CoreEditionInfo {
  return {
    edition: 'pro',
    sealed: ${Boolean(sealKey)},
    appId: 'com.omnivpn.app',
    protectedModules: ['multi-core-compiler', 'unlock-8-platform', 'smart-scheduler', 'self-hosted-vpn'],
    integrityHash: '${integrityHash}',
    builtAt: ${Date.now()},
  };
}
`;
  fs.writeFileSync(path.join(proDestDir, 'edition-meta.ts'), metaTs, 'utf8');

  const activeTs = `/** 自动生成的 Open-Core 活动模块路由：Pro 封装版（gitignored） */
export * from './pro/compilers/plugins.js';
export * from './pro/compilers/singbox.js';
export * from './pro/compilers/mihomo.js';
export * from './pro/compilers/xray.js';
export * from './pro/compilers/wireguard.js';
export * from './pro/compilers/openvpn.js';
export * from './pro/compilers/orchestrator.js';
export * from './pro/smart/scorer.js';
export * from './pro/smart/failover.js';
export * from './pro/smart/chain.js';
export * from './pro/smart/ai-assistant.js';
export * from './pro/smart/unlock.js';
export * from './pro/deploy/scripts.js';
export * from './pro/hosting/index.js';
export * from './pro/edition-meta.js';
`;
  fs.writeFileSync(activeModulesFile, activeTs, 'utf8');
  console.log(`[prepare-core] 已加载 Pro 私有核心 (${relFiles.length} 个模块, sealed=${Boolean(sealKey)}, digest=${integrityHash.slice(0, 12)}...)`);
} else {
  fs.rmSync(proDestDir, { recursive: true, force: true });
  const activeTs = `/** 自动生成的 Open-Core 活动模块路由：Community 社区版（gitignored） */
import type { CoreEditionInfo } from './security/index.js';

export * from './community/compilers.js';
export * from './community/smart.js';
export * from './community/unlock.js';
export * from './community/hosting.js';

export function getCoreEditionInfo(): CoreEditionInfo {
  return {
    edition: 'community',
    sealed: false,
    appId: 'com.omnivpn.app',
    protectedModules: [],
  };
}
`;
  fs.writeFileSync(activeModulesFile, activeTs, 'utf8');
  console.log('[prepare-core] 使用 Community 开源核心模式');
}
