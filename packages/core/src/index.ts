/**
 * @omnivpn/core 统一出口 (Open-Core 架构)
 * - 公开模块：types / utils / parsers / substore / override / scenarios / sync / updater / security / bridge
 * - 活动核心模块（由 scripts/prepare-core.mjs 按环境自动路由至 Community 或私有 Pro 核心）：active-modules
 */
export * from './types/index.js';
export * from './utils.js';
export * from './parsers/uri.js';
export * from './parsers/clash.js';
export * from './parsers/singbox.js';
export * from './parsers/xray.js';
export * from './parsers/surge.js';
export * from './parsers/vpn.js';
export * from './parsers/subscription.js';
export * from './parsers/auto.js';
export * from './substore/index.js';
export * from './override/index.js';
export * from './smart/scenarios.js';
export * from './sync/index.js';
export * from './updater/index.js';
export * from './security/index.js';
export * from './bridge/types.js';
export * from './active-modules.js';
