export type FileType = 'rtl' | 'tb' | 'sdc' | 'lef' | 'def' | 'gds' | 'netlist' | 'doc' | 'config' | 'assertions';

export interface FileRevision {
  id: string;
  content: string;
  message: string;
  timestamp: string;
  author: 'user' | 'ai' | 'manual';
}

export interface DesignFile {
  id: string;
  projectId: string;
  name: string;
  content: string;
  type: FileType;
  updatedAt: string;
  revisions?: FileRevision[];
}

export interface Requirements {
  modules: string[];
  interfaces: string[];
  constraints: {
    targetFrequencyMHz: number;
    maxAreaUm2: number;
    maxPowerMw: number;
    technologyNode: string; // e.g. "sky130"
  };
  standards: string[];
}

export interface ArchitecturePlan {
  blocks: { name: string; description: string; inputs: string[]; outputs: string[] }[];
  datapathWidth: number;
  fsmStates?: string[];
  clockGating: boolean;
  powerDomains: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  spec: string; // Natural language spec
  requirements?: Requirements;
  architecture?: ArchitecturePlan;
}

export interface GateDelay {
  name: string;
  type: string;
  pin: string;
  incr: number; // incremental delay in ns
  path: number; // accumulated delay in ns
  slack: number;
  dir: 'r' | 'f'; // rise or fall
}

export interface TimingReport {
  slack: number; // in ns
  maxFrequencyMHz: number;
  criticalPath: GateDelay[];
  violations: string[];
}

export interface PowerBreakdown {
  clocks: number;
  combinational: number;
  sequential: number;
  leakage: number;
}

export interface PowerReport {
  dynamicPowerMw: number;
  leakagePowerMw: number;
  totalPowerMw: number;
  breakdown: PowerBreakdown;
  violations: string[];
}

export interface AreaReport {
  gateAreaUm2: number;
  routingAreaUm2: number;
  totalAreaUm2: number;
  utilizationPercent: number;
  gateCount: number;
}

export interface DrcError {
  id: string;
  type: string; // e.g. "Width", "Spacing", "Overlap"
  layer: string; // e.g. "met1", "poly", "licon"
  description: string;
  coordinates: { x: number; y: number; w: number; h: number };
}

export interface DrcLvsReport {
  drcErrors: DrcError[];
  lvsClean: boolean;
  mismatches: string[];
}

export interface PipelineStep {
  id: string;
  name: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  durationMs?: number;
  progress: number; // 0 to 100
  message?: string;
}

export interface PipelineRun {
  id: string;
  projectId: string;
  status: 'running' | 'completed' | 'failed' | 'idle';
  steps: PipelineStep[];
  timingReport?: TimingReport;
  powerReport?: PowerReport;
  areaReport?: AreaReport;
  drcLvsReport?: DrcLvsReport;
  createdAt: string;
  logs: string[];
}

export interface AgentMessage {
  id: string;
  agent: 'requirements' | 'architect' | 'rtl' | 'verification' | 'timing' | 'power' | 'physical' | 'optimization' | 'consensus';
  role: 'user' | 'assistant' | 'system' | 'critique';
  content: string;
  timestamp: string;
}

export interface ConsensusSession {
  id: string;
  projectId: string;
  status: 'debating' | 'converged' | 'failed';
  messages: AgentMessage[];
  currentRTL: string;
  currentTestbench: string;
  iteration: number;
}

export interface WaveformSignal {
  name: string;
  type: 'wire' | 'reg' | 'bus';
  width: number;
  values: { time: number; value: string | number }[];
}

export interface SimulationTrace {
  signals: WaveformSignal[];
  duration: number; // Total clock cycles or time units
  assertions: { name: string; status: 'passed' | 'failed'; message: string }[];
}

export interface AIProvider {
  id: string; // e.g. 'gemini', 'openai', 'anthropic', 'openrouter', 'ollama', 'lmstudio'
  name: string;
  apiKey?: string;
  baseUrl?: string;
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  streaming: boolean;
  timeout: number;
  enabled: boolean;
}

export interface DatabaseState {
  projects: Project[];
  files: DesignFile[];
  runs: PipelineRun[];
  sessions: ConsensusSession[];
  providers?: AIProvider[];
  activeProviderId?: string;
}
