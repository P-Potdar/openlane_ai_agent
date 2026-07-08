import React from 'react';
import { AgentMessage } from '../types';
import { User, MessageSquare, ShieldAlert, Cpu, Sparkles } from 'lucide-react';

interface AgentDiscussionProps {
  messages?: AgentMessage[];
}

const AGENT_CONFIGS: Record<string, { label: string; bg: string; border: string; text: string; iconBg: string }> = {
  requirements: { label: 'Requirements Engineer', bg: 'bg-emerald-950/15', border: 'border-emerald-900/40', text: 'text-emerald-400', iconBg: 'bg-emerald-600' },
  architect: { label: 'Hardware Architect', bg: 'bg-blue-950/15', border: 'border-blue-900/40', text: 'text-blue-400', iconBg: 'bg-blue-600' },
  rtl: { label: 'RTL Design Engineer', bg: 'bg-purple-950/15', border: 'border-purple-900/40', text: 'text-purple-400', iconBg: 'bg-purple-600' },
  verification: { label: 'Verification Engineer', bg: 'bg-pink-950/15', border: 'border-pink-900/40', text: 'text-pink-400', iconBg: 'bg-pink-600' },
  timing: { label: 'STA Timing Engineer', bg: 'bg-indigo-950/15', border: 'border-indigo-900/40', text: 'text-indigo-400', iconBg: 'bg-indigo-600' },
  power: { label: 'Power Optimization Engineer', bg: 'bg-teal-950/15', border: 'border-teal-900/40', text: 'text-teal-400', iconBg: 'bg-teal-600' },
  physical: { label: 'Physical Design Engineer', bg: 'bg-orange-950/15', border: 'border-orange-900/40', text: 'text-orange-400', iconBg: 'bg-orange-600' },
  optimization: { label: 'ECO Synthesis Engineer', bg: 'bg-yellow-950/15', border: 'border-yellow-900/40', text: 'text-yellow-400', iconBg: 'bg-yellow-600' },
  consensus: { label: 'Consensus Manager', bg: 'bg-red-950/20', border: 'border-red-900/50', text: 'text-red-400', iconBg: 'bg-red-600' }
};

export default function AgentDiscussion({ messages = [] }: AgentDiscussionProps) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 bg-[#090d0c] border border-[#142622] rounded-xl text-xs text-gray-500">
        <Sparkles size={18} className="text-gray-600 mb-1.5 animate-pulse" />
        <span>Multi-agent consensus workspace is idle. Trigger specification consensus first.</span>
      </div>
    );
  }

  return (
    <div className="bg-[#0b1210] border border-[#142622] rounded-xl overflow-hidden flex flex-col h-[480px]">
      {/* Corner Header */}
      <div className="bg-[#090d0c] border-b border-[#142622] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="text-emerald-400" size={16} />
          <span className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider">
            Autonomous Silicon Agents Debate Room
          </span>
        </div>
        <span className="px-2 py-0.5 bg-emerald-950/60 border border-emerald-900/60 rounded text-[9px] text-emerald-400 font-bold font-mono">
          9 ENGINE CONSENSUS ACTIVE
        </span>
      </div>

      {/* Discussion List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#070b0a]">
        {messages.map(msg => {
          const config = AGENT_CONFIGS[msg.agent] || {
            label: msg.agent,
            bg: 'bg-gray-900',
            border: 'border-gray-800',
            text: 'text-gray-400',
            iconBg: 'bg-gray-600'
          };

          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${
                msg.agent === 'consensus' ? 'mx-auto w-full max-w-full text-center flex-col items-center' : 'items-start'
              }`}
            >
              {/* Avatar Icon */}
              {msg.agent !== 'consensus' && (
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-lg text-white font-semibold text-xs ${config.iconBg}`}>
                  {msg.agent.charAt(0).toUpperCase()}
                </div>
              )}

              {/* Message Content Card */}
              <div
                className={`p-3.5 rounded-xl border text-xs leading-relaxed shadow-sm transition ${config.bg} ${config.border}`}
              >
                {msg.agent !== 'consensus' ? (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-bold font-display ${config.text}`}>{config.label}</span>
                      <span className="text-[9px] text-gray-600 font-mono">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-gray-300 leading-relaxed text-[11px] whitespace-pre-wrap">{msg.content}</p>
                  </>
                ) : (
                  // Consensus meeting room summary
                  <div className="flex flex-col items-center gap-1.5 py-1">
                    <Sparkles className="text-amber-400 animate-bounce" size={18} />
                    <span className="font-bold font-display text-gray-200 text-xs">
                      {config.label} Consensus Declared
                    </span>
                    <p className="text-gray-400 font-medium text-[11px] max-w-md mx-auto">{msg.content}</p>
                    <span className="text-[8px] font-mono text-gray-600 uppercase tracking-widest mt-1">
                      SYSTEM CONVERGENCE MATCH
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
