/**
 * electron-builder afterPack 钩子：
 * - 配置 MAC_SIGN_IDENTITY（Developer ID Application）时：对内置 sing-box 与 .app 执行 Hardened Runtime + 时间戳正式签名（满足苹果公证要求）
 * - 未配置时：回退为深度 ad-hoc 签名，保证移除隔离标记后稳定运行
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const appName = `${context.packager.appInfo.productFilename}.app`;
  const appPath = path.join(context.appOutDir, appName);
  if (!fs.existsSync(appPath)) return;

  const identity = (process.env.MAC_SIGN_IDENTITY || '').trim();
  const entitlements = path.join(__dirname, 'entitlements.mac.plist');

  if (identity) {
    console.log(`[afterPack] 使用 Developer ID 正式签名 macOS 应用包: ${identity}`);
    const singBoxBin = path.join(appPath, 'Contents', 'Resources', 'cores', 'sing-box');
    if (fs.existsSync(singBoxBin)) {
      execFileSync(
        'codesign',
        ['--force', '--timestamp', '--options', 'runtime', '--sign', identity, singBoxBin],
        { stdio: 'inherit' },
      );
    }
    execFileSync(
      'codesign',
      [
        '--force',
        '--deep',
        '--timestamp',
        '--options',
        'runtime',
        '--entitlements',
        entitlements,
        '--sign',
        identity,
        appPath,
      ],
      { stdio: 'inherit' },
    );
    execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath], {
      stdio: 'inherit',
    });
    return;
  }

  console.log(`[afterPack] 未配置 MAC_SIGN_IDENTITY，对 macOS 应用包执行深度 ad-hoc 签名: ${appPath}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], {
    stdio: 'inherit',
  });
}
