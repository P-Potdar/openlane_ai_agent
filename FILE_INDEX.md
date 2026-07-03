# OpenLane AI Agent - Complete File Index

## Project Directory Tree

```
C:\Users\Harshal Advane\openlane_ai_agent\
│
├── .github/
│   └── workflows/
│       └── tests.yml                    [CI/CD Pipeline - GitHub Actions]
│
├── src/                                 [Main Source Code]
│   ├── __init__.py                      [Package initialization]
│   ├── cli.py                           [Command-line interface entry point]
│   │
│   ├── agent/                           [Agent coordination layer]
│   │   ├── __init__.py
│   │   ├── llm_orchestrator.py          [LLM integration & coordination]
│   │   │   • LLMOrchestrator class
│   │   │   • LLMConfig dataclass
│   │   │   • PromptBuilder utility
│   │   │
│   │   └── coordinator.py               [Main design flow orchestrator]
│   │       • AgentCoordinator class
│   │       • DesignSpecification class
│   │       • create_agent() factory
│   │
│   ├── verilog_generator/               [Verilog processing & validation]
│   │   ├── __init__.py
│   │   └── generator.py                 [Verilog generation & validation]
│   │       • VerilogGenerator class
│   │       • VerilogValidator class
│   │       • VerilogModule dataclass
│   │
│   ├── openlane_config/                 [OpenLane configuration generation]
│   │   ├── __init__.py
│   │   └── config_generator.py          [Configuration generation]
│   │       • OpenLaneConfigGenerator class
│   │       • DesignConfig dataclass
│   │       • SynthesisConfig dataclass
│   │       • PlaceRouteConfig dataclass
│   │       • ClockConfig dataclass
│   │       • ConfigBuilder class
│   │
│   ├── docker_orchestration/            [Docker container management]
│   │   ├── __init__.py
│   │   └── docker_manager.py            [Docker operations]
│   │       • DockerManager class
│   │       • OpenLaneRunner class
│   │       • DockerConfig dataclass
│   │       • FlowOptions dataclass
│   │
│   └── error_parser/                    [Error handling & self-correction]
│       ├── __init__.py
│       └── error_handler.py             [Error parsing & recovery]
│           • ErrorHandler class
│           • ErrorParser class
│           • SelfCorrector class
│           • ErrorInfo dataclass
│           • ErrorType enum
│
├── tests/                               [Test Suite]
│   ├── __init__.py
│   ├── test_verilog_generator.py        [VerilogGenerator tests]
│   ├── test_config_generator.py         [ConfigGenerator tests]
│   └── test_error_handler.py            [ErrorHandler tests]
│
├── config/                              [Configuration templates]
│   └── (reserved for design configs)
│
├── docs/                                [Documentation]
│   ├── ARCHITECTURE.md                  [System architecture & design]
│   ├── API_REFERENCE.md                 [Complete API documentation]
│   └── DEPLOYMENT.md                    [Deployment & setup guide]
│
├── scripts/                             [Utility scripts]
│   ├── setup.sh                         [Development environment setup]
│   └── run_example.sh                   [Example design runner]
│
├── PROJECT_SUMMARY.md                   [Project completion summary]
├── README.md                            [Main documentation & quick start]
├── CONTRIBUTING.md                      [Contributing guidelines]
├── LICENSE                              [MIT License]
├── .gitignore                           [Git ignore rules]
├── .env.example                         [Environment variables template]
├── requirements.txt                     [Python dependencies]
├── setup.py                             [Package setup configuration]
└── pyproject.toml                       [Project metadata & tool config]
```

## File Statistics

**Total Files**: 32
- Python Source Files: 13
- Documentation Files: 6
- Configuration Files: 4
- Test Files: 3
- Script Files: 2
- Workflow Files: 1
- Other Files: 3

**Total Lines of Code**: 3000+
- Main Source Code: 2500+
- Tests: 300+
- Documentation: 2500+

## Quick File Reference

### Core Application Files
| File | Purpose | Lines |
|------|---------|-------|
| `src/cli.py` | CLI entry point | 200+ |
| `src/agent/coordinator.py` | Main orchestrator | 450+ |
| `src/agent/llm_orchestrator.py` | LLM integration | 850+ |
| `src/verilog_generator/generator.py` | Verilog processing | 400+ |
| `src/openlane_config/config_generator.py` | Config generation | 500+ |
| `src/docker_orchestration/docker_manager.py` | Docker management | 400+ |
| `src/error_parser/error_handler.py` | Error handling | 400+ |

### Documentation Files
| File | Purpose |
|------|---------|
| `README.md` | Main documentation & quick start |
| `ARCHITECTURE.md` | System architecture & design |
| `API_REFERENCE.md` | Complete API documentation |
| `DEPLOYMENT.md` | Deployment & setup guide |
| `CONTRIBUTING.md` | Contributing guidelines |
| `PROJECT_SUMMARY.md` | Project completion summary |

### Configuration Files
| File | Purpose |
|------|---------|
| `requirements.txt` | Python package dependencies |
| `setup.py` | Package setup script |
| `pyproject.toml` | Project metadata & tools |
| `.env.example` | Environment variables template |

### Testing Files
| File | Purpose | Tests |
|------|---------|-------|
| `tests/test_verilog_generator.py` | Verilog tests | 10+ |
| `tests/test_config_generator.py` | Config tests | 8+ |
| `tests/test_error_handler.py` | Error handler tests | 8+ |

## How to Use This Guide

1. **Getting Started**: Start with `README.md`
2. **Understanding Architecture**: Read `docs/ARCHITECTURE.md`
3. **API Usage**: Consult `docs/API_REFERENCE.md`
4. **Deployment**: Follow `docs/DEPLOYMENT.md`
5. **Contributing**: See `CONTRIBUTING.md`

## Key Entry Points

### For Users
- **CLI**: `python -m src.cli --design "description" --output ./design`
- **API**: Import from `src` and use `AgentCoordinator`

### For Developers
- **Main Orchestrator**: `src/agent/coordinator.py::AgentCoordinator`
- **Component Tests**: `tests/test_*.py`
- **Architecture**: `docs/ARCHITECTURE.md`

## Environment Setup

Before running, ensure:
1. Python 3.9+ installed
2. Virtual environment created: `python -m venv venv`
3. Dependencies installed: `pip install -r requirements.txt`
4. Environment configured: Copy `.env.example` to `.env` and add API keys

## Running Tests

```bash
pytest tests/ -v
```

## Running Examples

```bash
python -m src.cli --design "8-bit counter" --output ./test_design --verbose
```

## Next Steps

1. Review `PROJECT_SUMMARY.md` for completion status
2. Follow `docs/DEPLOYMENT.md` for setup
3. Run tests with `pytest tests/`
4. Execute examples with CLI
5. Customize for your needs
6. Deploy to production

---

**Last Updated**: July 3, 2026
**Status**: Complete and Ready for Use
