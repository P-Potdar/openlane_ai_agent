import React, { useState, useEffect } from 'react';
import { AreaReport, DrcLvsReport } from '../types';
import { LayoutGrid, Cpu, Percent, HelpCircle, Loader2, Info } from 'lucide-react';

interface FloorplanViewerProps {
  projectId?: string;
  area?: AreaReport;
  drcLvs?: DrcLvsReport;
  name?: string;
}

export default function FloorplanViewer({ projectId, area, drcLvs, name = 'apb_uart' }: FloorplanViewerProps) {
  const [floorplanData, setFloorplanData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [hoveredElement, setHoveredElement] = useState<any>(null);

  useEffect(() => {
    if (!projectId) {
      setFloorplanData(null);
      return;
    }
    setLoading(true);
    fetch(`/api/projects/${projectId}/floorplan`)
      .then(res => {
        if (!res.ok) throw new Error('No DEF layout yet');
        return res.json();
      })
      .then(data => {
        setFloorplanData(data);
        setLoading(false);
      })
      .catch(err => {
        console.log('Floorplan not generated yet, rendering mock data or default schema.');
        setFloorplanData(null);
        setLoading(false);
      });
  }, [projectId]);

  const defaultArea: AreaReport = area || {
    gateAreaUm2: 7420.5,
    routingAreaUm2: 2597.2,
    totalAreaUm2: 10017.7,
    utilizationPercent: 83.5,
    gateCount: 78
  };

  const defaultDrc: DrcLvsReport = drcLvs || {
    drcErrors: [],
    lvsClean: true,
    mismatches: []
  };

  const drcErrorCount = defaultDrc.drcErrors.length;

  // Use either fetched DEF data or fallback mock data
  const hasData = !!floorplanData;
  const currentDieArea = floorplanData?.dieArea || { x1: 0, y1: 0, x2: 100, y2: 100 };
  const currentPins = floorplanData?.pins || [
    { name: 'pclk', x: 2, y: 30, side: 'left' },
    { name: 'presetn', x: 2, y: 70, side: 'left' },
    { name: 'psel', x: 20, y: 98, side: 'top' },
    { name: 'penable', x: 50, y: 98, side: 'top' },
    { name: 'tx', x: 98, y: 40, side: 'right' },
    { name: 'rx', x: 98, y: 80, side: 'right' }
  ];
  const currentMacros = floorplanData?.macros || [
    { name: 'APB_REG_BLOCK', x: 15, y: 20, w: 25, h: 20 },
    { name: 'BAUD_GEN_BLOCK', x: 15, y: 55, w: 20, h: 25 },
    { name: 'TX_RX_ENG_BLOCK', x: 55, y: 35, w: 30, h: 35 }
  ];
  const currentComponents = floorplanData?.components || [];
  const currentPowerGrid = floorplanData?.powerGrid || {
    vdd: [15, 30, 45, 60, 75, 90],
    vss: [7, 22, 37, 52, 67, 82, 97]
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-1">
      {/* Metrics Column */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-[#0b1210] border border-[#142622] rounded-xl p-4">
          <h4 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider border-b border-[#142622] pb-2 mb-3">
            Physical Layout Metrics
          </h4>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#0e1715] border border-[#182d28] p-3 rounded-lg text-center">
              <Cpu className="mx-auto text-emerald-400 mb-1" size={18} />
              <span className="text-[10px] text-gray-500 block">Gate Count</span>
              <span className="text-sm font-semibold font-mono text-gray-200">{defaultArea.gateCount} cells</span>
            </div>

            <div className="bg-[#0e1715] border border-[#182d28] p-3 rounded-lg text-center">
              <Percent className="mx-auto text-emerald-400 mb-1" size={18} />
              <span className="text-[10px] text-gray-500 block">Core Density</span>
              <span className="text-sm font-semibold font-mono text-gray-200">{defaultArea.utilizationPercent}%</span>
            </div>

            <div className="bg-[#0e1715] border border-[#182d28] p-3 rounded-lg text-center col-span-2">
              <LayoutGrid className="mx-auto text-emerald-400 mb-1" size={18} />
              <span className="text-[10px] text-gray-500 block">Total Core Footprint Area</span>
              <span className="text-sm font-bold font-mono text-emerald-300">
                {defaultArea.totalAreaUm2.toLocaleString()} um²
              </span>
              <span className="text-[9px] text-gray-600 block mt-0.5">
                (Gates: {defaultArea.gateAreaUm2} um² | Route: {defaultArea.routingAreaUm2} um²)
              </span>
            </div>
          </div>
        </div>

        {/* DRC / LVS Audits */}
        <div className="bg-[#0b1210] border border-[#142622] rounded-xl p-4">
          <h4 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider border-b border-[#142622] pb-2 mb-3">
            EDA Verification Report
          </h4>

          <div className="space-y-2">
            <div className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-medium ${
              drcErrorCount === 0 
                ? 'bg-emerald-950/20 border-emerald-900/60 text-emerald-400' 
                : 'bg-red-950/30 border-red-900/50 text-red-400'
            }`}>
              <span>Design Rule Checking (DRC)</span>
              <span className="font-mono font-bold uppercase">
                {drcErrorCount === 0 ? '✓ CLEAN' : `✗ ${drcErrorCount} ERRORS`}
              </span>
            </div>

            <div className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-medium ${
              defaultDrc.lvsClean
                ? 'bg-emerald-950/20 border-emerald-900/60 text-emerald-400' 
                : 'bg-red-950/30 border-red-900/50 text-red-400'
            }`}>
              <span>Layout Versus Schematic (LVS)</span>
              <span className="font-mono font-bold uppercase">
                {defaultDrc.lvsClean ? '✓ MATCHED' : '✗ MISMATCH'}
              </span>
            </div>
          </div>

          {drcErrorCount > 0 && (
            <div className="mt-3 space-y-1.5 max-h-36 overflow-y-auto bg-black/40 p-2 rounded-lg border border-[#1a2a26]">
              {defaultDrc.drcErrors.map(err => (
                <div key={err.id} className="text-[10px] text-gray-400 leading-relaxed border-b border-[#142622]/50 pb-1.5 last:border-0 last:pb-0">
                  <span className="text-red-400 font-bold uppercase mr-1">[{err.type}]</span>
                  <span>{err.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Graphical Floorplan Layout Visualizer (DEF Output) */}
      <div className="lg:col-span-2 bg-[#090d0c] border border-[#142622] rounded-xl p-5 flex flex-col justify-between h-[480px]">
        <div className="flex justify-between items-center mb-3">
          <span className="text-xs font-bold font-mono text-gray-200 flex items-center gap-1.5">
            <LayoutGrid size={14} className="text-emerald-400" />
            <span>{hasData ? 'DEF PHYSICAL FLOORPLAN ENGINE (OPENROAD)' : 'DEFAULT BASELINE FLOORPLAN SCHEMA'}</span>
          </span>
          <span className="text-[10px] font-mono text-emerald-400">
            {currentDieArea.x2 - currentDieArea.x1} um x {currentDieArea.y2 - currentDieArea.y1} um
          </span>
        </div>

        {/* Dynamic DEF Floorplan Map Rendered as SVG */}
        <div className="flex-1 flex justify-center items-center relative overflow-hidden bg-[#040707] border border-[#142622]/60 rounded-lg">
          {loading ? (
            <div className="flex flex-col items-center justify-center text-gray-500 gap-2">
              <Loader2 className="animate-spin text-emerald-400" size={24} />
              <span className="text-[10px] font-mono">Re-generating layout data...</span>
            </div>
          ) : (
            <div className="relative w-[340px] h-[340px] flex items-center justify-center p-3">
              <svg 
                viewBox="0 0 110 110" 
                className="w-full h-full text-gray-200 select-none"
                style={{ shapeRendering: 'geometricPrecision' }}
              >
                {/* Die area Boundary */}
                <rect 
                  x="5" 
                  y="5" 
                  width="100" 
                  height="100" 
                  fill="none" 
                  stroke="#10b981" 
                  strokeWidth="0.8" 
                  strokeDasharray="1.5 1.5"
                  className="opacity-60"
                />
                
                {/* Core Area Inside Ring Boundary */}
                <rect 
                  x="9" 
                  y="9" 
                  width="92" 
                  height="92" 
                  fill="#060a0a" 
                  stroke="#1a2d2a" 
                  strokeWidth="0.6" 
                />

                {/* PDN Ring VDD (Concentric Blue Ring) */}
                <rect 
                  x="7" 
                  y="7" 
                  width="96" 
                  height="96" 
                  fill="none" 
                  stroke="#2563eb" 
                  strokeWidth="0.5" 
                  strokeOpacity="0.45"
                  onMouseEnter={() => setHoveredElement({ type: 'PDN Power Ring', value: 'VDD Power Rail (+1.8V Outer Core Mesh)' })}
                  onMouseLeave={() => setHoveredElement(null)}
                  className="cursor-pointer hover:stroke-blue-400"
                />

                {/* PDN Ring VSS (Concentric Red Ring) */}
                <rect 
                  x="8" 
                  y="8" 
                  width="94" 
                  height="94" 
                  fill="none" 
                  stroke="#dc2626" 
                  strokeWidth="0.5" 
                  strokeOpacity="0.35"
                  onMouseEnter={() => setHoveredElement({ type: 'PDN Ground Ring', value: 'VSS Ground Rail (0.0V Inner Core Mesh)' })}
                  onMouseLeave={() => setHoveredElement(null)}
                  className="cursor-pointer hover:stroke-red-400"
                />

                {/* Vertical VDD Power Grid lines */}
                {currentPowerGrid.vdd.map((xVal: number) => (
                  <line
                    key={`vdd-v-${xVal}`}
                    x1={5 + xVal}
                    y1="9"
                    x2={5 + xVal}
                    y2="101"
                    stroke="#2563eb"
                    strokeWidth="0.15"
                    strokeOpacity="0.18"
                    strokeDasharray="2 2"
                  />
                ))}

                {/* Horizontal VSS Ground Grid lines */}
                {currentPowerGrid.vss.map((yVal: number) => (
                  <line
                    key={`vss-h-${yVal}`}
                    x1="9"
                    y1={5 + yVal}
                    x2="101"
                    y2={5 + yVal}
                    stroke="#dc2626"
                    strokeWidth="0.15"
                    strokeOpacity="0.15"
                    strokeDasharray="2 2"
                  />
                ))}

                {/* Placement Rows (12 Empty Standard Cell Rows) */}
                {Array.from({ length: 12 }).map((_, rIdx) => {
                  const rowY = 12 + rIdx * 7.5;
                  return (
                    <g key={`row-${rIdx}`}>
                      <rect
                        x="10"
                        y={rowY}
                        width="90"
                        height="4"
                        fill="rgba(16, 185, 129, 0.02)"
                        stroke="rgba(16, 185, 129, 0.12)"
                        strokeWidth="0.1"
                        onMouseEnter={() => setHoveredElement({ type: 'Standard Placement Row', value: `Row ${rIdx + 1} (Sky130 HD Standard Height 7.5um)` })}
                        onMouseLeave={() => setHoveredElement(null)}
                        className="cursor-pointer hover:fill-emerald-950/20"
                      />
                      {/* Empty cell slot dividers to look like initial placement row */}
                      {Array.from({ length: 10 }).map((_, sIdx) => (
                        <line
                          key={`row-${rIdx}-slot-${sIdx}`}
                          x1={10 + sIdx * 9}
                          y1={rowY}
                          x2={10 + sIdx * 9}
                          y2={rowY + 4}
                          stroke="rgba(16, 185, 129, 0.18)"
                          strokeWidth="0.08"
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Initial components gate placements (wireframe blocks) */}
                {currentComponents.map((comp: any, idx: number) => (
                  <rect
                    key={`comp-${idx}`}
                    x={5 + comp.x}
                    y={5 + comp.y}
                    width="4"
                    height="3"
                    fill="rgba(59, 130, 246, 0.05)"
                    stroke="#3b82f6"
                    strokeWidth="0.15"
                    strokeOpacity="0.6"
                    onMouseEnter={() => setHoveredElement({ type: 'Placed Unrouted Cell (DEF)', value: `${comp.id} [${comp.cellName}] placed at (${comp.x.toFixed(2)}, ${comp.y.toFixed(2)}) um` })}
                    onMouseLeave={() => setHoveredElement(null)}
                    className="cursor-pointer hover:fill-blue-500/20"
                  />
                ))}

                {/* Static/DEF Macros & IP Blocks */}
                {currentMacros.map((macro: any, idx: number) => (
                  <g key={`macro-${idx}`}>
                    <rect
                      x={5 + macro.x}
                      y={5 + macro.y}
                      width={macro.w}
                      height={macro.h}
                      fill="rgba(124, 58, 237, 0.15)"
                      stroke="#7c3aed"
                      strokeWidth="0.45"
                      strokeOpacity="0.8"
                      onMouseEnter={() => setHoveredElement({ type: 'Macro Block (Blockage)', value: `${macro.name} [IP Block] | Coords: x=${macro.x} y=${macro.y} | Size: ${macro.w}x${macro.h} um` })}
                      onMouseLeave={() => setHoveredElement(null)}
                      className="cursor-pointer hover:fill-purple-500/20"
                    />
                    {/* Diagnostic text label inside Macro */}
                    <text
                      x={5 + macro.x + macro.w / 2}
                      y={5 + macro.y + macro.h / 2}
                      fill="#a78bfa"
                      fontSize="2.2"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                      alignmentBaseline="middle"
                    >
                      {macro.name}
                    </text>
                  </g>
                ))}

                {/* IO Port Pins placed on the boundary */}
                {currentPins.map((pin: any, idx: number) => {
                  const px = 5 + pin.x;
                  const py = 5 + pin.y;
                  return (
                    <g key={`pin-${idx}`}>
                      <rect
                        x={px - 1.2}
                        y={py - 1.2}
                        width="2.4"
                        height="2.4"
                        fill="#ec4899"
                        stroke="#f472b6"
                        strokeWidth="0.2"
                        onMouseEnter={() => setHoveredElement({ type: 'DEF Physical IO Pin', value: `${pin.name} [Input/Output Port] located on ${pin.side} boundary` })}
                        onMouseLeave={() => setHoveredElement(null)}
                        className="cursor-pointer hover:scale-125"
                      />
                      <text
                        x={pin.side === 'left' ? px + 2.5 : (pin.side === 'right' ? px - 2.5 : px)}
                        y={pin.side === 'top' ? py + 4 : (pin.side === 'bottom' ? py - 2.5 : py + 0.8)}
                        fill="#f472b6"
                        fontSize="2.0"
                        fontFamily="monospace"
                        fontWeight="bold"
                        textAnchor={pin.side === 'left' ? 'start' : (pin.side === 'right' ? 'end' : 'middle')}
                      >
                        {pin.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
              
              {/* Dynamic Overlay HUD Tooltip */}
              {hoveredElement && (
                <div className="absolute bottom-3 left-3 right-3 bg-black/90 border border-[#1e342f] rounded p-2 text-[9px] font-mono leading-tight space-y-0.5 animate-fade-in pointer-events-none z-10 text-emerald-400">
                  <div className="flex justify-between text-gray-500 border-b border-[#142622] pb-1 uppercase font-bold">
                    <span>{hoveredElement.type}</span>
                    <span className="text-pink-400">DEF DETECTED</span>
                  </div>
                  <div className="text-gray-200 pt-0.5">{hoveredElement.value}</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Physical floorplan legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[9px] text-gray-500 font-mono mt-3">
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-blue-500/25 border border-blue-500" />
            <span>VDD Power Ring</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-red-500/25 border border-red-500" />
            <span>VSS Ground Ring</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-purple-500/25 border border-[#7c3aed]" />
            <span>Macro Blocks</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-1 bg-emerald-500/20 border border-emerald-500/40" />
            <span>Placement Rows</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-pink-500 border border-pink-400" />
            <span>IO Ports / Pins</span>
          </div>
        </div>
      </div>
    </div>
  );
}
