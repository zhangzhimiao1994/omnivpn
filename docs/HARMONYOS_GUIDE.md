# OmniVPN HarmonyOS NEXT（纯血鸿蒙）构建、签名与装机指南

本文档说明如何将 **OmniVPN（全维智联）** 打包并安装到 **HarmonyOS NEXT（API 12+）** 真机，以及关于华为应用市场（AppGallery）上架合规的说明。

---

## 一、关于上架华为应用市场（AppGallery）的合规说明

1. **中国大陆区华为应用市场**：根据工信部与国内应用商店合规要求，面向中国大陆上架的 VPN / 加密代理类应用需要持有国家通信主管部门颁发的增值电信业务经营许可证（VPN 资质），**个人开发者无法直接上架中国大陆区 AppGallery**。
2. **个人自用与团队内测推荐方案（免费、免审核）**：
   - 使用 **DevEco Studio 5.0+** 搭配个人实名华为开发者账号，在电脑上生成**免费调试证书 + 调试 Profile**（绑定你的鸿蒙手机 UDID），通过 USB `hdc install` 一键安装到自己和家人的鸿蒙设备使用。
3. **海外区华为应用市场（AppGallery Overseas）**：
   - 如计划面向海外用户分发，需在 AppGallery Connect（AGC）创建应用时将**分发国家/地区排除中国大陆**，并在隐私政策中完整说明 `VpnExtensionAbility` 的流量加密与本地分流用途。

---

## 二、前置环境准备（Windows）

- **Node.js 22+**（用于构建并同步最新前端 UI）
- **DevEco Studio 5.0+**（内置 HarmonyOS SDK API 12+、`ohpm`、`hvigorw` 与 `hdc` 工具链）
- **华为开发者账号**（在 [华为开发者联盟](https://developer.huawei.com/) 完成免费个人实名认证）
- **鸿蒙真机设置**：进入手机 `设置 → 关于手机`，连续点击「软件版本」7 次开启开发者模式 → 进入 `设置 → 系统 → 开发者选项`，开启 **USB 调试**，用数据线连接电脑并在手机端点击「允许调试」。

---

## 三、一键准备原生内核、离线规则与最新 UI

在仓库根目录（例如 `E:\antigravity\omnivpn`）运行 Windows 一键准备脚本：

```powershell
powershell -ExecutionPolicy Bypass -File apps\harmonyos\scripts\build-and-install.ps1 -FetchCoreOnly
```

该脚本会自动完成三件事：
1. 下载 `sing-box`（`linux-arm64`）原生二进制至 `apps/harmonyos/entry/libs/arm64-v8a/libsingbox.so`。
2. 下载 4 份离线智能分流规则集（`geosite-cn.srs`、`geoip-cn.srs`、`geosite-geolocation-!cn.srs`、`geosite-category-ads-all.srs`）至 `apps/harmonyos/entry/src/main/resources/rawfile/rules/`。
3. 编译并同步最新 OmniVPN UI 与应用图标至鸿蒙工程目录。

> 提示：所有下载的二进制内核、离线规则与临时目录均已在 `.gitignore` 中排除，不会污染 Git 仓库。

---

## 四、在 DevEco Studio 配置调试签名与 `MANAGE_VPN` 权限

1. 打开 **DevEco Studio**，选择 `Open` 打开目录：`apps/harmonyos`。
2. 保持鸿蒙真机通过 USB 连接电脑，进入顶部菜单 `File → Project Structure → Project → Signing Configs`。
3. 勾选 **`Automatically generate signature`** 并登录华为开发者账号，DevEco Studio 会自动为当前手机注册 UDID 并写入 `apps/harmonyos/build-profile.json5`。
4. **关于 `ohos.permission.MANAGE_VPN`（ACL 受限权限）**：
   - `OmniVpnExtAbility` 需要系统级 VPN 权限 `ohos.permission.MANAGE_VPN`。
   - 如果自动签名安装时提示 `9568289 / install failed due to grant request permissions failed`，请登录 [AppGallery Connect (AGC)](https://developer.huawei.com/consumer/cn/service/josp/agc/index.html) → `证书、APP ID 和 Profile` → 新建/编辑调试 Profile，在 **ACL 权限列表**中勾选 `ohos.permission.MANAGE_VPN`，下载 `.p7b` Profile 并在 `Signing Configs` 中替换即可。

---

## 五、一键编译并安装到鸿蒙真机（`hdc`）

签名配置就绪后，你可以直接在 DevEco Studio 点击右上角 **Run（▶）**，或者在命令行使用脚本一键安装并拉起应用：

```powershell
# 全流程：拉核 + 同步 UI + 编译 HAP + hdc 安装并启动
powershell -ExecutionPolicy Bypass -File apps\harmonyos\scripts\build-and-install.ps1

# 若已在 DevEco Studio 编译出已签名 HAP，仅执行 hdc 装机与启动：
powershell -ExecutionPolicy Bypass -File apps\harmonyos\scripts\build-and-install.ps1 -InstallOnly

# 手动指定 HAP 路径或多设备时指定设备 ID：
powershell -ExecutionPolicy Bypass -File apps\harmonyos\scripts\build-and-install.ps1 -InstallOnly -HapPath "apps\harmonyos\entry\build\default\outputs\default\entry-default-signed.hap" -DeviceId "<你的设备ID>"
```

脚本会自动探测 `PATH` 与本地 `E:\ohos-sdk\*\toolchains\hdc.exe` / DevEco Studio 内置 `hdc.exe`，执行 `hdc install -r` 覆盖安装并自动启动 `EntryAbility`。
