#!/usr/bin/env bash
set -euo pipefail

# 一键拉取官方 sing-box Apple Libbox.xcframework 并生成 Xcode 工程
SING_BOX_VER="${1:-1.14.9}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
IOS_DIR="$(dirname "$SCRIPT_DIR")"
FW_DIR="${IOS_DIR}/Frameworks"

mkdir -p "$FW_DIR"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "正在下载 sing-box ${SING_BOX_VER} Libbox.xcframework..."
curl -fSL "https://github.com/SagerNet/sing-box/releases/download/v${SING_BOX_VER}/Libbox-${SING_BOX_VER}-apple.tar.gz" -o "${TMP_DIR}/libbox.tar.gz"
tar -xzf "${TMP_DIR}/libbox.tar.gz" -C "$TMP_DIR"
FOUND="$(find "$TMP_DIR" -maxdepth 3 -name 'Libbox.xcframework' -type d | head -n 1)"
if [ -z "$FOUND" ]; then
  echo "未找到 Libbox.xcframework，请检查版本号或从 SagerNet/sing-box Releases 手动下载。"
  exit 1
fi
rm -rf "${FW_DIR}/Libbox.xcframework"
cp -R "$FOUND" "${FW_DIR}/Libbox.xcframework"
echo "已就绪：${FW_DIR}/Libbox.xcframework"

if command -v xcodegen >/dev/null 2>&1; then
  (cd "$IOS_DIR" && xcodegen generate)
  echo "已生成 OmniVPN.xcodeproj，可在 Xcode 中选择开发者签名并编译。"
else
  echo "提示：安装 xcodegen (brew install xcodegen) 后运行 xcodegen generate 即可生成 Xcode 工程。"
fi
