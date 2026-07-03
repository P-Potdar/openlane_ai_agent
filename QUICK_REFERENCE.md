# Quick Reference Card

## Installation (5 min)

```bash
# Clone/navigate
cd openlane_ai_agent

# Setup
python -m venv venv
venv\Scripts\activate          # Windows
source venv/bin/activate       # Linux/Mac

# Install
pip install -r requirements.txt

# Configure
cp .env.example .env
# Edit .env - add OPENAI_API_KEY
```

## Running

### CLI
```bash
# Simple
python -m src.cli --design "8-bit counter" --output ./designs

# Full options
python -m src.cli \
  --design "circuit description" \
  --name "design_name" \
  --clock 10.0 \
  --output ./output_dir \
  --verbose \
  --export ./export_dir
```

### Python API
```python
from src import create_agent, DesignSpecification

agent = create_agent("./designs")

spec = DesignSpecification(
    name="my_design",
    description="Design description",
    clock_period=10.0
)

result = agent.process_design_request(spec)
print(result["overall_status"])
```

## Testing

```bash
# All tests
pytest tests/ -v

# With coverage
pytest --cov=src --cov-report=html

# Specific test
pytest tests/test_verilog_generator.py::test_valid_module_syntax -v
```

## Project Structure

```
src/
├── cli.py                      # Entry point
├── agent/
│   ├── llm_orchestrator.py     # LLM calls
│   └── coordinator.py          # Main orchestrator
├── verilog_generator/          # Verilog processing
├── openlane_config/            # Config generation
├── docker_orchestration/       # Docker management
└── error_parser/               # Error handling

tests/                          # Unit tests
docs/                           # Documentation
```

## Common Commands

```bash
# Generate Verilog design
python -m src.cli --design "description" --output ./design

# Run with debugging
python -m src.cli --design "desc" --output ./design --verbose

# Export results
python -m src.cli --design "desc" --output ./design --export ./export

# Check Docker
docker ps
docker pull efabless/openlane2:latest

# Check Python
python --version
pip list
```

## Key Classes

| Class | File | Purpose |
|-------|------|---------|
| `AgentCoordinator` | `agent/coordinator.py` | Main orchestrator |
| `LLMOrchestrator` | `agent/llm_orchestrator.py` | LLM calls |
| `VerilogGenerator` | `verilog_generator/generator.py` | Verilog processing |
| `OpenLaneConfigGenerator` | `openlane_config/config_generator.py` | Config generation |
| `DockerManager` | `docker_orchestration/docker_manager.py` | Docker ops |
| `ErrorHandler` | `error_parser/error_handler.py` | Error handling |

## Configuration

### Environment Variables
```
OPENAI_API_KEY              # Required: OpenAI API key
OPENAI_MODEL                # Default: gpt-4-turbo-preview
OPENLANE_DOCKER_IMAGE       # Default: efabless/openlane2:latest
LOG_LEVEL                   # Default: INFO
```

### Design Specification
```python
DesignSpecification(
    name="design_name",                    # Design name
    description="Natural language desc",   # Description
    clock_period=10.0,                     # Clock in ns
    constraints={...}                      # Optional constraints
)
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `Docker not found` | Install Docker from docker.com |
| `API key error` | Check OPENAI_API_KEY in .env |
| `Import error` | Run `pip install -r requirements.txt` |
| `Test failure` | Ensure pytest installed: `pip install pytest` |
| `Memory error` | Increase VM memory or use smaller models |

## Documentation

| Document | Contains |
|----------|----------|
| `README.md` | Overview & quick start |
| `FILE_INDEX.md` | Complete file structure |
| `docs/ARCHITECTURE.md` | System design |
| `docs/API_REFERENCE.md` | API docs |
| `docs/DEPLOYMENT.md` | Setup & deployment |
| `CONTRIBUTING.md` | Development guide |
| `PROJECT_SUMMARY.md` | Project status |

## Flow Diagram

```
Natural Language Input
    ↓
[Stage 1] LLM Verilog Generation
    ↓
[Stage 2] Config Generation
    ↓
[Stage 3] OpenLane Execution (Docker)
    ↓
[Stage 4] Error Recovery (if needed)
    ↓
GDS II + Reports
```

## Performance Tips

- Use `--verbose` for debugging
- Cache LLM responses when possible
- Run tests before deployment
- Monitor Docker resources
- Use smaller designs for testing

## Getting Help

1. Check `README.md` for overview
2. See `docs/API_REFERENCE.md` for API
3. Read `docs/ARCHITECTURE.md` for design
4. Review `docs/DEPLOYMENT.md` for setup
5. Check `CONTRIBUTING.md` for development
6. Open GitHub issues for bugs

## Quick Links

- **GitHub**: https://github.com/yourusername/openlane_ai_agent
- **Docker**: https://www.docker.com/
- **OpenLane**: https://openlane.readthedocs.io/
- **Sky130 PDK**: https://skywater-pdk.readthedocs.io/
- **OpenAI API**: https://platform.openai.com/

## Version Info

- **Project**: OpenLane AI Agent v0.1.0
- **Python**: 3.9+
- **License**: MIT
- **Status**: Production-ready
- **Last Update**: July 3, 2026

---

Save this file or bookmark for quick reference!
