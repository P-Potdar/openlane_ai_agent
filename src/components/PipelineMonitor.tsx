import React, { useRef, useEffect } from 'react';
import { PipelineStep } from '../types';
import { CheckCircle, Loader2, PlayCircle, AlertTriangle, Terminal } from 'lucide-react';

interface PipelineMonitorProps {
  steps?: PipelineStep[];
  logs?: string[];
  status?: string;
}

export default function PipelineMonitor({ steps = [], logs = [], status = 'idle' }: PipelineMonitorProps) {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal log to bottom on new lines
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getStepIcon = (step: PipelineStep) => {
    switch (step.status) {
      case 'completed':
        return <CheckCircle className="text-emerald-500 shrink-0" size={16} />;
      case 'running':
        return <Loader2 className="text-emerald-400 animate-spin shrink-0" size={16} />;
      case 'failed':
        return <AlertTriangle className="text-red-500 shrink-0" size={16} />;
      default:
        return <PlayCircle className="text-gray-600 shrink-0" size={16} />;
    }
  };

  const activeStep = steps.find(s => s.status === 'running');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-1">
      {/* Steps List Column */}
      <div className="lg:col-span-1 bg-[#0b1210] border border-[#142622] rounded-xl p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-[#142622] pb-2.5 mb-3">
            <span className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider">
              ASIC RTL-to-GDSII Pipeline
            </span>
            <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono uppercase ${
              status === 'running' ? 'bg-amber-950/50 border border-amber-900/60 text-amber-400 animate-pulse' :
              status === 'completed' ? 'bg-emerald-950/50 border border-emerald-900/60 text-emerald-400' :
              status === 'failed' ? 'bg-red-950/50 border border-red-900/60 text-red-400' :
              'bg-gray-900 border border-gray-800 text-gray-500'
            }`}>
              {status}
            </span>
          </div>

          <div className="space-y-2">
            {steps.map(step => {
              const isRunning = step.status === 'running';
              const isDone = step.status === 'completed';

              return (
                <div
                  key={step.id}
                  className={`p-2.5 rounded-lg border transition duration-150 ${
                    isRunning ? 'bg-amber-950/10 border-amber-500/30' :
                    isDone ? 'bg-emerald-950/5 border-[#122e26]/30' :
                    'bg-[#0a0f0e] border-[#142622]/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      {getStepIcon(step)}
                      <span className={`text-xs font-semibold ${
                        isRunning ? 'text-amber-400' :
                        isDone ? 'text-gray-300' :
                        'text-gray-500'
                      }`}>
                        {step.name}
                      </span>
                    </div>
                    {isDone && <span className="text-[10px] font-mono text-emerald-500 font-bold">100%</span>}
                  </div>

                  {/* Progress Indicator */}
                  {isRunning && (
                    <div className="w-full bg-[#152723] h-1 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-400 h-full rounded-full transition-all duration-300"
                        style={{ width: `${step.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Terminal logs console column */}
      <div className="lg:col-span-2 bg-black border border-[#142622] rounded-xl overflow-hidden flex flex-col h-[380px]">
        {/* Terminal toolbar header */}
        <div className="bg-[#0b1210] border-b border-[#142622] px-4 py-2.5 flex items-center justify-between text-xs text-gray-400 select-none">
          <div className="flex items-center gap-2 font-mono font-bold">
            <Terminal size={14} className="text-emerald-500" />
            <span>SILICON_EDA_TERMINAL_OUTPUT // LOGS</span>
          </div>
          <span className="font-mono text-[10px] text-gray-600 uppercase tracking-widest">
            LOG STREAMS
          </span>
        </div>

        {/* Live Logs Text Console */}
        <div className="flex-1 p-4 overflow-y-auto font-mono text-[10px] leading-relaxed text-[#a3bfb5] space-y-1 bg-[#050707] custom-scroll scroll-smooth">
          {logs.length === 0 ? (
            <div className="text-center py-24 text-gray-600">
              <p>{"[SYS] Terminal pipeline is idle. Waiting for compilation trigger..."}</p>
            </div>
          ) : (
            logs.map((log, i) => {
              let colorClass = 'text-gray-400';
              if (log.includes('[SYS]')) colorClass = 'text-blue-400 font-semibold';
              if (log.includes('[EDA]')) colorClass = 'text-emerald-400';
              if (log.includes('[FATAL]') || log.includes('error')) colorClass = 'text-red-400 font-bold';
              if (log.includes('success') || log.includes('complete')) colorClass = 'text-emerald-300 font-semibold';

              return (
                <div key={i} className="flex gap-2">
                  <span className="text-gray-700 select-none">[{i + 1}]</span>
                  <p className={colorClass}>{log}</p>
                </div>
              );
            })
          )}
          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
}
