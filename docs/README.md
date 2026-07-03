# OpenLane AI Agent Documentation

Welcome to the OpenLane AI Agent documentation site. This landing page provides quick access to installation guides, architecture details, API reference, deployment instructions, and wiki resources.

## Documentation Navigation

- **[Getting Started](#getting-started)**
- **[Core Concepts](#core-concepts)**
- **[Reference Guides](#reference-guides)**
- **[Developer Resources](#developer-resources)**
- **[Community & Contribution](#community--contribution)**

---

## Getting Started

1. **Install the project**
   - `README.md` contains the primary setup and usage instructions.
   - Use the command line or Python API examples to generate designs.
2. **Configure your environment**
   - Copy `.env.example` to `.env`
   - Add your `OPENAI_API_KEY` or Anthropic key
3. **Run a demo design**
   - `python -m src.cli --design "8-bit counter with reset and enable" --output ./designs`

---

## Core Concepts

- `AgentCoordinator`: Orchestrates the full RTL-to-GDSII workflow.
- `LLMOrchestrator`: Generates Verilog and OpenLane configuration using LLMs.
- `VerilogGenerator`: Cleans, validates, and structures Verilog output.
- `OpenLaneConfigGenerator`: Builds OpenLane-compatible flow configuration.
- `DockerManager`: Executes the OpenLane flow inside Docker containers.
- `ErrorHandler`: Parses errors and applies auto-correction strategies.

---

## Reference Guides

- `docs/ARCHITECTURE.md` — System architecture and component interactions
- `docs/API_REFERENCE.md` — Package API documentation and usage examples
- `docs/DEPLOYMENT.md` — Deployment options for local and cloud environments
- `docs/READTHEDOCS.md` — ReadTheDocs landing page and publishing notes
- `docs/OPENWIKI.md` — GitHub wiki article and knowledge-base content

---

## Developer Resources

- `README.md` — Main project readme
- `pyproject.toml` / `setup.py` — Package configuration
- `tests/` — Automated tests for generator, config, and flow components
- `scripts/` — Utility scripts for containers and environment setup

---

## Community & Contribution

- Fork the repository and create a branch for your feature or fix
- Add / update tests for new behavior
- Submit a pull request with a clear summary and changelog
- Use the `docs/WIKI_SIDEBAR.md` file as a starting point for wiki navigation

---

## Publishing Notes

This file can serve as the landing page for a static documentation site or GitHub Pages site using the `docs/` folder as the source root.
