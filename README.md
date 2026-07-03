# OpenLane AI Agent

![ReadTheDocs](https://img.shields.io/badge/ReadTheDocs-Docs-blue?logo=read-the-docs) ![Wiki](https://img.shields.io/badge/Wiki-OpenWiki-brightgreen?logo=github) ![Python](https://img.shields.io/badge/Python-3.9%2B-yellow?logo=python) ![Docker](https://img.shields.io/badge/Docker-Required-blue?logo=docker)

**An open-source AI-powered automation platform for the OpenLane RTL-to-GDSII ASIC design flow**

## Overview

OpenLane AI Agent is a production-ready framework that orchestrates GPT-4/Claude LLMs with the OpenLane ASIC flow to automate semiconductor design from natural language descriptions. The system handles:

- **Natural Language Processing** → RTL code generation via LLM
- **Automatic Configuration** → OpenLane JSON/TCL configuration generation
- **Docker Orchestration** → Containerized ASIC flow execution
- **Intelligent Error Recovery** → Parse errors, suggest fixes, and auto-correct code

## Documentation

- Docs site landing page: `docs/README.md`
- ReadTheDocs landing page: `docs/READTHEDOCS.md`
- OpenWiki page: `docs/OPENWIKI.md`
- Wiki sidebar template: `docs/WIKI_SIDEBAR.md`
- Architecture reference: `docs/ARCHITECTURE.md`
- Deployment guide: `docs/DEPLOYMENT.md`

## Key Features

✨ **AI-Driven Design Generation**: Convert natural language to synthesizable Verilog
🔄 **Automatic Error Recovery**: Parse OpenLane errors and attempt self-correction  
🐳 **Docker Integration**: Seamless OpenLane containerization
📊 **Comprehensive Logging**: Track every stage of the design flow
🎯 **Modular Architecture**: Clean separation of concerns for extensibility

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    OpenLane AI Agent                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────────┐ │
│  │ LLM          │  │ Verilog        │  │ Config Generator │ │
│  │ Orchestrator │→ │ Generator      │→ │                  │ │
│  └──────────────┘  └────────────────┘  └──────────────────┘ │
│         ↓                                       ↓             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │          Agent Coordinator (Main Loop)              │   │
│  └──────────────────────────────────────────────────────┘   │
│         ↓                                                    │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────────┐ │
│  │ Docker       │→ │ Error Parser   │→ │ Self-Corrector   │ │
│  │ Manager      │  │                │  │                  │ │
│  └──────────────┘  └────────────────┘  └──────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Installation

### Prerequisites
- Python 3.9+
- Docker (for OpenLane flow)
- OpenAI API key (for GPT-4) or Anthropic API key (for Claude)

### Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/openlane_ai_agent.git
cd openlane_ai_agent

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
sudo pip install -r requirements.txt

# Install package in development mode
sudo pip install -e .
```

### Environment Configuration

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your settings
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo-preview
OPENLANE_DOCKER_IMAGE=efabless/openlane2:latest
```

## Quick Start

### 1. Using the CLI

```bash
# Generate design from natural language
python3 -m src.cli \
  --design "8-bit counter with enable and reset" \
  --clock 5.0 \
  --output ./my_designs

# With verbose logging
python3 -m src.cli \
  --design "4-to-1 multiplexer" \
  --output ./my_designs \
  --verbose
```

### 2. Using Python API

```python
from src import AgentCoordinator, DesignSpecification

# Create design
spec = DesignSpecification(
    name="my_counter",
    description="An 8-bit counter with reset and enable",
    clock_period=10.0,
)

# Initialize agent
agent = AgentCoordinator(project_root="./designs")

# Run flow
results = agent.process_design_request(spec)

# Print results
print(f"Status: {results['overall_status']}")
print(f"GDS: {results['stages']['openlane_flow']['results']['gds']}")
```

### 3. Advanced Usage with Custom Config

```python
from src import (
    AgentCoordinator, 
    DesignSpecification,
    LLMConfig,
)

# Custom LLM configuration
llm_config = LLMConfig(
    model="gpt-4-turbo-preview",
    temperature=0.5,
    max_tokens=8192,
)

# Create agent with custom LLM
agent = AgentCoordinator(
    llm_config=llm_config,
    project_root="./designs"
)

# Run design
spec = DesignSpecification(...)
results = agent.process_design_request(spec)
```

## Design Flow

### Stage 1: Verilog Generation
- Sends design description to LLM
- Parses and validates output
- Produces synthesizable Verilog code

### Stage 2: Configuration Generation
- Creates OpenLane config.json
- Applies PDK-specific settings (sky130)
- Validates configuration parameters

### Stage 3: OpenLane Execution
- Runs flow in Docker container
- Monitors progress
- Captures results and reports

### Stage 4: Error Recovery (if needed)
- Parses error logs
- Classifies error types
- Applies automatic fixes
- Retries up to 3 times

## Module Documentation

### LLM Orchestrator (`src/agent/llm_orchestrator.py`)

Handles all LLM interactions using Langchain.

**Key Classes:**
- `LLMOrchestrator`: Main orchestrator
- `LLMConfig`: Configuration parameters
- `PromptBuilder`: Utility for building complex prompts

**Key Methods:**
- `generate_verilog()`: Generate code from description
- `generate_config()`: Generate OpenLane config
- `analyze_error()`: Analyze and suggest fixes
- `refine_verilog()`: Refine code based on feedback

### Verilog Generator (`src/verilog_generator/generator.py`)

Processes and validates Verilog code.

**Key Classes:**
- `VerilogGenerator`: Main generator
- `VerilogValidator`: Validates syntax
- `VerilogModule`: Represents a module

**Key Methods:**
- `clean_code()`: Clean LLM output
- `validate_and_fix()`: Validate and attempt fixes
- `extract_module()`: Extract module information
- `generate_testbench()`: Auto-generate testbench

### OpenLane Config Generator (`src/openlane_config/config_generator.py`)

Generates OpenLane-compatible configurations.

**Key Classes:**
- `OpenLaneConfigGenerator`: Main generator
- `DesignConfig`: Design parameters
- `SynthesisConfig`: Synthesis settings
- `ConfigBuilder`: Builder pattern for configs

### Docker Manager (`src/docker_orchestration/docker_manager.py`)

Orchestrates Docker-based OpenLane flow.

**Key Classes:**
- `DockerManager`: Manages Docker operations
- `DockerConfig`: Docker settings
- `OpenLaneRunner`: High-level runner

**Key Methods:**
- `run_flow()`: Execute OpenLane flow
- `extract_results()`: Extract results
- `pull_image()`: Pull Docker image

### Error Handler (`src/error_parser/error_handler.py`)

Parses errors and attempts self-correction.

**Key Classes:**
- `ErrorHandler`: High-level error handling
- `ErrorParser`: Parse error logs
- `SelfCorrector`: Apply automatic fixes
- `ErrorInfo`: Error information

**Key Methods:**
- `handle_flow_failure()`: Handle and recover from errors
- `parse_error_log()`: Extract error details
- `suggest_fix()`: Suggest fixes

## Testing

### Run Tests

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=src --cov-report=html

# Run specific test file
pytest tests/test_verilog_generator.py -v

# Run specific test
pytest tests/test_verilog_generator.py::test_verilog_validation -v
```

### Test Structure

```
tests/
├── test_llm_orchestrator.py
├── test_verilog_generator.py
├── test_config_generator.py
├── test_docker_manager.py
├── test_error_handler.py
├── test_agent_coordinator.py
└── integration_tests/
    └── test_complete_flow.py
```

## Project Structure

```
openlane_ai_agent/
├── src/
│   ├── __init__.py
│   ├── cli.py                    # CLI interface
│   ├── agent/
│   │   ├── __init__.py
│   │   ├── llm_orchestrator.py  # LLM integration
│   │   └── coordinator.py        # Main orchestrator
│   ├── verilog_generator/
│   │   ├── __init__.py
│   │   └── generator.py          # Verilog generation
│   ├── openlane_config/
│   │   ├── __init__.py
│   │   └── config_generator.py   # Config generation
│   ├── docker_orchestration/
│   │   ├── __init__.py
│   │   └── docker_manager.py     # Docker management
│   └── error_parser/
│       ├── __init__.py
│       └── error_handler.py      # Error parsing & recovery
├── tests/
│   ├── __init__.py
│   ├── test_*.py                 # Unit tests
│   └── integration_tests/
│       └── test_complete_flow.py # Integration tests
├── config/
│   └── default_config.yaml       # Default configurations
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   └── EXAMPLES.md
├── scripts/
│   ├── setup_docker.sh           # Docker setup script
│   ├── run_example.sh            # Run example designs
│   └── test_all.sh               # Run all tests
├── requirements.txt              # Python dependencies
├── setup.py                      # Package setup
├── pyproject.toml               # Project configuration
├── .env.example                 # Example environment
├── .gitignore                   # Git ignore rules
├── README.md                    # This file
├── LICENSE                      # MIT License
└── CONTRIBUTING.md             # Contributing guidelines
```

## Examples

### Example 1: Simple Counter

```python
from src import create_agent, DesignSpecification

agent = create_agent("./counter_design")

spec = DesignSpecification(
    name="counter_8bit",
    description="8-bit up counter with reset and enable",
    clock_period=10.0,
)

result = agent.process_design_request(spec)
print(result)
```

### Example 2: Multiplexer with Custom Clock

```python
from src import create_agent, DesignSpecification

agent = create_agent("./mux_design")

spec = DesignSpecification(
    name="mux_4to1",
    description="4-to-1 multiplexer with 8-bit data",
    clock_period=5.0,  # 200 MHz
)

result = agent.process_design_request(spec)
```

### Example 3: Complex Sequential Logic

```bash
python -m src.cli \
  --design "32-bit ALU with 16 operations and status flags" \
  --clock 2.5 \
  --output ./alu_design \
  --verbose
```

## Performance Considerations

- **Timeout**: 1 hour for OpenLane flow (configurable)
- **Memory**: Typically 4-8GB for sky130 designs
- **Docker**: Requires Docker daemon running
- **LLM Cost**: ~$0.01-0.05 per design generation (GPT-4)

## Troubleshooting

### Docker Issues

```bash
# Check Docker status
docker ps

# Pull latest image
docker pull efabless/openlane2:latest

# Verify image
docker images | grep openlane
```

### OpenLane Errors

Check the flow log:
```bash
cat designs/design_name_flow_log.json
```

### LLM Issues

- Ensure `OPENAI_API_KEY` is set
- Check API key validity
- Verify rate limits

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Roadmap

- [ ] Support for additional PDKs (TSMC, Intel)
- [ ] Multi-design batch processing
- [ ] Web UI for design visualization
- [ ] Real-time flow monitoring dashboard
- [ ] Integration with EDA tools (Cadence, Synopsys)
- [ ] Hierarchical design support
- [ ] Advanced timing optimization

## References

- [OpenLane Documentation](https://openlane.readthedocs.io/)
- [Sky130 PDK](https://skywater-pdk.readthedocs.io/)
- [Langchain Documentation](https://python.langchain.com/)
- [OpenAI API Reference](https://platform.openai.com/docs/)

## License

MIT License - See [LICENSE](LICENSE) file for details

## Citation

If you use this project in your research, please cite:

```bibtex
@software{openlane_ai_agent_2024,
  title={OpenLane AI Agent: AI-Powered RTL-to-GDSII Automation},
  author={Your Name},
  year={2024},
  url={https://github.com/yourusername/openlane_ai_agent}
}
```

## Support

- 📧 Email: support@example.com
- 💬 GitHub Issues: [Report Bug](https://github.com/yourusername/openlane_ai_agent/issues)
- 📖 Documentation: [Wiki](https://github.com/yourusername/openlane_ai_agent/wiki)

---

**Made with ❤️ for the open-source hardware community**
