import React from 'react';
import { TimingReport } from '../types';
import { Clock, ShieldAlert, ShieldCheck, TrendingDown, Layers } from 'lucide-react';

interface TimingPathViewerProps {
  timing?: TimingReport;
  targetFreqMHz?: number;
}

export default function TimingPathViewer({ timing, targetFreqMHz = 50 }: TimingPathViewerProps) {
  const defaultTiming: TimingReport = timing || {
    slack: 4.125,
    maxFrequencyMHz: 142.8,
    criticalPath: [
      { name: 'input_paddr', type: 'IN_PAD', pin: 'paddr[0]', incr: 0.08, path: 0.08, slack: 4.125, dir: 'r' },
      { name: 'g_mux_2', type: 'MUX2', pin: 'Y', incr: 0.15, path: 0.23, slack: 3.975, dir: 'r' },
      { name: 'g_add_0', type: 'FA', pin: 'SUM', incr: 0.35, path: 0.58, slack: 3.625, dir: 'f' },
      { name: 'g_comb_5', type: 'AND2', pin: 'Y', incr: 0.12, path: 0.70, slack: 3.505, dir: 'r' }
    ],
    violations: []
  };

  const targetPeriod = 1000 / targetFreqMHz;
  const timingClean = defaultTiming.slack >= 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-1">
      {/* Timing Headers Indicators */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-[#0b1210] border border-[#142622] rounded-xl p-4">
          <h4 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider border-b border-[#142622] pb-2 mb-3">
            STA Summary & Constraints
          </h4>

          <div className="space-y-3">
            <div className="bg-[#0e1715] border border-[#182d28] p-3 rounded-lg flex items-center gap-3">
              <Clock className="text-emerald-400" size={20} />
              <div>
                <span className="text-[10px] text-gray-500 block">Clock Target Constraint</span>
                <span className="text-sm font-bold font-mono text-gray-200">
                  {targetFreqMHz} MHz ({targetPeriod.toFixed(2)} ns)
                </span>
              </div>
            </div>

            <div className="bg-[#0e1715] border border-[#182d28] p-3 rounded-lg flex items-center gap-3">
              <Layers className="text-blue-400" size={20} />
              <div>
                <span className="text-[10px] text-gray-500 block">Fmax (Maximum Clock Frequency)</span>
                <span className="text-sm font-bold font-mono text-blue-400">
                  {defaultTiming.maxFrequencyMHz} MHz
                </span>
              </div>
            </div>

            <div className={`p-3 rounded-lg border flex items-center gap-3 ${
              timingClean 
                ? 'bg-emerald-950/20 border-emerald-900/60 text-emerald-400' 
                : 'bg-red-950/20 border-red-900/50 text-red-400'
            }`}>
              {timingClean ? <ShieldCheck size={22} /> : <ShieldAlert size={22} />}
              <div>
                <span className="text-[10px] opacity-75 block">Worst Negative Setup Slack (WNS)</span>
                <span className="text-sm font-bold font-mono">
                  {timingClean ? '+' : ''}{defaultTiming.slack.toFixed(3)} ns
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Slack Histogram Indicator */}
        <div className="bg-[#0b1210] border border-[#142622] rounded-xl p-4">
          <h4 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider border-b border-[#142622] pb-2 mb-3">
            Slack Histogram Distribution
          </h4>
          
          <div className="h-28 flex items-end gap-1.5 pb-2 bg-black/35 p-3 rounded-lg border border-[#142622]">
            {/* Draw bento bar lines representing paths */}
            {[2, 3, 5, 8, 12, 18, 25, 40, 20, 15, 10, 6].map((val, idx) => {
              const isViolating = idx < 3 && !timingClean;
              return (
                <div
                  key={idx}
                  className="flex-1 rounded-t transition-all duration-300"
                  style={{
                    height: `${(val / 40) * 100}%`,
                    backgroundColor: isViolating ? 'rgba(239, 68, 68, 0.6)' : 'rgba(16, 185, 129, 0.5)'
                  }}
                  title={`${val} timing paths in bin`}
                />
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] font-mono text-gray-500 mt-1.5">
            <span className={timingClean ? 'text-gray-500' : 'text-red-400'}>Negative Slack</span>
            <span className="text-emerald-400">Positive Slack (WNS)</span>
          </div>
        </div>
      </div>

      {/* Critical Gate delay table */}
      <div className="lg:col-span-2 bg-[#090d0c] border border-[#142622] rounded-xl p-4 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center border-b border-[#142622] pb-2.5 mb-3">
            <span className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider">
              Static Timing Analysis: Critical Path Gate Chain
            </span>
            <span className="text-[10px] font-mono text-gray-500">
              Arrival: {defaultTiming.criticalPath[defaultTiming.criticalPath.length - 1]?.path.toFixed(3)} ns
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-gray-300 divide-y divide-[#101e1b]/60">
              <thead>
                <tr className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">
                  <th className="py-2">Node/Gate ID</th>
                  <th className="py-2">Cell Type</th>
                  <th className="py-2">Pin</th>
                  <th className="py-2">Incr (ns)</th>
                  <th className="py-2">Arrival (ns)</th>
                  <th className="py-2 text-right">Delay Distribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101e1b]/30">
                {defaultTiming.criticalPath.map((node, i) => {
                  const maxIncr = Math.max(...defaultTiming.criticalPath.map(n => n.incr));
                  const barWidthPercent = (node.incr / maxIncr) * 100;

                  return (
                    <tr key={i} className="hover:bg-[#0e1715]/40 transition duration-150">
                      <td className="py-2.5 font-mono font-medium text-[#00f5d4]">{node.name}</td>
                      <td className="py-2.5 font-mono text-gray-400">{node.type}</td>
                      <td className="py-2.5 font-mono text-gray-500">{node.pin}</td>
                      <td className="py-2.5 font-mono text-emerald-400">{node.incr.toFixed(3)}</td>
                      <td className="py-2.5 font-mono text-gray-300 font-semibold">{node.path.toFixed(3)}</td>
                      <td className="py-2.5 text-right pl-4">
                        <div className="w-20 ml-auto h-1.5 bg-[#142622] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${node.type === 'IN_PAD' ? 'bg-blue-500' : (node.type === 'DFF' ? 'bg-purple-500' : 'bg-emerald-400')}`}
                            style={{ width: `${barWidthPercent}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {defaultTiming.violations.length > 0 && (
          <div className="mt-4 bg-red-950/20 border border-red-900/40 p-2.5 rounded-lg text-xs text-red-400">
            <h5 className="font-semibold flex items-center gap-1 mb-1">
              <ShieldAlert size={14} /> Timing Setup Constraints Violated!
            </h5>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-red-300 opacity-90 leading-relaxed">
              {defaultTiming.violations.map((v, idx) => (
                <li key={idx}>{v}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
