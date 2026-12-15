# OmniVPN 商业双许可与核心模块保护说明 (Commercial License)

OmniVPN 采用 **Open-Core + AGPL-3.0 / 商业双许可** 模式：

## 1. 个人与开源免费使用（AGPL-3.0）

- 公开仓库（`zhangzhimiao1994/omnivpn`）的全部开源代码遵循 **GNU Affero General Public License v3.0 (AGPL-3.0)**。
- 个人学习、非商业使用、或同样以 AGPL-3.0 完整开源衍生代码的二次开发均可免费使用。
- 根据 AGPL-3.0 第 13 条，**任何修改后对外提供网络服务、套壳重打包分发或二次商用而不开源的行为均构成侵权**。

## 2. 官方 Pro 核心模块（受保护闭源模块）

以下 4 个核心模块属于作者独立维护的私有核心（`omnivpn-pro-core`），在官方 GitHub Releases 发布的二进制安装包中以混淆与完整性校验封装形式免费提供给个人用户使用，但源码不在公开仓库分发：

1. **多内核编排编译器**：`sing-box` / `Mihomo` / `Xray` / `WireGuard` / `AmneziaWG` / `OpenVPN` 完整编排与侧车插件桥接；
2. **8 平台 AI 与流媒体真实解锁引擎**：Claude / ChatGPT / Gemini / Grok / YouTube / X / Netflix 双片源 / TikTok 实测探测；
3. **智能调度引擎**：多维综合评分、无感断流故障切换状态机、防环链式代理编排与离线自然语言规则编译器；
4. **自托管多协议服务端与 VPS 一键部署引擎**：多协议共存服务端编译、多用户凭证签发与 SSH 远程部署脚本生成。

## 3. 商业授权范围

如你有以下需求，请通过 GitHub Issues / Discussions 联系作者获取书面商业授权：

- 闭源二次开发、品牌白标（White-Label）定制或内部企业专版分发；
- 将 OmniVPN 或其 Pro 核心模块集成到商业 SaaS、硬件路由器或付费客户端中；
- 豁免 AGPL-3.0 传染性开源义务。
