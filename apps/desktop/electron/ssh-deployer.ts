/**
 * 真实 SSH 远程部署执行器（基于纯 JS ssh2）
 * 支持一键部署单协议抗封锁节点及热更新多协议自托管 VPS 服务端
 */
import { Client } from 'ssh2';

export interface SshExecParams {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  script: string;
  onOutput?: (chunk: string) => void;
}

export function executeRemoteSshScript(params: SshExecParams): Promise<{
  ok: boolean;
  exitCode: number;
  logs: string;
  error?: string;
}> {
  return new Promise((resolve) => {
    const conn = new Client();
    let logs = '';

    const emit = (chunk: string) => {
      logs += chunk;
      params.onOutput?.(chunk);
    };

    conn.on('ready', () => {
      emit(`[SSH] 已连接到 ${params.username}@${params.host}:${params.port}\n`);
      // 通过 bash -s 将脚本经 stdin 传入执行，避免引号转义风险
      conn.exec('bash -s', (err, stream) => {
        if (err) {
          conn.end();
          resolve({ ok: false, exitCode: -1, logs, error: err.message });
          return;
        }
        stream.on('data', (data: Buffer) => emit(data.toString('utf8')));
        stream.stderr.on('data', (data: Buffer) => emit(data.toString('utf8')));
        stream.on('close', (code: number) => {
          conn.end();
          resolve({
            ok: code === 0,
            exitCode: code ?? 0,
            logs,
            error: code === 0 ? undefined : `远程脚本退出码 ${code}`,
          });
        });
        stream.end(params.script);
      });
    });

    conn.on('error', (err) => {
      emit(`[SSH 错误] ${err.message}\n`);
      resolve({ ok: false, exitCode: -1, logs, error: err.message });
    });

    conn.connect({
      host: params.host,
      port: params.port || 22,
      username: params.username || 'root',
      password: params.password,
      privateKey: params.privateKey,
      readyTimeout: 15000,
    });
  });
}
