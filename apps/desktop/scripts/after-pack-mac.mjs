/**
 * electron-builder afterPack 钩子：
 * 为 macOS .app 应用包（含内置 sing-box 与 .srs 规则集）执行深度 ad-hoc 签名，
 * 保证 Apple Silicon (M 系列) 移除下载隔离标记后即可稳定运行，无资源签名损坏报错。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export default async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const appName = `${context.packager.appInfo.productFilename}.app`;
  const appPath = path.join(context.appOutDir, appName);
  if (!fs.existsSync(appPath)) return;
  console.log(`[afterPack] 对 macOS 应用包执行深度 ad-hoc 签名: ${appPath}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], {
    stdio: 'inherit',
  });
}
