import React, { useState, useEffect } from "react";
import {
  Project,
  DesignFile,
  PipelineRun,
  ConsensusSession,
  TimingReport,
  PowerReport,
  AreaReport,
  DrcLvsReport,
} from "./types";
import GDSViewer from "./components/GDSViewer";
import WaveformViewer from "./components/WaveformViewer";
import FloorplanViewer from "./components/FloorplanViewer";
import TimingPathViewer from "./components/TimingPathViewer";
import AgentDiscussion from "./components/AgentDiscussion";
import PipelineMonitor from "./components/PipelineMonitor";
import AIProvidersPanel from "./components/AIProvidersPanel";
import ASICWorkbench from "./components/ASICWorkbench";
import { EDAEngine } from "../server/edaEngine";
import {
  Cpu,
  Layers,
  Clock,
  Zap,
  Layout,
  Plus,
  Play,
  Save,
  MessageSquare,
  Activity,
  Folder,
  FileText,
  Download,
  BookOpen,
  Search,
  Sparkles,
  RefreshCw,
  Check,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Info,
  Palette,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
} from "lucide-react";

const TECH_DOCS = [
  {
    title: "SkyWater sky130 Standard Cell PDK",
    keywords: "sky130, logic gates, layers, HD library, fabrication, cell area",
    snippet:
      "The sky130_fd_sc_hd library provides high-density logic cells with standard height 7.5um, optimized for SkyWater 130nm process rules. Supported metal layers include li1 (local interconnect), met1, met2, and met3.",
  },
  {
    title: "AMBA APB3 Peripheral Bus Protocol Specification",
    keywords:
      "apb, pclk, presetn, psel, penable, pwrite, prdata, pwdata, pready",
    snippet:
      "The Advanced Peripheral Bus (APB3) interface is a low-power, non-pipelined, single-frequency synchronous protocol. Transfers require a psel assertion, followed by penable with pready wait-states resolving logic.",
  },
  {
    title: "Low Power Clock Gating & Power Domains",
    keywords: "clock gating, leakage, dynamic power, sleep states, VDD, VSS",
    snippet:
      "ASIC clock gating inserts clock-enable flip-flops (CGUs) to dynamically disable inactive register clock domains. This reduces dynamic switching power ($P = C V^2 f \\alpha$) to zero in idle modes.",
  },
  {
    title: "Static Timing Analysis (STA) & Slack Optimization",
    keywords:
      "slack, timing violation, critical path, gate delay, skew, setup, hold",
    snippet:
      "Worst Negative Slack (WNS) setup checks dictate that signal arrival delays must remain below clock period boundaries ($T_{arrival} + T_{setup} < T_{period} + T_{skew}$). Insert buffer delay cells to resolve setup/hold mismatches.",
  },
];

export const THEME_STYLES = {
  foundry: {
    bg: "bg-[#f4f6fa]",
    headerBg: "bg-white",
    headerText: "text-slate-900",
    headerSub: "text-slate-500",
    headerBorder: "border-slate-200",
    sidebarBg: "bg-[#0a1024]",
    sidebarText: "text-slate-200",
    sidebarBorder: "border-slate-800/60",
    panelBg: "bg-white",
    panelText: "text-slate-800",
    border: "border-slate-200",
    borderHover: "hover:border-blue-500/25",
    borderFocus: "focus:border-blue-500",
    textAccent: "text-blue-600",
    bgAccent: "bg-[#1e60ff]",
    bgAccentHover: "hover:bg-blue-600",
    bgAccentGlass: "bg-blue-50/80",
    borderAccentGlass: "border-blue-100",
    textAccentGlass: "text-blue-600",
    pill: "bg-slate-100 border-slate-200 text-slate-700",
    badge: "border-blue-200 text-blue-600 bg-blue-50",
    buttonActive: "bg-[#1e60ff] text-white",
    buttonInactive: "text-slate-500 hover:text-slate-800 hover:bg-slate-100",
    tabHover: "hover:bg-slate-50",
    glow: "shadow-blue-500/10 hover:shadow-blue-500/20",
    dot: "bg-emerald-500",
    textMuted: "text-slate-400 font-medium",
    terminalBg: "bg-[#040814]",
    terminalText: "text-emerald-400",
    editorBg: "bg-[#040814]",
    editorHeader: "bg-[#090f21]",
    editorSelection: "selection:bg-blue-500/20 selection:text-blue-600",
    isHybrid: true,
  },
  emerald: {
    bg: "bg-[#060a09]",
    headerBg: "bg-[#0b1210]",
    headerText: "text-gray-100",
    headerSub: "text-gray-500",
    headerBorder: "border-[#142622]",
    sidebarBg: "bg-[#0b1210]",
    sidebarText: "text-gray-100",
    sidebarBorder: "border-[#142622]",
    panelBg: "bg-[#0b1210]",
    panelText: "text-gray-200",
    border: "border-[#142622]",
    borderHover: "hover:border-emerald-500/20",
    borderFocus: "focus:border-emerald-500",
    textAccent: "text-emerald-400",
    bgAccent: "bg-emerald-500",
    bgAccentHover: "hover:bg-emerald-600",
    bgAccentGlass: "bg-emerald-950/40",
    borderAccentGlass: "border-emerald-900/40",
    textAccentGlass: "text-emerald-400",
    pill: "bg-emerald-950/60 border-emerald-900/60 text-emerald-400",
    badge: "border-emerald-500/40 text-emerald-400 bg-[#101c18]",
    buttonActive: "bg-emerald-500 text-black",
    buttonInactive: "text-gray-400 hover:text-gray-200 hover:bg-[#101c18]",
    tabHover: "hover:bg-[#101c18]",
    glow: "shadow-emerald-500/10 hover:shadow-emerald-500/25",
    dot: "bg-emerald-400",
    textMuted: "text-gray-500",
    terminalBg: "bg-black/30",
    terminalText: "text-emerald-400",
    editorBg: "bg-black/10",
    editorHeader: "bg-black/20",
    editorSelection: "selection:bg-emerald-500/30 selection:text-emerald-400",
    isHybrid: false,
  },
  frost: {
    bg: "bg-[#06090a]",
    headerBg: "bg-[#0b1012]",
    headerText: "text-gray-100",
    headerSub: "text-gray-500",
    headerBorder: "border-[#142226]",
    sidebarBg: "bg-[#0b1012]",
    sidebarText: "text-gray-100",
    sidebarBorder: "border-[#142226]",
    panelBg: "bg-[#0b1012]",
    panelText: "text-gray-200",
    border: "border-[#142226]",
    borderHover: "hover:border-cyan-500/20",
    borderFocus: "focus:border-cyan-500",
    textAccent: "text-cyan-400",
    bgAccent: "bg-cyan-500",
    bgAccentHover: "hover:bg-cyan-600",
    bgAccentGlass: "bg-cyan-950/40",
    borderAccentGlass: "border-cyan-900/40",
    textAccentGlass: "text-cyan-400",
    pill: "bg-cyan-950/60 border-cyan-900/60 text-cyan-400",
    badge: "border-cyan-500/40 text-cyan-400 bg-[#101a1c]",
    buttonActive: "bg-cyan-500 text-black",
    buttonInactive: "text-gray-400 hover:text-gray-200 hover:bg-[#101a1c]",
    tabHover: "hover:bg-[#101a1c]",
    glow: "shadow-cyan-500/10 hover:shadow-cyan-500/25",
    dot: "bg-cyan-400",
    textMuted: "text-gray-500",
    terminalBg: "bg-black/30",
    terminalText: "text-cyan-400",
    editorBg: "bg-black/10",
    editorHeader: "bg-black/20",
    editorSelection: "selection:bg-cyan-500/30 selection:text-cyan-400",
    isHybrid: false,
  },
  amber: {
    bg: "bg-[#0a0806]",
    headerBg: "bg-[#120f0b]",
    headerText: "text-gray-100",
    headerSub: "text-gray-500",
    headerBorder: "border-[#261f14]",
    sidebarBg: "bg-[#120f0b]",
    sidebarText: "text-gray-100",
    sidebarBorder: "border-[#261f14]",
    panelBg: "bg-[#120f0b]",
    panelText: "text-gray-200",
    border: "border-[#261f14]",
    borderHover: "hover:border-amber-500/20",
    borderFocus: "focus:border-amber-500",
    textAccent: "text-amber-500",
    bgAccent: "bg-amber-500",
    bgAccentHover: "hover:bg-amber-600",
    bgAccentGlass: "bg-amber-950/40",
    borderAccentGlass: "border-amber-900/40",
    textAccentGlass: "text-amber-500",
    pill: "bg-amber-950/60 border-amber-900/60 text-amber-500",
    badge: "border-amber-500/40 text-amber-500 bg-[#1c1610]",
    buttonActive: "bg-amber-500 text-black",
    buttonInactive: "text-gray-400 hover:text-gray-200 hover:bg-[#1c1610]",
    tabHover: "hover:bg-[#1c1610]",
    glow: "shadow-amber-500/10 hover:shadow-amber-500/25",
    dot: "bg-amber-500",
    textMuted: "text-gray-500",
    terminalBg: "bg-black/30",
    terminalText: "text-amber-500",
    editorBg: "bg-black/10",
    editorHeader: "bg-black/20",
    editorSelection: "selection:bg-amber-500/30 selection:text-amber-500",
    isHybrid: false,
  },
  cyber: {
    bg: "bg-[#09060a]",
    headerBg: "bg-[#110b12]",
    headerText: "text-gray-100",
    headerSub: "text-gray-500",
    headerBorder: "border-[#241426]",
    sidebarBg: "bg-[#110b12]",
    sidebarText: "text-gray-100",
    sidebarBorder: "border-[#241426]",
    panelBg: "bg-[#110b12]",
    panelText: "text-gray-200",
    border: "border-[#241426]",
    borderHover: "hover:border-fuchsia-500/20",
    borderFocus: "focus:border-fuchsia-500",
    textAccent: "text-fuchsia-400",
    bgAccent: "bg-fuchsia-500",
    bgAccentHover: "hover:bg-fuchsia-600",
    bgAccentGlass: "bg-fuchsia-950/40",
    borderAccentGlass: "border-fuchsia-900/40",
    textAccentGlass: "text-fuchsia-400",
    pill: "bg-fuchsia-950/60 border-fuchsia-900/60 text-fuchsia-400",
    badge: "border-fuchsia-500/40 text-fuchsia-400 bg-[#1b101c]",
    buttonActive: "bg-fuchsia-500 text-black",
    buttonInactive: "text-gray-400 hover:text-gray-200 hover:bg-[#1b101c]",
    tabHover: "hover:bg-[#1b101c]",
    glow: "shadow-fuchsia-500/10 hover:shadow-fuchsia-500/25",
    dot: "bg-fuchsia-400",
    textMuted: "text-gray-500",
    terminalBg: "bg-black/30",
    terminalText: "text-fuchsia-400",
    editorBg: "bg-black/10",
    editorHeader: "bg-black/20",
    editorSelection: "selection:bg-fuchsia-500/30 selection:text-fuchsia-400",
    isHybrid: false,
  },
  mono: {
    bg: "bg-[#080808]",
    headerBg: "bg-[#101010]",
    headerText: "text-gray-100",
    headerSub: "text-gray-500",
    headerBorder: "border-[#222222]",
    sidebarBg: "bg-[#101010]",
    sidebarText: "text-gray-100",
    sidebarBorder: "border-[#222222]",
    panelBg: "bg-[#101010]",
    panelText: "text-gray-200",
    border: "border-[#222222]",
    borderHover: "hover:border-white/20",
    borderFocus: "focus:border-white",
    textAccent: "text-white",
    bgAccent: "bg-white",
    bgAccentHover: "hover:bg-gray-200",
    bgAccentGlass: "bg-gray-900/40",
    borderAccentGlass: "border-gray-800/40",
    textAccentGlass: "text-white",
    pill: "bg-gray-950/60 border-gray-800/60 text-white",
    badge: "border-white/30 text-white bg-[#151515]",
    buttonActive: "bg-white text-black",
    buttonInactive: "text-gray-400 hover:text-gray-200 hover:bg-[#151515]",
    tabHover: "hover:bg-[#151515]",
    glow: "shadow-white/10 hover:shadow-white/20",
    dot: "bg-white",
    textMuted: "text-gray-500",
    terminalBg: "bg-black/30",
    terminalText: "text-white",
    editorBg: "bg-black/10",
    editorHeader: "bg-black/20",
    editorSelection: "selection:bg-gray-900/40 selection:text-white",
    isHybrid: false,
  },
};

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [files, setFiles] = useState<DesignFile[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string>("");
  const [editorContent, setEditorContent] = useState<string>("");
  const [runs, setRuns] = useState<PipelineRun[]>([]);
  const [activeRun, setActiveRun] = useState<PipelineRun | null>(null);
  const [session, setSession] = useState<ConsensusSession | null>(null);

  // Modal spec trigger
  const [showNewProjModal, setShowNewProjModal] = useState(false);
  const [newProjName, setNewProjName] = useState("");
  const [newProjSpec, setNewProjSpec] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");

  // RAG document query
  const [ragQuery, setRagQuery] = useState("");
  const [ragResults, setRagResults] = useState(TECH_DOCS);

  // Global Tab Navigation
  const [activeTab, setActiveTab] = useState<
    | "editor"
    | "agents"
    | "pipeline"
    | "sta"
    | "floorplan"
    | "gds"
    | "waveforms"
    | "providers"
  >("editor");

  // Pipeline logs status tracker
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([]);
  const [pipelineStatus, setPipelineStatus] = useState<string>("idle");

  // AI Status indicators
  const [aiStatus, setAiStatus] = useState<{
    hasServerKey: boolean;
    isQuotaExhausted: boolean;
    fallbackCount: number;
  }>({ hasServerKey: false, isQuotaExhausted: false, fallbackCount: 0 });

  const [customApiKey, setCustomApiKey] = useState<string>(
    () => localStorage.getItem("gemini_api_key") || "",
  );
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  // UI Customization Options
  const [theme, setTheme] = useState<keyof typeof THEME_STYLES>(() => {
    return (localStorage.getItem("asic_theme") as any) || "foundry";
  });
  const handleThemeChange = (newTheme: keyof typeof THEME_STYLES) => {
    setTheme(newTheme);
    localStorage.setItem("asic_theme", newTheme);
  };
  const [showLeftRail, setShowLeftRail] = useState(true);
  const [showRightRail, setShowRightRail] = useState(true);

  // Helper to get active theme styles
  const tStyle = THEME_STYLES[theme];

  // Toast notifications state
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const showToast = (
    message: string,
    type: "success" | "error" | "info" = "success",
  ) => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  };

  // Custom Confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    message: "",
    onConfirm: () => {},
  });

  const showConfirm = (message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const fetchAiStatus = async () => {
    try {
      const res = await fetch("/api/ai-status");
      const data = await res.json();
      setAiStatus(data);
    } catch (e) {
      console.error("Error fetching AI status:", e);
    }
  };

  // Load projects on startup
  useEffect(() => {
    fetchProjects();
    fetchAiStatus();
  }, []);

  // Fetch project details, files, and runs on project change
  useEffect(() => {
    if (!selectedProjectId) return;
    fetchProjectDetails(selectedProjectId);
    fetchProjectFiles(selectedProjectId);
    fetchProjectRuns(selectedProjectId);
  }, [selectedProjectId]);

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      setProjects(data);
      if (data.length > 0 && !selectedProjectId) {
        setSelectedProjectId(data[0].id);
      }
    } catch (e) {
      console.error("Error fetching projects:", e);
    }
  };

  const fetchProjectDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`);
      const data = await res.json();
      setProjects((prev) => prev.map((p) => (p.id === id ? data : p)));
    } catch (e) {
      console.error("Error fetching project details:", e);
    }
  };

  const fetchProjectFiles = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/files`);
      const data = await res.json();
      setFiles(data);
      if (data.length > 0) {
        // Default select RTL verilog file
        const rtl = data.find((f: any) => f.type === "rtl");
        const selected = rtl || data[0];
        setSelectedFileId(selected.id);
        setEditorContent(selected.content);
      } else {
        setSelectedFileId("");
        setEditorContent("");
      }
    } catch (e) {
      console.error("Error fetching project files:", e);
    }
  };

  const fetchProjectRuns = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/runs`);
      const data = await res.json();
      setRuns(data);
      if (data.length > 0) {
        setActiveRun(data[0]); // select latest run
        setPipelineLogs(data[0].logs);
        setPipelineStatus(data[0].status);
      } else {
        setActiveRun(null);
        setPipelineLogs([]);
        setPipelineStatus("idle");
      }
    } catch (e) {
      console.error("Error fetching project runs:", e);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjSpec) return;

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-key": localStorage.getItem("gemini_api_key") || "",
        },
        body: JSON.stringify({
          name: newProjName || "Custom ASIC core",
          spec: newProjSpec,
          description: newProjDesc || "Custom hardware specification.",
        }),
      });
      const data = await res.json();

      // Update projects list
      setProjects((prev) => [...prev, data]);
      setSelectedProjectId(data.id);
      setShowNewProjModal(false);
      setNewProjName("");
      setNewProjSpec("");
      setNewProjDesc("");

      // Navigate to editor tab and trigger AI agents debate
      setActiveTab("agents");
      handleTriggerConsensus(data.id);
    } catch (e) {
      console.error("Error creating project:", e);
    }
  };

  const handleDeleteProject = async (id: string) => {
    const action = async () => {
      try {
        await fetch(`/api/projects/${id}`, { method: "DELETE" });
        const remaining = projects.filter((p) => p.id !== id);
        setProjects(remaining);
        if (remaining.length > 0) {
          setSelectedProjectId(remaining[0].id);
        } else {
          setSelectedProjectId("");
          setFiles([]);
          setRuns([]);
        }
        showToast("Silicon project deleted successfully.", "info");
      } catch (e) {
        console.error("Error deleting project:", e);
        showToast("Failed to delete silicon project.", "error");
      }
    };

    showConfirm(
      "Are you sure you want to delete this silicon project? All RTL files and runs will be deleted.",
      action,
    );
  };

  const handleSaveFile = async (
    id: string = selectedFileId,
    content: string = editorContent,
    message: string = "Manual edit",
    author: "user" | "ai" | "manual" = "manual",
  ) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/files/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, message, author }),
      });
      const data = await res.json();
      setFiles((prev) => prev.map((f) => (f.id === id ? data : f)));
      if (id === selectedFileId) {
        setEditorContent(content);
      }
    } catch (e) {
      console.error("Error saving design file:", e);
    }
  };

  const handleFileClick = (file: DesignFile) => {
    setSelectedFileId(file.id);
    setEditorContent(file.content);
    setActiveTab("editor");
  };

  // Launch AI Agent consensus debate loop
  const handleTriggerConsensus = async (pId: string = selectedProjectId) => {
    if (!pId) return;
    setActiveTab("agents");
    setPipelineLogs([
      "[SYS] Booting ASIC requirements debate session...",
      "[SYS] Launching 9 specialized autonomous design agents...",
    ]);
    setPipelineStatus("running");

    // Subscribe to EventSource stream
    const ev = new EventSource(`/api/stream?projectId=${pId}`);
    ev.onmessage = (e) => {
      const data = JSON.parse(e.data);
      setPipelineLogs((prev) => [...prev, `[AI] ${data.message}`]);
    };

    try {
      const res = await fetch(`/api/projects/${pId}/consensus`, {
        method: "POST",
        headers: {
          "x-gemini-key": localStorage.getItem("gemini_api_key") || "",
        },
      });
      await res.json();

      // Delay fetch updates to let background debate settle
      setTimeout(() => {
        ev.close();
        fetchProjectFiles(pId);
        fetchProjectRuns(pId);
        fetchAiStatus();
      }, 7000);
    } catch (e) {
      console.error("Error conducting consensus:", e);
      ev.close();
    }
  };

  // Compile full RTL to GDSII synthesis pipeline
  const handleRunPipeline = async () => {
    if (!selectedProjectId) return;
    setActiveTab("pipeline");
    setPipelineLogs([
      "[SYS] Initiating physical tape-out pipeline...",
      "[SYS] Loading standard cells mapping libraries...",
    ]);
    setPipelineStatus("running");

    // Subscribe to EventSource stream for logs
    const ev = new EventSource(`/api/stream?projectId=${selectedProjectId}`);
    ev.onmessage = (e) => {
      const data = JSON.parse(e.data);
      setPipelineLogs((prev) => [...prev, data.message]);
    };

    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/pipeline`, {
        method: "POST",
      });
      const data = await res.json();

      // Background pipeline compiling
      const checkInterval = setInterval(async () => {
        const checkRes = await fetch(`/api/projects/${selectedProjectId}/runs`);
        const list = await checkRes.json();
        setRuns(list);
        if (list.length > 0 && list[0].status !== "running") {
          clearInterval(checkInterval);
          ev.close();
          setActiveRun(list[0]);
          setPipelineLogs(list[0].logs);
          setPipelineStatus(list[0].status);
          fetchProjectFiles(selectedProjectId); // reload netlist, GDS, LEF files
          setActiveTab("gds"); // jump directly to visual GDS layout viewer on completion!
        }
      }, 2500);
    } catch (e) {
      console.error("Error running pipeline:", e);
      ev.close();
    }
  };

  // Semantic search documentation
  const handleDocSearch = (query: string) => {
    setRagQuery(query);
    if (!query) {
      setRagResults(TECH_DOCS);
      return;
    }
    const filtered = TECH_DOCS.filter(
      (doc) =>
        doc.title.toLowerCase().includes(query.toLowerCase()) ||
        doc.keywords.toLowerCase().includes(query.toLowerCase()) ||
        doc.snippet.toLowerCase().includes(query.toLowerCase()),
    );
    setRagResults(filtered);
  };

  // Package layout, netlist, waveforms, DEF, LEF and download
  const handleDownloadPackage = () => {
    if (!selectedProjectId) return;
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (!proj) return;

    // Build virtual design workspace file tar list
    const fileList = files
      .map((f) => `=== FILE: ${f.name} ===\n\n${f.content}`)
      .join("\n\n\n");
    const reportList = activeRun
      ? `=== METRICS ===\n` +
        `Area: ${activeRun.areaReport?.totalAreaUm2} um2\n` +
        `Power: ${activeRun.powerReport?.totalPowerMw} mW\n` +
        `Max Freq: ${activeRun.timingReport?.maxFrequencyMHz} MHz\n` +
        `Setup Slack: ${activeRun.timingReport?.slack} ns\n\n` +
        `=== STATIC TIMING REPORT ===\n` +
        activeRun.timingReport?.criticalPath
          .map(
            (p) =>
              `  Gate: ${p.name} [${p.type}] | Pin: ${p.pin} | Incr: ${p.incr}ns | Path: ${p.path}ns`,
          )
          .join("\n")
      : "No synthesis run reports found.";

    const packageContent =
      `###########################################################\n` +
      `## GDSII SILICON TAPE-OUT MANUFACTURE DESIGN PACKAGE     ##\n` +
      `## Project: ${proj.name}                                   ##\n` +
      `## Technology Node: SkyWater sky130 standard cells PDK   ##\n` +
      `###########################################################\n\n` +
      `=== DESIGN SPECIFICATION ===\n${proj.spec}\n\n` +
      `${fileList}\n\n` +
      `=== PRODUCTION REPORTS ===\n\n${reportList}\n`;

    const blob = new Blob([packageContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${proj.name.toLowerCase().replace(/\s+/g, "_")}_silicon_package.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  // Stats indicators at first glance
  const stats = {
    slack: activeRun?.timingReport?.slack ?? 4.125,
    area: activeRun?.areaReport?.totalAreaUm2 ?? 10017.7,
    freq: activeRun?.timingReport?.maxFrequencyMHz ?? 142.8,
    power: activeRun?.powerReport?.totalPowerMw ?? 4.88,
    gates: activeRun?.areaReport?.gateCount ?? 78,
  };

  // Dynamic column layout calculations
  let centerColSpan = "xl:col-span-3";
  if (!showLeftRail && !showRightRail) {
    centerColSpan = "xl:col-span-5";
  } else if (!showLeftRail || !showRightRail) {
    centerColSpan = "xl:col-span-4";
  }

  return (
    <div
      className={`min-h-screen ${tStyle.bg} text-gray-200 flex flex-col font-sans ${tStyle.editorSelection} transition-colors duration-300 relative overflow-hidden`}
    >
      {/* Decorative High-Tech Background Mesh Grid Pattern Toggle */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none opacity-40" />
      <div
        className={`absolute top-0 left-1/4 w-96 h-96 rounded-full blur-[120px] pointer-events-none opacity-[0.03] transition-all duration-500 ${tStyle.bgAccent}`}
      />

      {/* Platform Header */}
      <header
        className={`${tStyle.headerBg} border-b ${tStyle.headerBorder} px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm transition-all duration-300 relative z-20`}
      >
        <div className="flex items-center gap-3">
          {/* Blue square with white 'A' */}
          <div className="bg-blue-600 text-white w-9 h-9 rounded-xl font-bold font-display flex items-center justify-center text-lg shadow-md">
            A
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-base font-extrabold font-display ${tStyle.headerText} tracking-tight`}
              >
                ASIC.ai
              </span>
              <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-[9px] font-bold font-display px-2 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-900/60">
                ACTIVE
              </span>
            </div>
            <p
              className={`text-[9px] font-bold font-display tracking-wider ${tStyle.headerSub} uppercase mt-1`}
            >
              Multi-Agent EDA Compilation Engine
            </p>
          </div>
        </div>

        {/* Status indicators (Pills matching screenshot) */}
        <div className="hidden lg:flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-1 bg-slate-50 dark:bg-[#101c18] border ${tStyle.border} rounded-full text-[11px] font-semibold text-slate-700 dark:text-emerald-400`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              Yosys:{" "}
              <strong className="font-bold text-slate-800 dark:text-gray-100">
                READY
              </strong>
            </span>
          </div>
          <div
            className={`flex items-center gap-2 px-3 py-1 bg-slate-50 dark:bg-[#101c18] border ${tStyle.border} rounded-full text-[11px] font-semibold text-slate-700 dark:text-emerald-400`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              OpenROAD:{" "}
              <strong className="font-bold text-slate-800 dark:text-gray-100">
                READY
              </strong>
            </span>
          </div>
          <div
            className={`flex items-center gap-2 px-3 py-1 bg-slate-50 dark:bg-[#101a1c] border ${tStyle.border} rounded-full text-[11px] font-semibold text-slate-700 dark:text-cyan-400`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <span>
              Sky130:{" "}
              <strong className="font-bold text-slate-800 dark:text-gray-100">
                ONLINE
              </strong>
            </span>
          </div>
        </div>

        {/* Project Selector & API Settings */}
        <div className="flex items-center flex-wrap gap-2.5 w-full md:w-auto justify-end">
          {/* Collapsible Rails Toggles */}
          <div
            className={`flex items-center bg-slate-100 dark:bg-black/30 border ${tStyle.border} rounded-lg p-0.5 transition-colors`}
          >
            <button
              onClick={() => setShowLeftRail(!showLeftRail)}
              className={`p-1.5 rounded-md transition ${showLeftRail ? `${tStyle.textAccent} ${tStyle.badge}` : "text-slate-500 dark:text-gray-500 hover:text-slate-800 dark:hover:text-gray-300"}`}
              title="Toggle Left Constraints Panel"
            >
              <Layout size={14} />
            </button>
            <div className={`w-px h-3 ${tStyle.border}`} />
            <button
              onClick={() => setShowRightRail(!showRightRail)}
              className={`p-1.5 rounded-md transition ${showRightRail ? `${tStyle.textAccent} ${tStyle.badge}` : "text-slate-500 dark:text-gray-500 hover:text-slate-800 dark:hover:text-gray-300"}`}
              title="Toggle Right RAG docs Panel"
            >
              <BookOpen size={14} />
            </button>
          </div>

          <div className={`h-4 w-px ${tStyle.border} hidden sm:block`} />

          {/* Gemini API Key Config */}
          <button
            onClick={() => setShowKeyConfig(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-display border transition ${
              customApiKey
                ? `${tStyle.bgAccentGlass} ${tStyle.borderAccentGlass} ${tStyle.textAccent}`
                : `bg-slate-50 dark:bg-black/40 ${tStyle.border} text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-gray-200 ${tStyle.borderHover}`
            }`}
            title="Configure Custom Gemini API Key"
          >
            <Sparkles size={13} />
            <span>{customApiKey ? "Custom Key Active" : "Set API Key"}</span>
          </button>

          <div className={`h-4 w-px ${tStyle.border} hidden sm:block`} />

          {/* Theme Switcher select dropdown */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-black/30 border ${tStyle.border} rounded-lg text-xs font-bold font-display text-slate-700 dark:text-gray-300 transition-colors`}
          >
            <Palette size={13} className={tStyle.textAccent} />
            <select
              value={theme}
              onChange={(e) => handleThemeChange(e.target.value as any)}
              className="bg-transparent border-none text-xs font-bold text-slate-700 dark:text-gray-200 focus:outline-none cursor-pointer"
            >
              <option value="foundry" className="bg-[#0b1210] text-gray-200">
                Foundry (Blue)
              </option>
              <option value="emerald" className="bg-[#0b1210] text-gray-200">
                Emerald (Green)
              </option>
              <option value="frost" className="bg-[#0b1210] text-gray-200">
                Frost (Cyan)
              </option>
              <option value="amber" className="bg-[#0b1210] text-gray-200">
                Amber (Orange)
              </option>
              <option value="cyber" className="bg-[#0b1210] text-gray-200">
                Cyber (Fuchsia)
              </option>
              <option value="mono" className="bg-[#0b1210] text-gray-200">
                Mono (White)
              </option>
            </select>
          </div>

          <div className={`h-4 w-px ${tStyle.border} hidden sm:block`} />
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-[#0c1427]/50 border ${tStyle.border} rounded-lg text-xs font-bold font-display text-slate-700 dark:text-gray-300`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            <span>Lead ASIC Engineer</span>
          </div>

          {/* Exiting Session Trigger Button */}
          <button
            onClick={() =>
              showToast("Exiting ASIC compiler workspace...", "info")
            }
            className={`p-2 bg-slate-50 dark:bg-black/20 border ${tStyle.border} text-slate-400 hover:text-red-500 rounded-lg transition`}
            title="Exit Session"
          >
            <Plus size={14} className="rotate-45" />
          </button>
        </div>
      </header>

      {/* Main Core Dashboard Layout */}
      <main className="flex-1 grid grid-cols-1 xl:grid-cols-5 p-5 gap-5 overflow-hidden relative z-10">
        {/* Left Workspace Rail Panel (Project Selector & Constraints Sidebar) */}
        {showLeftRail && (
          <div
            className={`xl:col-span-1 ${tStyle.sidebarBg} border ${tStyle.sidebarBorder} rounded-xl p-4 flex flex-col justify-between h-full shadow-lg animate-slide-in relative overflow-hidden`}
          >
            <div className="flex-1 flex flex-col overflow-hidden space-y-4">
              {/* Sidebar Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
                <span className="text-xs font-extrabold font-display text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Folder size={14} className={tStyle.textAccent} />
                  <span>ASIC Projects</span>
                </span>

                <button
                  onClick={() => setShowNewProjModal(true)}
                  className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold font-display bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition shadow-md shadow-blue-500/10"
                >
                  <Plus size={11} />
                  <span>New Block</span>
                </button>
              </div>

              {/* Projects List with custom scrolling */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 scrollbar-none max-h-[180px] border-b border-white/5 pb-2">
                {projects.map((proj) => {
                  const isSelected = proj.id === selectedProjectId;
                  return (
                    <div
                      key={proj.id}
                      onClick={() => setSelectedProjectId(proj.id)}
                      className={`group cursor-pointer p-2.5 rounded-lg border transition-all duration-150 ${
                        isSelected
                          ? "bg-[#142042] border-blue-500/40 text-white"
                          : "bg-[#0f1832]/60 border-white/5 text-gray-400 hover:bg-[#142042]/50 hover:border-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h3
                          className={`text-[11px] font-bold font-display truncate ${isSelected ? "text-white" : "text-gray-200 group-hover:text-blue-400"}`}
                        >
                          {proj.name}
                        </h3>
                        <span
                          className={`px-1 py-0.5 rounded text-[7px] font-bold uppercase ${
                            isSelected
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : "bg-gray-800 text-gray-400 border border-gray-700"
                          }`}
                        >
                          ACTIVE
                        </span>
                      </div>
                      <p className="text-[9px] text-gray-400 font-sans mt-1 leading-relaxed line-clamp-1">
                        {proj.description ||
                          "Custom hardware design constraint."}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Spec details & PDK information */}
              {selectedProject && (
                <div className="space-y-3 flex-1 overflow-y-auto scrollbar-none">
                  {/* Dynamic Constraints Card */}
                  <div className="bg-black/35 border border-white/5 rounded-lg p-3 text-[10px] font-mono text-gray-400 space-y-2">
                    <p className="text-[10px] font-bold font-display text-gray-300 border-b border-white/5 pb-1">
                      CONSTRAINTS (
                      {selectedProject.requirements?.constraints
                        .technologyNode || "sky130"}
                      )
                    </p>
                    <div className="grid grid-cols-2 gap-2 mt-1.5">
                      <div className="bg-white/5 p-1.5 rounded">
                        <p className="text-[8px] text-gray-500">TARGET FREQ</p>
                        <p className={`text-xs font-bold ${tStyle.textAccent}`}>
                          {selectedProject.requirements?.constraints
                            .targetFrequencyMHz || 50}{" "}
                          MHz
                        </p>
                      </div>
                      <div className="bg-white/5 p-1.5 rounded">
                        <p className="text-[8px] text-gray-500">MAX AREA</p>
                        <p className={`text-xs font-bold ${tStyle.textAccent}`}>
                          {selectedProject.requirements?.constraints
                            .maxAreaUm2 || 12000}{" "}
                          um²
                        </p>
                      </div>
                      <div className="bg-white/5 p-1.5 rounded">
                        <p className="text-[8px] text-gray-500">POWER BOUND</p>
                        <p className={`text-xs font-bold ${tStyle.textAccent}`}>
                          {selectedProject.requirements?.constraints
                            .maxPowerMw || 5.5}{" "}
                          mW
                        </p>
                      </div>
                      <div className="bg-white/5 p-1.5 rounded">
                        <p className="text-[8px] text-gray-500">PDK NODE</p>
                        <p
                          className={`text-xs font-bold ${tStyle.textAccent} uppercase`}
                        >
                          {selectedProject.requirements?.constraints
                            .technologyNode || "sky130"}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteProject(selectedProject.id)}
                      className="text-[9px] text-red-400/80 hover:text-red-400 transition block font-mono underline mt-1"
                    >
                      Delete Silicon Project
                    </button>
                  </div>

                  {/* Design File Explorer */}
                  <div className="bg-black/20 border border-white/5 rounded-lg p-2.5">
                    <p className="text-[10px] font-bold font-display text-gray-300 mb-1.5 flex items-center justify-between">
                      <span>FILE SYSTEM</span>
                      <span className="text-[8px] text-gray-500 uppercase">
                        {files.length} Modules
                      </span>
                    </p>
                    <div className="space-y-1 max-h-32 overflow-y-auto scrollbar-none">
                      {files.map((f) => {
                        const isSelected = selectedFileId === f.id;
                        return (
                          <button
                            key={f.id}
                            onClick={() => handleFileClick(f)}
                            className={`flex items-center w-full justify-between p-1.5 rounded text-[10px] font-mono transition text-left border ${
                              isSelected
                                ? `bg-[#142042] border-blue-500/20 ${tStyle.textAccent}`
                                : `bg-[#0f1832]/30 border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5`
                            }`}
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <FileText
                                size={11}
                                className={
                                  isSelected
                                    ? tStyle.textAccent
                                    : "text-gray-500"
                                }
                              />
                              <span className="truncate">{f.name}</span>
                            </div>
                            <span className="text-[8px] text-gray-600 font-bold uppercase shrink-0 scale-90">
                              {f.type}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action triggers */}
            <div className="space-y-2 pt-3 border-t border-white/10 shrink-0">
              <button
                onClick={() => handleTriggerConsensus()}
                className={`w-full flex items-center justify-center gap-2 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-black/30 dark:hover:bg-white/5 border ${tStyle.border} ${tStyle.textAccent} text-[11px] font-bold rounded-lg shadow-md transition duration-150`}
              >
                <MessageSquare size={13} />
                <span>RTL Synthesis Chat</span>
              </button>

              <button
                onClick={handleRunPipeline}
                className={`w-full flex items-center justify-center gap-2 py-2.5 ${tStyle.bgAccent} ${tStyle.bgAccentHover} text-white dark:text-black text-[11px] font-extrabold rounded-lg shadow-md ${tStyle.glow} transition duration-150`}
              >
                <Play size={13} className="fill-current" />
                <span>Run GDSII Tape-Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Central Workspace Tabbed Panel */}
        <div
          className={`${centerColSpan} flex flex-col gap-4 transition-all duration-300`}
        >
          {aiStatus.isQuotaExhausted && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3 text-amber-200 animate-fade-in shadow-lg">
              <AlertCircle
                className="text-amber-400 shrink-0 mt-0.5"
                size={16}
              />
              <div className="flex-1 space-y-1">
                <h4 className="text-xs font-bold font-display uppercase tracking-wider text-amber-300">
                  Shared Gemini API Quota Limit Exceeded
                </h4>
                <p className="text-[11px] leading-relaxed text-gray-300">
                  The shared server-side key has reached its daily/rate quota
                  limit (<strong>429 Resource Exhausted</strong>). To ensure
                  uninterrupted high-speed AI assistance, please configure your
                  own personal <strong>Gemini API Key</strong> in the settings.
                </p>
                <div className="flex items-center gap-2.5 pt-1.5">
                  <button
                    onClick={() => setShowKeyConfig(true)}
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-extrabold rounded-md shadow transition cursor-pointer"
                  >
                    Set My API Key
                  </button>
                  <button
                    onClick={() =>
                      setAiStatus((prev) => ({
                        ...prev,
                        isQuotaExhausted: false,
                      }))
                    }
                    className="text-[10px] text-gray-400 hover:text-gray-200 underline font-mono cursor-pointer"
                  >
                    Dismiss Notice
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sub-tab Navigation */}
          <div
            className={`${tStyle.panelBg} border ${tStyle.border} rounded-xl p-1 flex items-center justify-between shadow-md transition-colors`}
          >
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
              {[
                { id: "editor", label: "RTL Editor" },
                { id: "agents", label: "Agents Debate" },
                { id: "pipeline", label: "Tape-Out Console" },
                { id: "sta", label: "STA Timing" },
                { id: "floorplan", label: "Power & Floorplan" },
                { id: "gds", label: "Physical GDS" },
                { id: "waveforms", label: "Simulation Waveforms" },
                { id: "providers", label: "AI Providers" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(t.id as any);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-display transition shrink-0 whitespace-nowrap ${
                    activeTab === t.id
                      ? `${tStyle.bgAccent} text-black shadow-md`
                      : `text-gray-400 hover:text-gray-200 ${tStyle.buttonInactive}`
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleDownloadPackage}
              className={`flex items-center gap-1.5 px-3 py-1.5 bg-black/40 ${tStyle.border} border rounded-lg text-xs font-bold font-display ${tStyle.textAccent} hover:bg-white/5 transition`}
            >
              <Download size={13} />
              <span className="hidden sm:inline">Silicon Package</span>
            </button>
          </div>

          {/* Core Tab Canvas Panels */}
          <div
            className={`flex-1 bg-black/40 border ${tStyle.border} rounded-xl overflow-hidden shadow-2xl relative min-h-[480px] transition-all`}
          >
            {activeTab === "editor" && (
              <ASICWorkbench
                projectId={selectedProjectId}
                files={files}
                selectedFileId={selectedFileId}
                setSelectedFileId={setSelectedFileId}
                editorContent={editorContent}
                setEditorContent={setEditorContent}
                onSave={handleSaveFile}
                theme={theme}
                tStyle={tStyle}
                fetchProjectFiles={fetchProjectFiles}
                showToast={showToast}
                showConfirm={showConfirm}
              />
            )}

            {activeTab === "agents" && (
              <AgentDiscussion
                messages={
                  activeRun?.logs.map((log, i) => {
                    // Convert simple run logs into beautiful chat messages for debate
                    let agent: any = "rtl";
                    if (log.includes("[SYS]")) agent = "consensus";
                    else if (log.includes("timing")) agent = "timing";
                    else if (log.includes("power")) agent = "power";
                    else if (log.includes("density") || log.includes("spacing"))
                      agent = "physical";
                    else if (
                      log.includes("Synthesizing") ||
                      log.includes("Verilog")
                    )
                      agent = "rtl";
                    else if (
                      log.includes("simulation") ||
                      log.includes("testbench")
                    )
                      agent = "verification";

                    return {
                      id: `sess-${i}`,
                      agent,
                      role: agent === "consensus" ? "system" : "assistant",
                      content: log.replace(/\[\w+\]/, "").trim(),
                      timestamp: new Date().toISOString(),
                    };
                  }) || []
                }
              />
            )}

            {activeTab === "pipeline" && (
              <PipelineMonitor
                steps={activeRun?.steps}
                logs={pipelineLogs}
                status={pipelineStatus}
              />
            )}

            {activeTab === "sta" && (
              <TimingPathViewer
                timing={activeRun?.timingReport}
                targetFreqMHz={
                  selectedProject?.requirements?.constraints.targetFrequencyMHz
                }
              />
            )}

            {activeTab === "floorplan" && (
              <FloorplanViewer
                projectId={selectedProjectId}
                area={activeRun?.areaReport}
                drcLvs={activeRun?.drcLvsReport}
                name={selectedProject?.name}
              />
            )}

            {activeTab === "gds" && (
              <GDSViewer
                projectId={selectedProjectId}
                layout={(() => {
                  const file = files.find((f) => f.type === "gds");
                  if (!file || !file.content)
                    return activeRun?.drcLvsReport ? undefined : undefined;
                  try {
                    return JSON.parse(file.content);
                  } catch (e) {
                    console.error("Failed to parse GDS content:", e);
                    return undefined;
                  }
                })()}
                criticalPathNames={
                  activeRun?.timingReport?.criticalPath?.map((p) => p.name) ||
                  []
                }
              />
            )}

            {activeTab === "waveforms" && (
              <WaveformViewer
                signals={EDAEngine.simulateDesign(editorContent).signals}
                duration={600}
              />
            )}

            {activeTab === "providers" && (
              <AIProvidersPanel
                theme={theme}
                tStyle={tStyle}
                showToast={showToast}
              />
            )}
          </div>

          {/* Quick-Glance metrics widgets underneath tabs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div
              className={`${tStyle.panelBg} border ${tStyle.border} p-3 rounded-xl transition-all duration-300`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-gray-500 font-bold tracking-wider uppercase font-display">
                  Timing Slack
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${stats.slack >= 0 ? tStyle.dot : "bg-red-500 animate-ping"}`}
                />
              </div>
              <span
                className={`text-base font-bold font-mono block ${stats.slack >= 0 ? tStyle.textAccent : "text-red-400"}`}
              >
                {stats.slack >= 0 ? "+" : ""}
                {stats.slack.toFixed(3)} ns
              </span>
            </div>

            <div
              className={`${tStyle.panelBg} border ${tStyle.border} p-3 rounded-xl transition-all duration-300`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-gray-500 font-bold tracking-wider uppercase font-display">
                  Silicon Area
                </span>
                <Cpu size={14} className="text-gray-600" />
              </div>
              <span className="text-base font-bold font-mono text-gray-200 block">
                {stats.area.toLocaleString()} um²
              </span>
            </div>

            <div
              className={`${tStyle.panelBg} border ${tStyle.border} p-3 rounded-xl transition-all duration-300`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-gray-500 font-bold tracking-wider uppercase font-display">
                  Frequency Fmax
                </span>
                <Clock size={14} className="text-gray-600" />
              </div>
              <span
                className={`text-base font-bold font-mono ${tStyle.textAccent} block`}
              >
                {stats.freq} MHz
              </span>
            </div>

            <div
              className={`${tStyle.panelBg} border ${tStyle.border} p-3 rounded-xl transition-all duration-300`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-gray-500 font-bold tracking-wider uppercase font-display">
                  Dissipation
                </span>
                <Zap size={14} className="text-gray-600" />
              </div>
              <span className="text-base font-bold font-mono text-yellow-400 block">
                {stats.power.toFixed(2)} mW
              </span>
            </div>
          </div>
        </div>

        {/* Right Sidebar Rail Panel (RAG Technical Docs) */}
        {showRightRail && (
          <div
            className={`xl:col-span-1 ${tStyle.panelBg} border ${tStyle.border} rounded-xl p-4 flex flex-col overflow-hidden h-full max-h-[640px] transition-all duration-300 animate-slide-in`}
          >
            <div className={`border-b ${tStyle.border} pb-3 mb-3`}>
              <h2 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <BookOpen size={14} className={tStyle.textAccent} />
                <span>Silicon RAG Explorer</span>
              </h2>

              {/* Search Box */}
              <div className="relative">
                <Search
                  className="absolute left-2.5 top-2.5 text-gray-600"
                  size={13}
                />
                <input
                  type="text"
                  placeholder="Query PDK manuals..."
                  value={ragQuery}
                  onChange={(e) => handleDocSearch(e.target.value)}
                  className={`w-full bg-black/50 border ${tStyle.border} text-gray-300 placeholder-gray-600 text-[10px] font-mono pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:${tStyle.borderFocus} transition`}
                />
              </div>
            </div>

            {/* RAG Snippets list */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 custom-scroll">
              {ragResults.length > 0 ? (
                ragResults.map((doc, idx) => (
                  <div
                    key={idx}
                    className={`bg-black/20 border ${tStyle.border} rounded-xl p-3 space-y-1.5 ${tStyle.borderHover} transition group`}
                  >
                    <h4
                      className={`text-[10px] font-bold font-display text-gray-200 group-hover:${tStyle.textAccent} transition leading-tight`}
                    >
                      {doc.title}
                    </h4>
                    <p className="text-[9px] text-gray-500 font-sans leading-relaxed">
                      {doc.snippet}
                    </p>
                    <span
                      className={`text-[8px] font-mono text-gray-600 uppercase bg-black/40 px-1.5 py-0.5 rounded border ${tStyle.border}`}
                    >
                      SKY130 PDK REFERENCE
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-[10px] text-gray-600 py-12">
                  No matching PDK documentation fragments found.
                </p>
              )}
            </div>
          </div>
        )}
      </main>

      {/* New Project Specification Input Modal Dialog */}
      {showNewProjModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b1210] border border-[#1e342f] rounded-2xl p-6 w-full max-w-lg shadow-2xl relative">
            <h2 className="text-md font-bold font-display text-gray-100 border-b border-[#142622] pb-3 mb-4">
              Create New ASIC Hardware Core
            </h2>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold font-display text-gray-400 uppercase block mb-1.5">
                  ASIC Core Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RV32I Processor Core, AXI DMA Bridge"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  className="w-full bg-[#050707] border border-[#1d332f] text-gray-200 text-xs font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold font-display text-gray-400 uppercase block mb-1.5">
                  Short Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. High speed Wishbone bus master logic design"
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  className="w-full bg-[#050707] border border-[#1d332f] text-gray-200 text-xs font-sans px-3 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold font-display text-gray-400 uppercase block mb-1.5">
                  Natural Language Hardware Specification
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="e.g. An I2C master peripheral interface with clock division registers, 16-byte internal TX/RX fifo, compliant with Motorola SPI, clocked at 50MHz on Sky130 technology rules..."
                  value={newProjSpec}
                  onChange={(e) => setNewProjSpec(e.target.value)}
                  className="w-full bg-[#050707] border border-[#1d332f] text-gray-200 text-xs font-mono p-3 rounded-lg focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#142622]">
                <button
                  type="button"
                  onClick={() => setShowNewProjModal(false)}
                  className="px-4 py-2 bg-transparent hover:bg-white/5 border border-transparent rounded-lg text-xs font-bold text-gray-400 hover:text-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold rounded-lg shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/25 transition"
                >
                  Synthesize Core Spec
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* API Key Configuration Modal Dialog */}
      {showKeyConfig && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#0b1210] border border-[#1e342f] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h2 className="text-md font-bold font-display text-gray-100 border-b border-[#142622] pb-3 mb-4 flex items-center gap-2">
              <Sparkles size={18} className="text-emerald-400" />
              <span>Configure Gemini API Key</span>
            </h2>

            <div className="space-y-4 text-xs">
              <p className="text-gray-400 leading-relaxed">
                This platform utilizes the **Gemini 3.5 Flash** model to
                synthesize synthesizable RTL. Under high usage, the server's
                shared free tier keys might hit Google's daily or rate-based
                limits (**429 Resource Exhausted**).
              </p>

              <p className="text-gray-400 leading-relaxed">
                To secure a private dedicated quota, paste your personal
                **Gemini API Key** below. It will be saved in your browser's
                local storage and transmitted securely via request headers.
              </p>

              <div className="bg-[#050707] border border-[#142622] rounded-xl p-3.5 space-y-2">
                <div className="flex justify-between text-[10px] uppercase font-mono text-gray-500">
                  <span>Current Server Status:</span>
                  <span
                    className={
                      aiStatus.isQuotaExhausted
                        ? "text-amber-400 font-bold"
                        : "text-emerald-400 font-bold"
                    }
                  >
                    {aiStatus.isQuotaExhausted ? "Rate Limited" : "Online"}
                  </span>
                </div>
                <div className="flex justify-between text-[10px] uppercase font-mono text-gray-500">
                  <span>Fallback Emulator Activations:</span>
                  <span className="text-gray-300">
                    {aiStatus.fallbackCount} runs
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold font-display text-gray-400 uppercase block mb-1.5">
                  Your Gemini API Key
                </label>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={customApiKey}
                  onChange={(e) => setCustomApiKey(e.target.value)}
                  className="w-full bg-[#050707] border border-[#1d332f] text-gray-200 text-xs font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-[#142622] gap-2">
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("gemini_api_key");
                    setCustomApiKey("");
                    fetchAiStatus();
                    showToast(
                      "Custom API Key cleared. Reverted to shared server key.",
                      "info",
                    );
                  }}
                  className="text-[10px] text-red-400 hover:text-red-300 font-mono underline"
                >
                  Clear Key
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowKeyConfig(false)}
                    className="px-3 py-1.5 bg-transparent hover:bg-white/5 border border-transparent rounded-lg text-xs font-bold text-gray-400 hover:text-gray-200 transition"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (customApiKey.trim()) {
                        localStorage.setItem(
                          "gemini_api_key",
                          customApiKey.trim(),
                        );
                        fetchAiStatus();
                        showToast(
                          "Custom Gemini API Key saved successfully!",
                          "success",
                        );
                        setShowKeyConfig(false);
                      } else {
                        showToast(
                          "Please enter a valid key or click Clear Key.",
                          "error",
                        );
                      }
                    }}
                    className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold rounded-lg shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/25 transition text-xs"
                  >
                    Save Key
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Toast Notification Overlay */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-bounce-short">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl bg-black/90 backdrop-blur-md ${
              toast.type === "success"
                ? "border-emerald-500/30 text-emerald-400"
                : toast.type === "error"
                  ? "border-red-500/30 text-red-400"
                  : "border-blue-500/30 text-blue-400"
            }`}
          >
            {toast.type === "success" && (
              <CheckCircle size={15} className="shrink-0" />
            )}
            {toast.type === "error" && (
              <AlertCircle size={15} className="shrink-0" />
            )}
            {toast.type === "info" && <Info size={15} className="shrink-0" />}
            <span className="text-xs font-mono font-medium">
              {toast.message}
            </span>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal Overlay */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1214] border border-[#1e3238] rounded-xl p-5 w-full max-w-sm shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-500 animate-pulse">
                <AlertTriangle size={18} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wide">
                  Are you sure?
                </h3>
                <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() =>
                  setConfirmModal((prev) => ({ ...prev, isOpen: false }))
                }
                className="px-3 py-1.5 bg-transparent hover:bg-white/5 text-gray-400 hover:text-gray-200 text-[11px] font-bold rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold rounded-lg transition shadow-lg shadow-red-600/15"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
