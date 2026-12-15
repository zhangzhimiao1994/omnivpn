#!/bin/bash
set -e
echo "=== OmniVPN macOS 首次打开修复工具 ==="
if [ ! -d "/Applications/OmniVPN.app" ]; then
  echo "未在 /Applications 中找到 OmniVPN.app。"
  echo "请先将 OmniVPN 图标拖入「应用程序 (Applications)」文件夹，再重新运行本脚本。"
  read -r -p "按回车键退出..."
  exit 1
fi
echo "1/2 正在移除 macOS 下载隔离标记 (com.apple.quarantine)..."
xattr -cr /Applications/OmniVPN.app
echo "2/2 正在执行本地临时签名校验..."
codesign --force --deep --sign - /Applications/OmniVPN.app
echo "修复完成！正在启动 OmniVPN..."
open /Applications/OmniVPN.app
