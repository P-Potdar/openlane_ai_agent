import React, { useRef, useEffect, useState } from 'react';
import { PhysicalLayout, GateInstance } from '../../server/edaEngine';
import { Maximize2, Minimize2, CheckSquare, Square, Info, Loader2 } from 'lucide-react';

interface GDSViewerProps {
  projectId?: string;
  layout?: PhysicalLayout;
  criticalPathNames?: string[];
}

export default function GDSViewer({ projectId, layout, criticalPathNames = [] }: GDSViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(4);
  const [offset, setOffset] = useState({ x: 50, y: 30 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const [fetchedLayout, setFetchedLayout] = useState<PhysicalLayout | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const [layers, setLayers] = useState({
    active: true,
    poly: true,
    met1: true,
    met2: true,
    vias: true,
    pins: true,
    grid: false,
    text: true
  });

  const [highlightCriticalPath, setHighlightCriticalPath] = useState(true);
  const [selectedCell, setSelectedCell] = useState<GateInstance | null>(null);

  // Search & Ruler states
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<GateInstance[]>([]);
  const [rulerActive, setRulerActive] = useState(false);
  const [rulerPoints, setRulerPoints] = useState<{ x: number; y: number }[]>([]);
  const [mouseWorldPos, setMouseWorldPos] = useState({ x: 0, y: 0 });

  // Fetch GDS layout data if layout prop is not provided
  useEffect(() => {
    if (layout) {
      setFetchedLayout(layout);
      return;
    }
    if (!projectId) return;
    setLoading(true);
    fetch(`/api/projects/${projectId}/gds`)
      .then(res => {
        if (!res.ok) throw new Error('No GDS data');
        return res.json();
      })
      .then(data => {
        setFetchedLayout(data);
        setLoading(false);
      })
      .catch(err => {
        console.log('GDS not compiled yet or error:', err);
        setFetchedLayout(null);
        setLoading(false);
      });
  }, [projectId, layout]);

  const activeLayout = fetchedLayout;

  // Filter search results
  useEffect(() => {
    if (!activeLayout || !searchTerm) {
      setSearchResults([]);
      return;
    }
    const query = searchTerm.toLowerCase();
    const results = activeLayout.cells.filter(c => 
      c.id.toLowerCase().includes(query) || 
      c.cell.name.toLowerCase().includes(query) ||
      c.cell.type.toLowerCase().includes(query)
    );
    setSearchResults(results.slice(0, 5));
  }, [searchTerm, activeLayout]);

  const centerOnCell = (cell: GateInstance) => {
    setSelectedCell(cell);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = cell.x || 0;
    const cy = cell.y || 0;
    setScale(18);
    setOffset({
      x: canvas.width / 2 - cx * 18,
      y: canvas.height / 2 - cy * 18
    });
  };

  // Auto-resize canvas and trigger redraw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !containerRef.current) return;
    canvas.width = containerRef.current.clientWidth;
    canvas.height = Math.max(containerRef.current.clientHeight, 480);
    draw();
  }, [activeLayout, scale, offset, layers, highlightCriticalPath, selectedCell, rulerActive, rulerPoints, mouseWorldPos]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeLayout) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#060a09';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    // Apply pan and zoom
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    const layoutWidth = activeLayout.width;
    const layoutHeight = activeLayout.height;

    // Draw grid layer
    if (layers.grid) {
      ctx.strokeStyle = '#0d1815';
      ctx.lineWidth = 0.2;
      for (let x = 0; x <= layoutWidth; x += 5) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, layoutHeight);
        ctx.stroke();
      }
      for (let y = 0; y <= layoutHeight; y += 5) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(layoutWidth, y);
        ctx.stroke();
      }
    }

    // Draw boundary box (Die limit)
    ctx.strokeStyle = '#1b342e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(0, 0, layoutWidth, layoutHeight);

    // Draw row boundaries
    ctx.strokeStyle = '#0a1613';
    ctx.lineWidth = 0.4;
    for (let r = 0; r <= activeLayout.rows; r++) {
      const y = 5 + r * activeLayout.rowHeight;
      ctx.beginPath();
      ctx.moveTo(5, y);
      ctx.lineTo(layoutWidth - 5, y);
      ctx.stroke();
    }

    // Draw Standard Active Diffusion layer (green backing for cells)
    if (layers.active) {
      activeLayout.cells.forEach(cell => {
        const cw = cell.cell.areaUm2 / activeLayout.rowHeight;
        ctx.fillStyle = 'rgba(16, 124, 65, 0.12)';
        ctx.strokeStyle = 'rgba(16, 124, 65, 0.4)';
        ctx.lineWidth = 0.2;
        ctx.fillRect(cell.x || 0, cell.y || 0, cw, activeLayout.rowHeight);
        ctx.strokeRect(cell.x || 0, cell.y || 0, cw, activeLayout.rowHeight);
      });
    }

    // Draw Polysilicon layer (red gate stripes)
    if (layers.poly) {
      activeLayout.cells.forEach(cell => {
        const cw = cell.cell.areaUm2 / activeLayout.rowHeight;
        ctx.fillStyle = 'rgba(232, 17, 35, 0.35)';
        // Draw 1-3 tiny poly gates inside the cell
        const gatesInCell = cell.cell.type === 'DFF' ? 3 : (cell.cell.type === 'FA' ? 4 : 2);
        for (let i = 0; i < gatesInCell; i++) {
          const px = (cell.x || 0) + (cw / (gatesInCell + 1)) * (i + 1);
          ctx.fillRect(px - 0.2, (cell.y || 0) + 0.5, 0.4, activeLayout.rowHeight - 1);
        }
      });
    }

    // Draw Net Routing wire segments
    if (layers.met1) {
      ctx.strokeStyle = '#2b5b84'; // Blue Metal 1
      ctx.lineWidth = 0.5;
      activeLayout.nets.forEach(net => {
        net.wireSegments.forEach(seg => {
          if (seg.layer === 'met1') {
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }
        });
      });
    }

    if (layers.met2) {
      ctx.strokeStyle = '#7c3f91'; // Magenta Metal 2
      ctx.lineWidth = 0.6;
      activeLayout.nets.forEach(net => {
        net.wireSegments.forEach(seg => {
          if (seg.layer === 'met2') {
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }
        });
      });
    }

    // Draw Contact Vias (yellow junctions)
    if (layers.vias) {
      ctx.fillStyle = '#ffb900';
      activeLayout.nets.forEach(net => {
        net.wireSegments.forEach(seg => {
          // Add a contact via at segment endpoints
          ctx.fillRect(seg.x1 - 0.3, seg.y1 - 0.3, 0.6, 0.6);
          ctx.fillRect(seg.x2 - 0.3, seg.y2 - 0.3, 0.6, 0.6);
        });
      });
    }

    // Draw GDS Power Rails (horizontal VDD and VSS bars)
    if (layers.met1) {
      ctx.fillStyle = 'rgba(43, 91, 132, 0.85)'; // Solid Metal 1 blue
      for (let r = 0; r < activeLayout.rows; r++) {
        const rowY = 5 + (r * activeLayout.rowHeight);
        // VDD rail at top of row
        ctx.fillRect(0, rowY, layoutWidth, 0.8);
        // VSS rail at bottom of row
        ctx.fillRect(0, rowY + activeLayout.rowHeight - 0.8, layoutWidth, 0.8);
      }
    }

    // Draw N-Well CMOS well boundaries
    if (layers.active) {
      ctx.strokeStyle = 'rgba(162, 120, 201, 0.4)';
      ctx.fillStyle = 'rgba(162, 120, 201, 0.08)';
      ctx.lineWidth = 0.2;
      for (let r = 0; r < activeLayout.rows; r++) {
        const rowY = 5 + (r * activeLayout.rowHeight);
        // N-well in upper half of row for PMOS transistors
        ctx.fillRect(0, rowY + 0.8, layoutWidth, 3.0);
        ctx.strokeRect(0, rowY + 0.8, layoutWidth, 3.0);
      }
    }

    // Draw Cells (Outer packaging blocks)
    activeLayout.cells.forEach(cell => {
      const cw = cell.cell.areaUm2 / activeLayout.rowHeight;
      const isCritical = highlightCriticalPath && criticalPathNames.includes(cell.id);
      const isSelected = selectedCell?.id === cell.id;

      // Draw box fill
      if (isSelected) {
        ctx.fillStyle = 'rgba(255, 185, 0, 0.25)';
        ctx.strokeStyle = '#ffb900';
        ctx.lineWidth = 0.8;
      } else if (isCritical) {
        ctx.fillStyle = 'rgba(242, 80, 34, 0.2)';
        ctx.strokeStyle = '#f25022'; // High-contrast Red-Orange for Critical Path
        ctx.lineWidth = 0.8;
      } else {
        ctx.fillStyle = 'rgba(15, 61, 50, 0.4)';
        ctx.strokeStyle = '#1d6051';
        ctx.lineWidth = 0.4;
      }

      ctx.fillRect(cell.x || 0, cell.y || 0, cw, activeLayout.rowHeight);
      ctx.strokeRect(cell.x || 0, cell.y || 0, cw, activeLayout.rowHeight);

      // Draw micro text (Cell types)
      if (layers.text && scale >= 3) {
        ctx.fillStyle = isSelected ? '#ffb900' : (isCritical ? '#ff8c69' : '#88aba1');
        ctx.font = '1.8px "JetBrains Mono"';
        ctx.fillText(cell.cell.type, (cell.x || 0) + 0.6, (cell.y || 0) + 3);
        ctx.font = '1px "JetBrains Mono"';
        ctx.fillText(cell.id, (cell.x || 0) + 0.6, (cell.y || 0) + 5.5);
      }
    });

    // Draw boundary pins
    if (layers.pins) {
      activeLayout.pins.forEach(pin => {
        ctx.fillStyle = '#ff2e63';
        ctx.fillRect(pin.x - 1, pin.y - 1, 2, 2);

        if (layers.text && scale >= 2) {
          ctx.fillStyle = '#e5eceb';
          ctx.font = '1.8px "Space Grotesk"';
          if (pin.side === 'left') {
            ctx.fillText(pin.name, pin.x + 2, pin.y + 0.6);
          } else if (pin.side === 'right') {
            ctx.fillText(pin.name, pin.x - pin.name.length * 1.5, pin.y + 0.6);
          } else {
            ctx.fillText(pin.name, pin.x - 2, pin.y - 2);
          }
        }
      });
    }

    // Draw Ruler / Measurement line
    if (rulerActive || rulerPoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#ec4899'; // Hot pink for ruler
      ctx.lineWidth = 0.5;
      ctx.setLineDash([1, 1]);

      if (rulerPoints.length === 1) {
        // Draw from start to current mouse pos
        ctx.beginPath();
        ctx.moveTo(rulerPoints[0].x, rulerPoints[0].y);
        ctx.lineTo(mouseWorldPos.x, mouseWorldPos.y);
        ctx.stroke();

        // Draw start dot and mouse dot
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(rulerPoints[0].x, rulerPoints[0].y, 0.6, 0, Math.PI * 2);
        ctx.arc(mouseWorldPos.x, mouseWorldPos.y, 0.6, 0, Math.PI * 2);
        ctx.fill();

        // Calculate and draw distance text
        const dist = Math.hypot(mouseWorldPos.x - rulerPoints[0].x, mouseWorldPos.y - rulerPoints[0].y);
        ctx.fillStyle = '#ffffff';
        ctx.font = '2.2px "JetBrains Mono"';
        const midX = (rulerPoints[0].x + mouseWorldPos.x) / 2;
        const midY = (rulerPoints[0].y + mouseWorldPos.y) / 2;
        ctx.fillText(`${dist.toFixed(3)} um`, midX + 1, midY - 1);
      } else if (rulerPoints.length === 2) {
        // Draw from start to end
        ctx.beginPath();
        ctx.moveTo(rulerPoints[0].x, rulerPoints[0].y);
        ctx.lineTo(rulerPoints[1].x, rulerPoints[1].y);
        ctx.stroke();

        // Draw start and end dots
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(rulerPoints[0].x, rulerPoints[0].y, 0.6, 0, Math.PI * 2);
        ctx.arc(rulerPoints[1].x, rulerPoints[1].y, 0.6, 0, Math.PI * 2);
        ctx.fill();

        // Calculate and draw distance text
        const dist = Math.hypot(rulerPoints[1].x - rulerPoints[0].x, rulerPoints[1].y - rulerPoints[0].y);
        ctx.fillStyle = '#ffffff';
        ctx.font = '2.2px "JetBrains Mono"';
        const midX = (rulerPoints[0].x + rulerPoints[1].x) / 2;
        const midY = (rulerPoints[0].y + rulerPoints[1].y) / 2;
        ctx.fillText(`${dist.toFixed(3)} um`, midX + 1, midY - 1);
      }
      ctx.restore();
    }

    ctx.restore();
  };

  // Canvas Mouse Controls (Panning & Zooming & Clicking)
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !activeLayout) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert screen coordinates to canvas world coordinates
    const worldX = (clickX - offset.x) / scale;
    const worldY = (clickY - offset.y) / scale;

    if (rulerActive) {
      if (rulerPoints.length >= 2) {
        setRulerPoints([{ x: worldX, y: worldY }]);
      } else {
        setRulerPoints(prev => [...prev, { x: worldX, y: worldY }]);
      }
      return;
    }

    // Check if clicked a cell
    const clickedCell = activeLayout.cells.find(cell => {
      const cw = cell.cell.areaUm2 / activeLayout.rowHeight;
      const cx = cell.x || 0;
      const cy = cell.y || 0;
      return worldX >= cx && worldX <= cx + cw && worldY >= cy && worldY <= cy + activeLayout.rowHeight;
    });

    if (clickedCell) {
      setSelectedCell(clickedCell);
    } else {
      setSelectedCell(null);
      // Start Dragging/Panning
      setIsDragging(true);
      setDragStart({ x: clickX - offset.x, y: clickY - offset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Convert and track current mouse position in physical layout world coordinates
    const worldX = (x - offset.x) / scale;
    const worldY = (y - offset.y) / scale;
    setMouseWorldPos({ x: worldX, y: worldY });

    if (!isDragging) return;

    setOffset({
      x: x - dragStart.x,
      y: y - dragStart.y
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    const newScale = Math.min(Math.max(scale * zoomFactor, 0.5), 45);

    // Zoom centered on mouse pointer position
    setOffset({
      x: mouseX - (mouseX - offset.x) * (newScale / scale),
      y: mouseY - (mouseY - offset.y) * (newScale / scale)
    });
    setScale(newScale);
  };

  const toggleLayer = (layer: keyof typeof layers) => {
    setLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 p-1">
      {/* Sidebar Controls */}
      <div className="lg:col-span-1 bg-[#0b1210] border border-[#142622] rounded-xl p-4 flex flex-col justify-between">
        <div>
          <h4 className="text-sm font-semibold tracking-wide text-gray-200 border-b border-[#142622] pb-2 mb-3">
            Silicon Fabric Layers
          </h4>

          <div className="space-y-2">
            {[
              { id: 'active', label: 'Active Diffusion (RX)', color: '#107c41' },
              { id: 'poly', label: 'Polysilicon (POLY)', color: '#e81123' },
              { id: 'met1', label: 'Metal 1 Routing (M1)', color: '#2b5b84' },
              { id: 'met2', label: 'Metal 2 Routing (M2)', color: '#7c3f91' },
              { id: 'vias', label: 'Contact Vias (VIA)', color: '#ffb900' },
              { id: 'pins', label: 'IO Boundary Pins', color: '#ff2e63' },
              { id: 'grid', label: 'Sub-Micron Grid Lines', color: '#1a2a26' },
              { id: 'text', label: 'Standard Cell Labels', color: '#88aba1' }
            ].map(l => (
              <button
                key={l.id}
                type="button"
                onClick={() => toggleLayer(l.id as any)}
                className="flex items-center w-full justify-between px-2.5 py-1.5 rounded text-xs text-left bg-[#0e1715] border border-[#182d28] hover:border-[#223d37] transition"
              >
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
                  <span className="text-gray-300 font-medium">{l.label}</span>
                </div>
                {layers[l.id as keyof typeof layers] ? (
                  <CheckSquare size={14} className="text-emerald-500" />
                ) : (
                  <Square size={14} className="text-gray-600" />
                )}
              </button>
            ))}
          </div>

          <div className="mt-4 border-t border-[#142622] pt-4">
            <button
              type="button"
              onClick={() => setHighlightCriticalPath(!highlightCriticalPath)}
              className={`flex items-center w-full justify-between px-2.5 py-2 rounded text-xs font-semibold ${
                highlightCriticalPath
                  ? 'bg-red-950/40 border border-red-900/60 text-red-400'
                  : 'bg-gray-900/40 border border-gray-800 text-gray-400'
              } transition`}
            >
              <span>Trace Timing Critical Path</span>
              {highlightCriticalPath ? <CheckSquare size={14} /> : <Square size={14} />}
            </button>
          </div>

          {/* Physical Cell & Net Search */}
          <div className="mt-4 border-t border-[#142622] pt-4">
            <h5 className="text-[10px] font-bold font-display text-gray-500 uppercase tracking-wider mb-2">
              Physical Cell & Net Search
            </h5>
            <div className="relative">
              <input
                type="text"
                placeholder="Search cell id, type, e.g. g_dff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#0e1715] border border-[#182d28] text-gray-200 text-xs px-2.5 py-1.5 rounded focus:outline-none focus:border-emerald-500 font-mono"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-[#0b1210] border border-[#142622] rounded shadow-xl max-h-32 overflow-y-auto z-20 space-y-0.5 p-1">
                  {searchResults.map(cell => (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => centerOnCell(cell)}
                      className="w-full text-left px-2 py-1 hover:bg-[#142622] rounded text-[10px] font-mono text-emerald-400 flex justify-between"
                    >
                      <span>{cell.id}</span>
                      <span className="text-gray-500 text-[8px]">{cell.cell.type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Measurement Ruler Tool */}
          <div className="mt-4 border-t border-[#142622] pt-4">
            <h5 className="text-[10px] font-bold font-display text-gray-500 uppercase tracking-wider mb-2">
              ASIC Physical Measurement Ruler
            </h5>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setRulerActive(!rulerActive);
                  setRulerPoints([]);
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-semibold border transition ${
                  rulerActive 
                    ? 'bg-pink-950/40 border-pink-500/40 text-pink-400' 
                    : 'bg-[#0e1715] border-[#182d28] hover:border-[#223d37] text-gray-300'
                }`}
              >
                <span>{rulerActive ? 'Disable Ruler' : 'Enable Ruler'}</span>
              </button>
              {rulerPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRulerPoints([])}
                  className="px-2 py-1.5 bg-red-950/20 border border-red-900/40 hover:bg-red-950/40 text-red-400 rounded text-xs font-semibold transition"
                >
                  Clear
                </button>
              )}
            </div>
            {rulerPoints.length > 0 && (
              <div className="mt-2 text-[9px] font-mono text-gray-400 leading-normal bg-[#040707] p-1.5 rounded border border-[#142622]">
                <div className="flex justify-between">
                  <span>Start Coord:</span>
                  <span className="text-gray-300">({rulerPoints[0].x.toFixed(2)}, {rulerPoints[0].y.toFixed(2)}) um</span>
                </div>
                {rulerPoints.length === 2 && (
                  <>
                    <div className="flex justify-between">
                      <span>End Coord:</span>
                      <span className="text-gray-300">({rulerPoints[1].x.toFixed(2)}, {rulerPoints[1].y.toFixed(2)}) um</span>
                    </div>
                    <div className="flex justify-between border-t border-[#142622]/60 pt-1 mt-1 font-bold text-pink-400">
                      <span>Distance:</span>
                      <span>{Math.hypot(rulerPoints[1].x - rulerPoints[0].x, rulerPoints[1].y - rulerPoints[0].y).toFixed(3)} um</span>
                    </div>
                  </>
                )}
                {rulerPoints.length === 1 && (
                  <div className="text-[8px] text-gray-500 italic mt-1">Click a second point on the layout to measure distance.</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Selected Cell Panel */}
        <div className="mt-4 bg-[#080d0c] border border-[#162a26] rounded-lg p-3 text-xs">
          {selectedCell ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-[#1a2e2a] pb-1.5">
                <span className="font-semibold text-amber-500 font-mono">{selectedCell.id}</span>
                <span className="px-1.5 py-0.5 bg-amber-950/50 border border-amber-900/60 rounded text-[9px] text-amber-400 font-bold font-mono">
                  SELECTED
                </span>
              </div>
              <p className="flex justify-between"><span className="text-gray-500">Cell Name:</span> <span className="font-mono text-gray-300 font-medium">{selectedCell.cell.name}</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Gate Type:</span> <span className="font-mono text-gray-300 font-medium">{selectedCell.cell.type}</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Total Area:</span> <span className="font-mono text-gray-300 font-medium">{selectedCell.cell.areaUm2} um²</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Gate Delay:</span> <span className="font-mono text-emerald-400 font-medium">{selectedCell.cell.delayNs} ns</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Static Leakage:</span> <span className="font-mono text-blue-400 font-medium">{selectedCell.cell.leakageNw} nW</span></p>
              <div className="border-t border-[#1a2e2a] pt-1.5 mt-1">
                <span className="text-gray-500 block mb-1">Pin Mapping Netlist:</span>
                <div className="space-y-1 font-mono text-[9px] text-gray-400 bg-black/40 p-1.5 rounded border border-[#162a26]">
                  {Object.entries(selectedCell.inputs).map(([pin, net]) => (
                    <div key={pin} className="flex justify-between">
                      <span className="text-red-400">.{pin}</span>
                      <span className="text-gray-500">→ {net}</span>
                    </div>
                  ))}
                  {Object.entries(selectedCell.outputs).map(([pin, net]) => (
                    <div key={pin} className="flex justify-between">
                      <span className="text-emerald-400">.{pin}</span>
                      <span className="text-gray-500">→ {net}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500">
              <Info size={16} className="mx-auto mb-1.5 opacity-60" />
              <span>Hover & Click any gate in GDS to inspect physical nets & layout.</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="lg:col-span-3 bg-[#090d0c] border border-[#142622] rounded-xl overflow-hidden relative min-h-[480px]" ref={containerRef}>
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 gap-2 bg-[#060a09]">
            <Loader2 className="animate-spin text-emerald-400" size={24} />
            <span className="text-[10px] font-mono">Loading manufacturing physical package layout (GDS)...</span>
          </div>
        ) : !activeLayout ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 gap-2 bg-[#060a09] px-6 text-center">
            <Info size={24} className="text-amber-500 opacity-80" />
            <span className="text-xs font-semibold text-gray-300">No GDS Physical Stream Package Found</span>
            <span className="text-[10px] text-gray-500 max-w-sm">Please compile the silicon design via the Tape-Out Console to synthesize physical routed cells and generate the layout file.</span>
          </div>
        ) : (
          <>
            {/* Help overlays */}
            <div className="absolute top-3 left-3 bg-black/80 border border-[#1a2e2a] px-3 py-1.5 rounded-lg pointer-events-none text-[10px] space-y-0.5 z-10">
              <p className="text-gray-300 font-medium font-display">Left-Click & Drag to PAN</p>
              <p className="text-gray-300 font-medium font-display">Scroll Wheel to ZOOM</p>
            </div>

            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-black/80 border border-[#1a2e2a] p-1 rounded-lg z-10">
              <button
                type="button"
                onClick={() => setScale(s => Math.max(s - 1, 1))}
                className="p-1.5 bg-[#142622] hover:bg-[#203c35] text-gray-300 rounded transition"
              >
                <Minimize2 size={12} />
              </button>
              <span className="text-[10px] font-mono text-gray-400 px-1">{Math.round(scale * 10)}%</span>
              <button
                type="button"
                onClick={() => setScale(s => Math.min(s + 1, 40))}
                className="p-1.5 bg-[#142622] hover:bg-[#203c35] text-gray-300 rounded transition"
              >
                <Maximize2 size={12} />
              </button>
            </div>

            <canvas
              ref={canvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              onWheel={handleWheel}
              className="block cursor-grab active:cursor-grabbing w-full h-full min-h-[480px]"
            />
          </>
        )}
      </div>
    </div>
  );
}
