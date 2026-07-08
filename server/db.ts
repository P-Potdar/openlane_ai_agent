import * as fs from 'fs';
import * as path from 'path';
import { DatabaseState, Project, DesignFile, PipelineRun, ConsensusSession, AIProvider } from '../src/types';

const DB_FILE = path.join(process.cwd(), 'db.json');

// High-fidelity seed designs
const SEED_UART_RTL = `// APB UART Controller - Manufacturable Silicon Core
module apb_uart (
    input  wire        pclk,
    input  wire        presetn,
    input  wire [31:0] paddr,
    input  wire        psel,
    input  wire        penable,
    input  wire        pwrite,
    input  wire [31:0] pwdata,
    output reg  [31:0] prdata,
    output reg         pready,
    output reg         pslverr,
    
    // UART Physical IO
    output reg         tx,
    input  wire        rx,
    output reg         tx_interrupt,
    output reg         rx_interrupt
);

    // Register offsets
    localparam REG_TX_DATA = 2'b00;
    localparam REG_RX_DATA = 2'b01;
    localparam REG_CTRL    = 2'b10;
    localparam REG_STATUS  = 2'b11;

    // Registers
    reg [7:0] tx_reg;
    reg [7:0] rx_reg;
    reg [7:0] ctrl_reg; // [0]: TX EN, [1]: RX EN, [2]: TX INT EN, [3]: RX INT EN
    reg [7:0] status_reg; // [0]: TX BUSY, [1]: RX READY, [2]: TX INT, [3]: RX INT

    // Internal Baudrate generator (Clocks per bit = CTRL * 16)
    reg [15:0] baud_counter;
    wire baud_tick = (baud_counter == 16'd10); // Simulated short baud tick for fast sims

    // TX state machine
    reg [3:0] tx_state;
    reg [2:0] tx_bit_cnt;
    reg [7:0] tx_shift;

    always @(posedge pclk or negedge presetn) begin
        if (!presetn) begin
            baud_counter <= 16'd0;
        end else begin
            if (ctrl_reg[0] || ctrl_reg[1]) begin
                if (baud_counter == 16'd10)
                    baud_counter <= 16'd0;
                else
                    baud_counter <= baud_counter + 1'b1;
            end else begin
                baud_counter <= 16'd0;
            end
        end
    end

    // Transmit controller
    always @(posedge pclk or negedge presetn) begin
        if (!presetn) begin
            tx <= 1'b1;
            tx_state <= 4'd0;
            tx_bit_cnt <= 3'd0;
            tx_shift <= 8'd0;
            status_reg[0] <= 1'b0;
            status_reg[2] <= 1'b0;
            tx_interrupt <= 1'b0;
        end else begin
            // TX interrupt clear on control register reset
            tx_interrupt <= status_reg[2] && ctrl_reg[2];

            case (tx_state)
                4'd0: begin // Idle
                    tx <= 1'b1;
                    if (psel && penable && pwrite && (paddr[3:2] == REG_TX_DATA)) begin
                        tx_shift <= pwdata[7:0];
                        status_reg[0] <= 1'b1; // TX Busy
                        tx_state <= 4'd1; // Start bit
                    end
                end
                4'd1: begin // Start Bit
                    if (baud_tick) begin
                        tx <= 1'b0; // start bit = low
                        tx_bit_cnt <= 3'd0;
                        tx_state <= 4'd2;
                    end
                end
                4'd2: begin // Data Bits
                    if (baud_tick) begin
                        tx <= tx_shift[0];
                        tx_shift <= {1'b0, tx_shift[7:1]};
                        if (tx_bit_cnt == 3'd7) begin
                            tx_state <= 4'd3; // Stop bit
                        end else begin
                            tx_bit_cnt <= tx_bit_cnt + 1'b1;
                        end
                    end
                end
                4'd3: begin // Stop Bit
                    if (baud_tick) begin
                        tx <= 1'b1; // stop bit = high
                        status_reg[0] <= 1'b0; // TX complete
                        status_reg[2] <= 1'b1; // TX Interrupt raised
                        tx_state <= 4'd0;
                    end
                end
            endcase
        end
    end

    // APB Bus interface
    always @(posedge pclk or negedge presetn) begin
        if (!presetn) begin
            prdata <= 32'd0;
            pready <= 1'b0;
            pslverr <= 1'b0;
            ctrl_reg <= 8'd0;
            status_reg[1] <= 1'b0;
            status_reg[3] <= 1'b0;
            rx_interrupt <= 1'b0;
        end else begin
            pready <= psel && penable;
            pslverr <= 1'b0;
            
            if (psel && penable) begin
                if (pwrite) begin
                    case (paddr[3:2])
                        REG_TX_DATA: begin
                            // handled in TX logic
                        end
                        REG_CTRL: begin
                            ctrl_reg <= pwdata[7:0];
                        end
                        REG_STATUS: begin
                            status_reg[3] <= status_reg[3] & ~pwdata[3]; // Clear rx interrupt
                        end
                    endcase
                end else begin
                    case (paddr[3:2])
                        REG_TX_DATA: prdata <= 32'd0;
                        REG_RX_DATA: begin
                            prdata <= {24'd0, rx_reg};
                            status_reg[1] <= 1'b0; // Clear RX Ready
                        end
                        REG_CTRL:    prdata <= {24'd0, ctrl_reg};
                        REG_STATUS:  prdata <= {24'd0, status_reg};
                        default:     prdata <= 32'd0;
                    endcase
                end
            end
        end
    end

endmodule
`;

const SEED_UART_TB = `// UART Testbench for RTL Verification
\`timescale 1ns/1ps

module apb_uart_tb;
    reg pclk;
    reg presetn;
    reg [31:0] paddr;
    reg psel;
    reg penable;
    reg pwrite;
    reg [31:0] pwdata;
    wire [31:0] prdata;
    wire pready;
    wire pslverr;
    wire tx;
    reg rx;
    wire tx_interrupt;
    wire rx_interrupt;

    apb_uart uut (
        .pclk(pclk),
        .presetn(presetn),
        .paddr(paddr),
        .psel(psel),
        .penable(penable),
        .pwrite(pwrite),
        .pwdata(pwdata),
        .prdata(prdata),
        .pready(pready),
        .pslverr(pslverr),
        .tx(tx),
        .rx(rx),
        .tx_interrupt(tx_interrupt),
        .rx_interrupt(rx_interrupt)
    );

    // Clock generation (50MHz)
    always #10 pclk = ~pclk;

    initial begin
        pclk = 0;
        presetn = 0;
        paddr = 0;
        psel = 0;
        penable = 0;
        pwrite = 0;
        pwdata = 0;
        rx = 1;

        #40;
        presetn = 1;
        #20;

        // Write control register: Enable TX, RX, and Interrupts (CTRL = 0x0F)
        apb_write(32'h0000_0008, 32'h0000_000F);
        
        // Transmit byte 0x55
        apb_write(32'h0000_0000, 32'h0000_0055);
        
        // Wait for transmit to finish (Busy pin clears and interrupt is raised)
        #500;
        
        $finish;
    end

    task apb_write(input [31:0] addr, input [31:0] data);
        begin
            @(posedge pclk);
            paddr = addr;
            pwrite = 1;
            pwdata = data;
            psel = 1;
            @(posedge pclk);
            penable = 1;
            @(posedge pclk);
            while (!pready) @(posedge pclk);
            psel = 0;
            penable = 0;
            pwrite = 0;
        end
    endtask
endmodule
`;

const DEFAULT_STATE: DatabaseState = {
  projects: [
    {
      id: 'proj-apb-uart',
      name: 'APB UART Controller',
      description: 'Manufacturable 8-bit APB peripheral serial transceiver compliant with SkyWater 130nm PDK constraints.',
      createdAt: new Date('2026-07-01T12:00:00Z').toISOString(),
      spec: 'An APB-compliant 8-bit UART controller. Must support configurable baud rates, parity options, interrupt line for TX-buffer-empty and RX-buffer-full, and standard registers at 32-bit alignment.',
      requirements: {
        modules: ['apb_uart', 'baud_rate_gen', 'tx_fifo', 'rx_fifo'],
        interfaces: ['APB3 Bus (pclk, presetn, paddr, psel, penable, pwrite, pwdata, prdata, pready)', 'UART IO (tx, rx)'],
        constraints: {
          targetFrequencyMHz: 50,
          maxAreaUm2: 12000,
          maxPowerMw: 5.5,
          technologyNode: 'sky130'
        },
        standards: ['APB3', 'UART 8N1']
      },
      architecture: {
        blocks: [
          { name: 'APB Register Interface', description: 'Decodes registers, handles reads/writes, manages interrupt flags', inputs: ['pclk', 'presetn', 'paddr', 'psel', 'penable', 'pwrite', 'pwdata'], outputs: ['prdata', 'pready'] },
          { name: 'Baud Rate Gen', description: 'Divides main clock to produce sample clocks for receiver and transmitter', inputs: ['pclk', 'presetn'], outputs: ['baud_tick'] },
          { name: 'Transmit Engine', description: 'Parallel-to-serial state machine shifting bits onto TX wire', inputs: ['pclk', 'presetn', 'baud_tick'], outputs: ['tx'] }
        ],
        datapathWidth: 8,
        clockGating: true,
        powerDomains: ['VDD']
      }
    }
  ],
  files: [
    {
      id: 'file-uart-rtl',
      projectId: 'proj-apb-uart',
      name: 'apb_uart.v',
      content: SEED_UART_RTL,
      type: 'rtl',
      updatedAt: new Date('2026-07-01T12:00:00Z').toISOString()
    },
    {
      id: 'file-uart-tb',
      projectId: 'proj-apb-uart',
      name: 'apb_uart_tb.v',
      content: SEED_UART_TB,
      type: 'tb',
      updatedAt: new Date('2026-07-01T12:00:00Z').toISOString()
    }
  ],
  runs: [],
  sessions: [],
  providers: [
    { id: 'gemini', name: 'Google Gemini', apiKey: '', model: 'gemini-3.5-flash', temperature: 0.7, maxTokens: 4096, topP: 0.9, streaming: true, timeout: 30000, enabled: true },
    { id: 'openai', name: 'OpenAI (GPT family)', apiKey: '', model: 'gpt-4o', temperature: 0.7, maxTokens: 4096, topP: 0.9, streaming: true, timeout: 30000, enabled: false },
    { id: 'anthropic', name: 'Anthropic Claude', apiKey: '', model: 'claude-3-5-sonnet-latest', temperature: 0.7, maxTokens: 4096, topP: 0.9, streaming: true, timeout: 30000, enabled: false }
  ],
  activeProviderId: 'gemini'
};

export class Database {
  private state: DatabaseState;

  constructor() {
    this.state = { ...DEFAULT_STATE };
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.state = JSON.parse(raw);
        
        // Force-filter out other providers to respect the request to only keep Gemini, OpenAI, Claude
        if (this.state.providers) {
          this.state.providers = this.state.providers.filter(p => ['gemini', 'openai', 'anthropic'].includes(p.id));
        }
        
        if (!this.state.providers || this.state.providers.length === 0) {
          this.state.providers = [
            { id: 'gemini', name: 'Google Gemini', apiKey: '', model: 'gemini-3.5-flash', temperature: 0.7, maxTokens: 4096, topP: 0.9, streaming: true, timeout: 30000, enabled: true },
            { id: 'openai', name: 'OpenAI (GPT family)', apiKey: '', model: 'gpt-4o', temperature: 0.7, maxTokens: 4096, topP: 0.9, streaming: true, timeout: 30000, enabled: false },
            { id: 'anthropic', name: 'Anthropic Claude', apiKey: '', model: 'claude-3-5-sonnet-latest', temperature: 0.7, maxTokens: 4096, topP: 0.9, streaming: true, timeout: 30000, enabled: false }
          ];
        }
        if (!this.state.activeProviderId || !['gemini', 'openai', 'anthropic'].includes(this.state.activeProviderId)) {
          this.state.activeProviderId = 'gemini';
        }
        // Save the cleaned configuration immediately to disk
        this.save();
        console.log(`[DB] Database loaded and filtered successfully from ${DB_FILE}`);
      } else {
        this.save();
        console.log(`[DB] Database initialized and seeded at ${DB_FILE}`);
      }
    } catch (e) {
      console.error(`[DB] Error loading database, running in memory.`, e);
    }
  }

  private save() {
    try {
      // Ensure folder exists
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (e) {
      console.error(`[DB] Error saving database:`, e);
    }
  }

  // Projects
  getProjects(): Project[] {
    return this.state.projects;
  }

  getProject(id: string): Project | undefined {
    return this.state.projects.find(p => p.id === id);
  }

  createProject(proj: Partial<Project>): Project {
    const newProj: Project = {
      id: proj.id || `proj-${Math.random().toString(36).substr(2, 9)}`,
      name: proj.name || 'Untitled Design',
      description: proj.description || '',
      createdAt: new Date().toISOString(),
      spec: proj.spec || '',
      requirements: proj.requirements,
      architecture: proj.architecture
    };
    this.state.projects.push(newProj);
    this.save();
    return newProj;
  }

  updateProject(id: string, updates: Partial<Project>): Project {
    const idx = this.state.projects.findIndex(p => p.id === id);
    if (idx === -1) throw new Error(`Project ${id} not found`);
    this.state.projects[idx] = { ...this.state.projects[idx], ...updates };
    this.save();
    return this.state.projects[idx];
  }

  deleteProject(id: string) {
    this.state.projects = this.state.projects.filter(p => p.id !== id);
    // Cascade delete files and runs
    this.state.files = this.state.files.filter(f => f.projectId !== id);
    this.state.runs = this.state.runs.filter(r => r.projectId !== id);
    this.state.sessions = this.state.sessions.filter(s => s.projectId !== id);
    this.save();
  }

  // Files
  getFiles(projectId: string): DesignFile[] {
    return this.state.files.filter(f => f.projectId === projectId);
  }

  getFile(id: string): DesignFile | undefined {
    return this.state.files.find(f => f.id === id);
  }

  createFile(file: Partial<DesignFile> & { projectId: string; name: string; content: string; type: any }): DesignFile {
    const fileId = file.id || `file-${Math.random().toString(36).substr(2, 9)}`;
    const newFile: DesignFile = {
      id: fileId,
      projectId: file.projectId,
      name: file.name,
      content: file.content,
      type: file.type,
      updatedAt: new Date().toISOString(),
      revisions: file.revisions || [
        {
          id: `rev-${Math.random().toString(36).substr(2, 9)}`,
          content: file.content,
          message: 'Initial workspace draft',
          timestamp: new Date().toISOString(),
          author: 'ai'
        }
      ]
    };
    this.state.files.push(newFile);
    this.save();
    return newFile;
  }

  updateFile(id: string, content: string, message: string = 'Manual edit', author: 'user' | 'ai' | 'manual' = 'manual'): DesignFile {
    const idx = this.state.files.findIndex(f => f.id === id);
    if (idx === -1) throw new Error(`File ${id} not found`);
    const file = this.state.files[idx];
    file.content = content;
    file.updatedAt = new Date().toISOString();
    if (!file.revisions) {
      file.revisions = [
        {
          id: `rev-init-${Math.random().toString(36).substr(2, 9)}`,
          content: content,
          message: 'Workspace backup',
          timestamp: new Date().toISOString(),
          author: 'manual'
        }
      ];
    }
    file.revisions.push({
      id: `rev-${Math.random().toString(36).substr(2, 9)}`,
      content: content,
      message,
      timestamp: new Date().toISOString(),
      author
    });
    this.save();
    return file;
  }

  branchFile(id: string, branchName: string): DesignFile {
    const original = this.getFile(id);
    if (!original) throw new Error(`Source file ${id} not found`);
    
    const cleanBranchSuffix = branchName.replace(/[^a-zA-Z0-9_]/g, '_');
    const parts = original.name.split('.');
    const ext = parts.pop();
    const base = parts.join('.');
    const newName = `${base}_branch_${cleanBranchSuffix}.${ext}`;
    
    const newFile = this.createFile({
      projectId: original.projectId,
      name: newName,
      content: original.content,
      type: original.type,
      revisions: [
        {
          id: `rev-branch-${Math.random().toString(36).substr(2, 9)}`,
          content: original.content,
          message: `Branched from ${original.name} with name ${branchName}`,
          timestamp: new Date().toISOString(),
          author: 'user'
        }
      ]
    });
    return newFile;
  }

  mergeFile(sourceId: string, destId: string): DesignFile {
    const source = this.getFile(sourceId);
    if (!source) throw new Error(`Source file ${sourceId} not found`);
    const dest = this.getFile(destId);
    if (!dest) throw new Error(`Destination file ${destId} not found`);
    
    return this.updateFile(dest.id, source.content, `Merged changes from branch ${source.name}`, 'user');
  }

  deleteFile(id: string) {
    this.state.files = this.state.files.filter(f => f.id !== id);
    this.save();
  }

  // Runs
  getRuns(projectId: string): PipelineRun[] {
    return this.state.runs.filter(r => r.projectId === projectId).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  }

  getRun(id: string): PipelineRun | undefined {
    return this.state.runs.find(r => r.id === id);
  }

  createRun(run: Partial<PipelineRun> & { projectId: string }): PipelineRun {
    const newRun: PipelineRun = {
      id: run.id || `run-${Math.random().toString(36).substr(2, 9)}`,
      projectId: run.projectId,
      status: run.status || 'idle',
      steps: run.steps || [],
      timingReport: run.timingReport,
      powerReport: run.powerReport,
      areaReport: run.areaReport,
      drcLvsReport: run.drcLvsReport,
      createdAt: new Date().toISOString(),
      logs: run.logs || []
    };
    this.state.runs.push(newRun);
    this.save();
    return newRun;
  }

  updateRun(id: string, updates: Partial<PipelineRun>): PipelineRun {
    const idx = this.state.runs.findIndex(r => r.id === id);
    if (idx === -1) throw new Error(`Run ${id} not found`);
    this.state.runs[idx] = { ...this.state.runs[idx], ...updates };
    this.save();
    return this.state.runs[idx];
  }

  // Consensus sessions
  getSessions(projectId: string): ConsensusSession[] {
    return this.state.sessions.filter(s => s.projectId === projectId);
  }

  getSession(id: string): ConsensusSession | undefined {
    return this.state.sessions.find(s => s.id === id);
  }

  createSession(sess: Partial<ConsensusSession> & { projectId: string }): ConsensusSession {
    const newSess: ConsensusSession = {
      id: sess.id || `sess-${Math.random().toString(36).substr(2, 9)}`,
      projectId: sess.projectId,
      status: sess.status || 'debating',
      messages: sess.messages || [],
      currentRTL: sess.currentRTL || '',
      currentTestbench: sess.currentTestbench || '',
      iteration: sess.iteration || 1
    };
    this.state.sessions.push(newSess);
    this.save();
    return newSess;
  }

  updateSession(id: string, updates: Partial<ConsensusSession>): ConsensusSession {
    const idx = this.state.sessions.findIndex(s => s.id === id);
    if (idx === -1) throw new Error(`Session ${id} not found`);
    this.state.sessions[idx] = { ...this.state.sessions[idx], ...updates };
    this.save();
    return this.state.sessions[idx];
  }

  // AI Providers
  getProviders(): AIProvider[] {
    return this.state.providers || [];
  }

  getProvider(id: string): AIProvider | undefined {
    return (this.state.providers || []).find(p => p.id === id);
  }

  updateProvider(id: string, updates: Partial<AIProvider>): AIProvider {
    if (!this.state.providers) this.state.providers = [];
    const idx = this.state.providers.findIndex(p => p.id === id);
    if (idx === -1) throw new Error(`Provider ${id} not found`);
    this.state.providers[idx] = { ...this.state.providers[idx], ...updates };
    this.save();
    return this.state.providers[idx];
  }

  getActiveProviderId(): string {
    return this.state.activeProviderId || 'gemini';
  }

  setActiveProviderId(id: string) {
    this.state.activeProviderId = id;
    this.save();
  }
}

export const db = new Database();
