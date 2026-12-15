/**
 * AI 智能助手：自然语言生成分流/去广告规则 + 全链路智能体检诊断
 */
import React, { useState } from 'react';
import { Bot, Check, Send, Sparkles, Stethoscope } from 'lucide-react';
import type { AiAssistantReply, AppSettings, AppStateSnapshot, RoutingRule } from '@omnivpn/core';

interface Props {
  state: AppStateSnapshot;
  onAskAi: (prompt: string) => Promise<AiAssistantReply>;
  onRunDiagnostics: () => Promise<AiAssistantReply>;
  onApplyRules: (newRules: RoutingRule[]) => Promise<void>;
  onSaveSettings: (settings: AppSettings) => void;
}

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
  reply?: AiAssistantReply;
  applied?: boolean;
}

const QUICK_PROMPTS = [
  '让 ChatGPT 和 Claude 走美国节点，Netflix 走新加坡，公司内网 10.20.0.0/16 直连',
  '屏蔽 doubleclick.net 和常见广告域名，Bilibili 与百度走直连',
  '帮我全面体检诊断当前网络、DNS 和内核状态',
];

export const AiAssistant: React.FC<Props> = ({
  state,
  onAskAi,
  onRunDiagnostics,
  onApplyRules,
  onSaveSettings,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      text: '你好！我是 OmniVPN 智能路由助手。即使不配置外部 API Key，内置离线规则引擎也能直接听懂中文自然语言，帮你生成精准分流/去广告规则或一键诊断网络故障。',
    },
  ]);

  const sendPrompt = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const reply = await onAskAi(text);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply.message, reply }]);
    } finally {
      setLoading(false);
    }
  };

  const handleDiagnostics = async () => {
    setLoading(true);
    try {
      const reply = await onRunDiagnostics();
      setMessages((prev) => [...prev, { role: 'assistant', text: reply.message, reply }]);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (idx: number, rules: RoutingRule[]) => {
    await onApplyRules(rules);
    setMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, applied: true } : m)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            AI 智能路由与故障诊断助手
          </h1>
          <p className="text-xs text-slate-400">
            支持内置零延迟离线中文引擎，也支持接入 OpenAI / DeepSeek / Gemini / 本地 Ollama
          </p>
        </div>
        <button
          disabled={loading}
          onClick={handleDiagnostics}
          className="flex items-center gap-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs px-4 py-2 rounded-xl transition"
        >
          <Stethoscope className="w-4 h-4" />
          一键智能网络体检
        </button>
      </div>

      {/* 模型模式快速切换 */}
      <div className="glass-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-slate-400">AI 引擎模式</span>
          <select
            value={state.settings.ai.mode}
            onChange={(e) =>
              onSaveSettings({
                ...state.settings,
                ai: { ...state.settings.ai, mode: e.target.value as AppSettings['ai']['mode'] },
              })
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
          >
            <option value="offline">内置离线中文引擎（免 Key）</option>
            <option value="openai">OpenAI / DeepSeek 兼容</option>
            <option value="gemini">Google Gemini API</option>
            <option value="ollama">本地 Ollama</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-slate-400">API 地址</span>
          <input
            value={state.settings.ai.apiBaseUrl}
            onChange={(e) =>
              onSaveSettings({
                ...state.settings,
                ai: { ...state.settings.ai, apiBaseUrl: e.target.value },
              })
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-400">模型名称</span>
          <input
            value={state.settings.ai.model}
            onChange={(e) =>
              onSaveSettings({
                ...state.settings,
                ai: { ...state.settings.ai, model: e.target.value },
              })
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-400">API Key（离线模式无需填写）</span>
          <input
            type="password"
            value={state.settings.ai.apiKey || ''}
            onChange={(e) =>
              onSaveSettings({
                ...state.settings,
                ai: { ...state.settings.ai, apiKey: e.target.value },
              })
            }
            placeholder="sk-..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5"
          />
        </label>
      </div>

      {/* 快捷提示词 */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendPrompt(q)}
            className="text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-full transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* 对话区 */}
      <div className="glass-card p-5 space-y-4">
        <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 text-xs space-y-2.5 ${
                  m.role === 'user'
                    ? 'bg-cyan-500 text-slate-950 font-medium'
                    : 'bg-slate-950/90 border border-slate-800 text-slate-200'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="flex items-center gap-1.5 text-[11px] text-cyan-400 font-semibold">
                    <Bot className="w-3.5 h-3.5" />
                    OmniVPN AI 助手
                  </div>
                )}
                <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>

                {/* AI 生成的规则预览与一键应用 */}
                {m.reply?.suggestedRules && m.reply.suggestedRules.length > 0 && (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-cyan-300">
                      待应用规则（{m.reply.suggestedRules.length} 条）：
                    </div>
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {m.reply.suggestedRules.map((r) => (
                        <div key={r.id} className="font-mono text-[11px] text-slate-300">
                          {r.type}, {r.value}, <span className="text-emerald-300">{r.target}</span>
                        </div>
                      ))}
                    </div>
                    <button
                      disabled={m.applied}
                      onClick={() => handleApply(idx, m.reply!.suggestedRules!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500 disabled:bg-emerald-600 text-slate-950"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {m.applied ? '已应用到分流规则' : '一键应用到分流规则'}
                    </button>
                  </div>
                )}

                {/* 诊断卡片 */}
                {m.reply?.diagnostics && m.reply.diagnostics.length > 0 && (
                  <div className="space-y-1.5">
                    {m.reply.diagnostics.map((d, i) => (
                      <div
                        key={i}
                        className={`p-2.5 rounded-xl border text-[11px] ${
                          d.level === 'error'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                            : d.level === 'warn'
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        }`}
                      >
                        <div className="font-semibold">{d.title}</div>
                        <div className="opacity-85 mt-0.5">{d.detail}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 pt-2 border-t border-slate-800">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendPrompt(input)}
            placeholder="输入自然语言分流需求或网络问题，按回车发送..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-cyan-500"
          />
          <button
            disabled={loading}
            onClick={() => sendPrompt(input)}
            className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs px-5 py-2.5 rounded-xl"
          >
            <Send className="w-4 h-4" />
            发送
          </button>
        </div>
      </div>
    </div>
  );
};
