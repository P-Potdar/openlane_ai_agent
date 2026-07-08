import React, { useState, useRef, useEffect } from 'react';
import { WaveformSignal } from '../types';
import { ZoomIn, ZoomOut, MoveLeft, MoveRight } from 'lucide-react';

interface WaveformViewerProps {
  signals?: WaveformSignal[];
  duration?: number;
}

export default function WaveformViewer({ signals = [], duration = 600 }: WaveformViewerProps) {
  const [zoom, setZoom] = useState(12); // pixels per ns
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  // Auto scroll to latest ticks if signals update
  useEffect(() => {
    setScrollLeft(0);
  }, [signals]);

  if (!signals || signals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 bg-[#090d0c] border border-[#142622] rounded-xl text-xs text-gray-500">
        <span>No simulation waveforms loaded. Trigger an EDA pipeline run first.</span>
      </div>
    );
  }

  const handleTimelineMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const time = Math.round((clickX + scrollLeft) / zoom);
    setHoverTime(Math.min(Math.max(time, 0), duration));
  };

  const handleTimelineMouseLeave = () => {
    setHoverTime(null);
  };

  const drawWireSignal = (sig: WaveformSignal) => {
    const points: string[] = [];
    const height = 24;
    const paddingY = 4;
    const centerY = height / 2;

    // Default value is 0
    let lastVal = '0';
    let lastX = 0;

    sig.values.forEach((v, idx) => {
      const currentX = v.time * zoom;
      const currentY = v.value.toString() === '1' ? paddingY : height - paddingY;

      if (idx > 0) {
        // Draw segment from lastX to currentX
        points.push(`L ${currentX} ${lastVal === '1' ? paddingY : height - paddingY}`);
      } else {
        // First point
        points.push(`M 0 ${currentY}`);
      }

      // Draw transition edge (rising/falling slant)
      points.push(`L ${currentX + 2} ${currentY}`);

      lastVal = v.value.toString();
      lastX = currentX + 2;
    });

    // Draw tail
    const endX = duration * zoom;
    if (endX > lastX) {
      points.push(`L ${endX} ${lastVal === '1' ? paddingY : height - paddingY}`);
    }

    return (
      <svg className="w-full h-6 overflow-visible" style={{ width: `${duration * zoom}px` }}>
        <path
          d={points.join(' ')}
          fill="none"
          stroke="#00f5d4"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  const drawBusSignal = (sig: WaveformSignal) => {
    const height = 24;
    const paddingY = 4;
    const endX = duration * zoom;

    // Deduplicate and group values into segments
    const segments: { start: number; end: number; value: string }[] = [];
    
    sig.values.forEach((v, idx) => {
      const start = v.time;
      const end = idx < sig.values.length - 1 ? sig.values[idx + 1].time : duration;
      segments.push({ start, end, value: v.value.toString() });
    });

    if (segments.length === 0) {
      segments.push({ start: 0, end: duration, value: '00000000' });
    }

    return (
      <div className="relative h-6" style={{ width: `${endX}px` }}>
        {segments.map((seg, idx) => {
          const left = seg.start * zoom;
          const width = (seg.end - seg.start) * zoom;
          if (width <= 0) return null;

          return (
            <div
              key={idx}
              className="absolute top-1 bottom-1 flex items-center justify-center font-mono text-[9px] font-semibold text-[#ff007f] bg-[#ff007f]/5 border-y border-x border-[#ff007f]/40 overflow-hidden select-none transition hover:bg-[#ff007f]/10"
              style={{
                left: `${left}px`,
                width: `${width}px`,
                borderRadius: '3px',
                clipPath: 'polygon(4px 0, calc(100% - 4px) 0, 100% 50%, calc(100% - 4px) 100%, 4px 100%, 0 50%)'
              }}
              title={`Time ${seg.start}ns: ${seg.value}`}
            >
              <span className="px-1 truncate">{seg.value}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const getHoverValue = (sig: WaveformSignal, time: number) => {
    // Find closest preceding value
    let found = sig.values[0];
    for (const v of sig.values) {
      if (v.time <= time) {
        found = v;
      } else {
        break;
      }
    }
    return found ? found.value.toString() : 'X';
  };

  return (
    <div className="bg-[#0b1210] border border-[#142622] rounded-xl overflow-hidden flex flex-col">
      {/* Waveform Controls Toolbar */}
      <div className="bg-[#090d0c] border-b border-[#142622] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider">
            RTL Digital Simulation Waveforms
          </span>
          <span className="px-2 py-0.5 bg-emerald-950/50 border border-emerald-900/60 rounded text-[9px] text-emerald-400 font-bold font-mono">
            ACTIVE SIM TRACE
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setZoom(z => Math.max(z - 1.5, 2))}
            className="p-1.5 bg-[#142622] hover:bg-[#203c35] text-gray-400 hover:text-gray-200 rounded transition"
            title="Zoom Out"
          >
            <ZoomOut size={13} />
          </button>
          <span className="text-[10px] font-mono text-gray-400 px-1">{Math.round((zoom / 12) * 100)}%</span>
          <button
            onClick={() => setZoom(z => Math.min(z + 1.5, 30))}
            className="p-1.5 bg-[#142622] hover:bg-[#203c35] text-gray-400 hover:text-gray-200 rounded transition"
            title="Zoom In"
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>

      {/* Main Waveform Table */}
      <div className="grid grid-cols-1 md:grid-cols-4 h-96 overflow-hidden" ref={containerRef}>
        {/* Left Side: Signal Names & Current Values */}
        <div className="md:col-span-1 bg-[#090d0c] border-r border-[#142622] flex flex-col overflow-hidden">
          {/* Timeline Corner Header */}
          <div className="h-8 bg-[#0b1210] border-b border-[#142622] px-3 flex items-center justify-between text-[10px] text-gray-500 font-mono font-bold">
            <span>SIGNAL</span>
            <span>VALUE</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#101e1b]/40">
            {signals.map(sig => {
              const currentVal = hoverTime !== null ? getHoverValue(sig, hoverTime) : (sig.values[sig.values.length - 1]?.value?.toString() || '0');
              const isBus = sig.type === 'bus' || sig.width > 1;

              return (
                <div key={sig.name} className="h-8 px-3 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className={isBus ? 'text-pink-400' : 'text-emerald-400'}>
                      {isBus ? '⊞' : '⊸'}
                    </span>
                    <span className="text-gray-300 font-medium truncate" title={sig.name}>{sig.name}</span>
                    {sig.width > 1 && <span className="text-gray-600 text-[9px]">[{sig.width - 1}:0]</span>}
                  </div>
                  <span className={`font-semibold text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isBus ? 'bg-pink-950/20 text-pink-400' : (currentVal === '1' ? 'bg-emerald-950/20 text-emerald-400' : 'bg-gray-900 text-gray-500')
                  }`}>
                    {currentVal}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Waveform Grid */}
        <div className="md:col-span-3 flex flex-col overflow-hidden relative">
          {/* Time axis header */}
          <div
            className="h-8 bg-[#0a100f] border-b border-[#142622] relative overflow-hidden select-none"
            ref={timelineRef}
            onMouseMove={handleTimelineMouseMove}
            onMouseLeave={handleTimelineMouseLeave}
          >
            <div
              className="absolute top-0 bottom-0 h-full flex items-end font-mono text-[9px] text-gray-600"
              style={{ width: `${duration * zoom}px`, transform: `translateX(-${scrollLeft}px)` }}
            >
              {/* Render major time grids */}
              {Array.from({ length: Math.ceil(duration / 10) + 1 }).map((_, i) => {
                const t = i * 10;
                return (
                  <div
                    key={t}
                    className="absolute border-l border-[#1a2e2a]/40 h-3 pb-1"
                    style={{ left: `${t * zoom}px` }}
                  >
                    <span className="pl-1 text-gray-500">{t} ns</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Wave rows scrollable area */}
          <div
            className="flex-1 overflow-auto divide-y divide-[#101e1b]/40 bg-[#070b0a]"
            onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}
          >
            <div className="relative" style={{ width: `${duration * zoom}px` }}>
              {/* Hover Cursor Vertical Bar */}
              {hoverTime !== null && (
                <div
                  className="absolute top-0 bottom-0 w-px bg-yellow-400 z-10 pointer-events-none"
                  style={{ left: `${hoverTime * zoom}px` }}
                >
                  <div className="absolute top-0 transform -translate-x-1/2 bg-yellow-400 text-black text-[8px] font-bold px-1 rounded shadow-md">
                    {hoverTime}ns
                  </div>
                </div>
              )}

              {/* Grid vertical lines behind waveforms */}
              <div className="absolute inset-0 h-full w-full pointer-events-none">
                {Array.from({ length: Math.ceil(duration / 10) }).map((_, i) => {
                  const t = i * 10;
                  return (
                    <div
                      key={t}
                      className="absolute top-0 bottom-0 border-l border-[#101e1b]/30"
                      style={{ left: `${t * zoom}px` }}
                    />
                  );
                })}
              </div>

              {/* Rows */}
              {signals.map(sig => (
                <div
                  key={sig.name}
                  className="h-8 flex items-center relative overflow-visible"
                  style={{ width: `${duration * zoom}px` }}
                >
                  {sig.type === 'bus' || sig.width > 1 ? drawBusSignal(sig) : drawWireSignal(sig)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
