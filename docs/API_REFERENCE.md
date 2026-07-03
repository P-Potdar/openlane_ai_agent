# API Reference

## Main Classes

### AgentCoordinator

Main orchestrator for the design flow.

```python
from src import AgentCoordinator, DesignSpecification

# Initialize
agent = AgentCoordinator(project_root="./designs")

# Create design spec
spec = DesignSpecification(
    name="counter",
    description="8-bit counter",
    clock_period=10.0
)

# Run flow
result = agent.process_design_request(spec)
```

#### Methods

**`process_design_request(spec: DesignSpecification) -> Dict[str, Any]`**

Process a complete design request from natural language to GDSII.

Parameters:
- `spec`: Design specification

Returns:
- Flow results dictionary with stages and status

**`get_design_summary() -> Dict[str, Any]`**

Get summary of current design.

**`export_design(output_dir: str) -> str`**

Export design files to output directory.

### LLMOrchestrator

Handles LLM interactions.

```python
from src.agent.llm_orchestrator import LLMOrchestrator, LLMConfig

config = LLMConfig(
    model="gpt-4-turbo-preview",
    temperature=0.7
)
llm = LLMOrchestrator(config)
```

#### Methods

**`generate_verilog(description: str, context: Optional[Dict] = None) -> str`**

Generate Verilog from description.

**`generate_config(design_specs: Dict) -> str`**

Generate OpenLane configuration.

**`analyze_error(error_log: str, verilog_code: str) -> Dict`**

Analyze errors and suggest fixes.

**`refine_verilog(code: str, feedback: str) -> str`**

Refine code based on feedback.

### VerilogGenerator

Verilog processing and validation.

```python
from src.verilog_generator import VerilogGenerator

gen = VerilogGenerator()
```

#### Methods

**`clean_code(code: str) -> str`**

Clean LLM-generated code.

**`validate_and_fix(code: str) -> Tuple[str, bool]`**

Validate and fix code.

Returns:
- (fixed_code, is_valid)

**`extract_module(code: str) -> Optional[VerilogModule]`**

Extract module information.

**`generate_testbench(module: VerilogModule) -> str`**

Generate testbench code.

### OpenLaneConfigGenerator

Configuration generation.

```python
from src.openlane_config import OpenLaneConfigGenerator, DesignConfig

gen = OpenLaneConfigGenerator()

design = DesignConfig(
    design_name="test",
    verilog_files=["test.v"],
    clock_period=10.0
)

config = gen.generate_config(design)
```

#### Methods

**`generate_config(design: DesignConfig, ...) -> Dict`**

Generate complete configuration.

**`validate_config(config: Dict) -> List[str]`**

Validate configuration, returns list of errors.

**`merge_configs(base: Dict, override: Dict) -> Dict`**

Merge two configurations.

### DockerManager

Docker operations.

```python
from src.docker_orchestration import DockerManager

manager = DockerManager()
```

#### Methods

**`run_flow(design_path: str, config_file: str, options: FlowOptions) -> Tuple[int, str, str]`**

Run OpenLane flow.

Returns:
- (return_code, stdout, stderr)

**`extract_results(design_path: str, run_name: str) -> Dict`**

Extract flow results.

**`pull_image() -> bool`**

Pull Docker image.

### ErrorHandler

Error handling and recovery.

```python
from src.error_parser import ErrorHandler

handler = ErrorHandler()
```

#### Methods

**`handle_flow_failure(error_log: str, verilog_code: str) -> Dict`**

Handle flow failure and attempt recovery.

**`should_retry() -> bool`**

Check if should retry.

**`increment_retry() -> None`**

Increment retry counter.

## Data Classes

### DesignSpecification

```python
@dataclass
class DesignSpecification:
    name: str
    description: str
    clock_period: float = 10.0
    constraints: Optional[Dict] = None
```

### DesignConfig

```python
@dataclass
class DesignConfig:
    design_name: str
    verilog_files: List[str]
    clock_port: str = "clk"
    clock_period: float = 10.0
    pdk: str = "sky130A"
```

### LLMConfig

```python
@dataclass
class LLMConfig:
    model: str = "gpt-4-turbo-preview"
    temperature: float = 0.7
    max_tokens: int = 4096
    top_p: float = 0.9
```

### VerilogModule

```python
@dataclass
class VerilogModule:
    name: str
    ports: Dict[str, str]
    parameters: Dict[str, Any]
    code: str
```

## Enums

### ErrorType

```python
class ErrorType(Enum):
    SYNTAX_ERROR = "syntax_error"
    TIMING_ERROR = "timing_error"
    ROUTING_ERROR = "routing_error"
    DRC_ERROR = "drc_error"
    PLACEMENT_ERROR = "placement_error"
    UNKNOWN_ERROR = "unknown_error"
```

## Common Usage Patterns

### Pattern 1: Simple Design Flow

```python
from src import create_agent, DesignSpecification

agent = create_agent("./designs")

spec = DesignSpecification(
    name="counter",
    description="Simple 8-bit counter"
)

result = agent.process_design_request(spec)
print(result["overall_status"])
```

### Pattern 2: Custom LLM Configuration

```python
from src import AgentCoordinator, LLMConfig

llm_config = LLMConfig(model="gpt-4", temperature=0.3)
agent = AgentCoordinator(llm_config=llm_config)

spec = DesignSpecification(...)
result = agent.process_design_request(spec)
```

### Pattern 3: Error Handling

```python
from src.error_parser import ErrorHandler

handler = ErrorHandler()
recovery = handler.handle_flow_failure(error_log, verilog_code)

if recovery["recovered"]:
    print("Recovered from error!")
else:
    print(f"Could not recover: {recovery['reason']}")
```

### Pattern 4: Manual Component Usage

```python
from src.verilog_generator import VerilogGenerator
from src.openlane_config import OpenLaneConfigGenerator

# Generate only Verilog
vgen = VerilogGenerator()
verilog = vgen.clean_code(raw_code)

# Generate only config
cgen = OpenLaneConfigGenerator()
config = cgen.generate_config(design_spec)
```

## Exception Handling

The project raises standard Python exceptions:

- `ValueError`: Invalid input values
- `FileNotFoundError`: Missing files
- `RuntimeError`: Runtime errors (e.g., Docker not available)
- `TimeoutError`: Operation timeout (from subprocess)

Example:

```python
try:
    agent.process_design_request(spec)
except ValueError as e:
    print(f"Invalid specification: {e}")
except RuntimeError as e:
    print(f"Runtime error: {e}")
```

## Return Value Examples

### Design Flow Result

```json
{
  "design_name": "counter_8bit",
  "timestamp": "2024-01-15T10:30:45.123456",
  "overall_status": "success",
  "stages": {
    "verilog_generation": {
      "status": "success",
      "code_lines": 45
    },
    "config_generation": {
      "status": "success",
      "config_keys": 52
    },
    "openlane_flow": {
      "status": "success",
      "results": {
        "gds": "/path/to/design.gds",
        "lef": "/path/to/design.lef"
      }
    }
  }
}
```

## Environment Variables

- `OPENAI_API_KEY`: OpenAI API key (required)
- `OPENAI_MODEL`: LLM model name (default: gpt-4-turbo-preview)
- `OPENLANE_DOCKER_IMAGE`: Docker image (default: efabless/openlane2:latest)
- `LOG_LEVEL`: Logging level (default: INFO)
- `MAX_RETRIES`: Max error recovery retries (default: 3)
