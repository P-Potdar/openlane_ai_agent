# Architecture Overview

## System Design

The OpenLane AI Agent follows a modular, layered architecture designed for extensibility and maintainability.

### Layers

```
┌─────────────────────────────────────────────────────┐
│                User Interface Layer                 │
│  - CLI Interface (src/cli.py)                       │
│  - API (src/__init__.py)                            │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│            Agent Coordination Layer                 │
│  - AgentCoordinator (src/agent/coordinator.py)      │
│  - Flow Orchestration                               │
│  - State Management                                 │
└─────────────────────────────────────────────────────┘
                        ↓
┌──────────────────────────────────────────────────────────────┐
│          Processing & Generation Layer                        │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ LLM Orchestrator     │ Verilog Generator               │  │
│  │ - Prompt Management  │ - Code Cleaning                 │  │
│  │ - LLM Calls          │ - Syntax Validation             │  │
│  │ - Response Parsing   │ - Module Extraction             │  │
│  └────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Config Generator             │ Error Handler            │  │
│  │ - OpenLane Config Gen        │ - Error Parsing         │  │
│  │ - Parameter Validation       │ - Self-Correction       │  │
│  │ - JSON/TCL Output            │ - Retry Logic           │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│         External Tools Integration Layer            │
│  - Docker Manager (src/docker_orchestration/)       │
│  - OpenLane Runner                                  │
│  - Docker Container Management                      │
└─────────────────────────────────────────────────────┘
```

## Component Details

### 1. LLM Orchestrator (`src/agent/llm_orchestrator.py`)

Manages all interactions with language models.

**Responsibilities:**
- Initialize LLM connection (OpenAI/Claude)
- Manage prompts and prompt templates
- Handle API calls and responses
- Maintain conversation history
- Generate Verilog code
- Analyze and suggest error fixes

**Key Classes:**
- `LLMOrchestrator`: Main coordinator
- `LLMConfig`: Configuration dataclass
- `PromptBuilder`: Utility for complex prompts

### 2. Verilog Generator (`src/verilog_generator/generator.py`)

Processes and validates Verilog code.

**Responsibilities:**
- Clean LLM output (remove markdown, format)
- Validate Verilog syntax
- Extract module information
- Apply automatic fixes
- Generate testbenches
- Add documentation comments

**Key Classes:**
- `VerilogGenerator`: Main processor
- `VerilogValidator`: Syntax validator
- `VerilogModule`: Module representation

### 3. Config Generator (`src/openlane_config/config_generator.py`)

Generates OpenLane-compatible configurations.

**Responsibilities:**
- Create design specifications
- Generate JSON/TCL configurations
- Apply PDK-specific settings
- Validate parameters
- Merge configurations

**Key Classes:**
- `OpenLaneConfigGenerator`: Main generator
- `DesignConfig`: Design parameters
- `ConfigBuilder`: Builder pattern

### 4. Docker Manager (`src/docker_orchestration/docker_manager.py`)

Orchestrates Docker-based OpenLane flow.

**Responsibilities:**
- Verify Docker installation
- Pull images
- Build Docker commands
- Run OpenLane flow
- Extract results
- Parse reports

**Key Classes:**
- `DockerManager`: Low-level Docker operations
- `OpenLaneRunner`: High-level flow runner

### 5. Error Handler (`src/error_parser/error_handler.py`)

Parses errors and applies self-correction.

**Responsibilities:**
- Parse error logs
- Classify error types
- Suggest fixes
- Apply automatic corrections
- Manage retry logic

**Key Classes:**
- `ErrorHandler`: High-level handler
- `ErrorParser`: Error extraction
- `SelfCorrector`: Fix application

### 6. Agent Coordinator (`src/agent/coordinator.py`)

Main orchestrator for the complete flow.

**Responsibilities:**
- Manage design specifications
- Coordinate all components
- Execute design flow stages
- Handle errors and recovery
- Log execution details
- Export results

## Data Flow

### Stage 1: Design Input
```
User Prompt (Natural Language)
    ↓
DesignSpecification Object
    ↓
AgentCoordinator.process_design_request()
```

### Stage 2: Verilog Generation
```
DesignSpecification
    ↓
LLMOrchestrator.generate_verilog()
    ↓
Raw Verilog Code
    ↓
VerilogGenerator.clean_code()
    ↓
Validated Verilog Code
    ↓
Save to File
```

### Stage 3: Configuration Generation
```
DesignSpecification
    ↓
ConfigGenerator.generate_config()
    ↓
JSON Configuration
    ↓
Validation Check
    ↓
Save to File
```

### Stage 4: OpenLane Execution
```
Verilog + Config
    ↓
DockerManager.run_flow()
    ↓
OpenLane Container
    ↓
GDSII + Reports
    ↓
Extract Results
    ↓
Save Outputs
```

### Stage 5: Error Recovery (if needed)
```
Error Output
    ↓
ErrorParser.parse_error_log()
    ↓
Classified Errors
    ↓
SelfCorrector.suggest_fix()
    ↓
Corrected Code
    ↓
Retry Flow
```

## Extension Points

### Adding New PDK Support

1. Create PDK-specific config class:
```python
class TSMCConfig(DesignConfig):
    pdk = "tsmc28hpm"
    # TSMC-specific settings
```

2. Register in ConfigGenerator:
```python
PDK_CONFIGS = {
    "sky130": Sky130Config,
    "tsmc28": TSMCConfig,
}
```

### Adding New Error Recovery Strategy

1. Extend SelfCorrector:
```python
class AdvancedCorrector(SelfCorrector):
    def _fix_custom_error(self, code):
        # Custom fix logic
        pass
```

2. Register in ErrorHandler:
```python
self.corrector = AdvancedCorrector()
```

### Adding New LLM Provider

1. Create provider wrapper:
```python
class AnthropicProvider:
    def __init__(self, api_key):
        self.client = anthropic.Anthropic(api_key)
    
    def generate(self, prompt):
        # Provider-specific implementation
        pass
```

2. Update LLMOrchestrator:
```python
if provider == "claude":
    self.llm = AnthropicProvider(api_key)
```

## Configuration Management

### Environment Variables
```
OPENAI_API_KEY          # LLM API key
OPENAI_MODEL            # Model name
OPENLANE_DOCKER_IMAGE   # Docker image
PDK                     # PDK name
LOG_LEVEL               # Logging level
```

### Configuration Files
- `.env` - Environment settings
- `config.json` - Design configuration
- `config.tcl` - TCL configuration

## Error Handling Strategy

### Error Classification
- **Critical**: Syntax errors, design rule violations
- **Error**: Timing violations, routing failures
- **Warning**: Sub-optimal settings, resource concerns

### Recovery Attempts
1. Automatic fixes (syntax, formatting)
2. LLM-suggested fixes
3. Manual retry with adjusted settings
4. Fallback to design modifications

## Performance Considerations

### Optimization Strategies
- Cache LLM responses
- Parallel error analysis
- Stream long operations
- Batch process similar designs

### Resource Management
- Memory-efficient data structures
- Lazy loading of configurations
- Docker container cleanup
- Log rotation and cleanup

## Testing Strategy

### Unit Tests
- Component isolation
- Mock external dependencies
- Edge case coverage

### Integration Tests
- Component interaction
- End-to-end flow
- Error scenarios

### System Tests
- Real OpenLane execution
- Design quality validation
- Performance benchmarking
