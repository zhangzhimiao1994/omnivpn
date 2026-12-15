/**
 * OmniVPN Community Edition 自托管与 VPS 部署占位实现（完整引擎位于官方 Pro 核心）
 */
import type { HostedServerProfile, HostedUser, VpsDeployConfig } from '../types/index.js';
import { generateId } from '../utils.js';

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function createHostedUser(name = '新设备', trafficLimitGb?: number): HostedUser {
  return {
    id: generateId('usr'),
    name,
    enabled: true,
    uuid: generateUuidV4(),
    password: generateId('pw'),
    trafficLimitGb,
    createdAt: Date.now(),
  };
}

export function createDefaultHostedServer(
  mode: 'local' | 'remote-vps' = 'local',
  publicHost = '127.0.0.1',
  name = '我的自托管服务器',
): HostedServerProfile {
  return {
    id: generateId('srv'),
    name,
    mode,
    publicHost,
    protocols: [],
    users: [
      {
        id: generateId('usr'),
        name: '默认设备',
        enabled: true,
        uuid: '00000000-0000-4000-8000-000000000000',
        password: 'community-placeholder',
        createdAt: Date.now(),
      },
    ],
  };
}

export function compileHostedServerConfig(_server: HostedServerProfile): {
  singBoxServerJson: string;
  dockerComposeYaml: string;
  remoteDeployScript: string;
  firewallCommands: string;
} {
  return {
    singBoxServerJson: JSON.stringify({ notice: '多协议自托管服务端编译请使用官方 Release', inbounds: [] }, null, 2),
    dockerComposeYaml: '# Multi-protocol self-hosted server requires official OmniVPN Pro Release\n',
    remoteDeployScript: '#!/usr/bin/env bash\necho "Requires official OmniVPN Pro Release"\n',
    firewallCommands: '# Multi-protocol firewall rules require official OmniVPN Pro Release',
  };
}

export function generateClientUrisForUser(_server: HostedServerProfile, _user: HostedUser): {
  uris: string[];
  base64Sub: string;
} {
  return { uris: [], base64Sub: '' };
}

export function generateVpsDeployScript(_config: VpsDeployConfig): string {
  return '#!/usr/bin/env bash\necho "VPS one-click deploy generator requires official OmniVPN Pro Release"\n';
}

export function extractDeployedUri(output: string): string | null {
  const m = output.match(/((?:vless|hy2|hysteria2|tuic|ss|trojan|anytls):\/\/[^\s]+)/i);
  return m ? m[1] : null;
}
