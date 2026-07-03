# OpenLane AI Agent Documentation

Welcome to the official OpenLane AI Agent documentation page for ReadTheDocs. This page provides a guided overview of the project, installation instructions, usage examples, architecture details, and contributor guidance.

---

## Project Overview

OpenLane AI Agent is an open-source automation framework that combines large language models with the OpenLane RTL-to-GDSII ASIC flow. It translates natural language design descriptions into Verilog, generates OpenLane configuration files, and executes the full ASIC flow inside Docker.

### Why this project exists

- Accelerate ASIC prototyping using AI-generated RTL
- Reduce manual OpenLane configuration effort
- Automate error recovery and flow retries
- Provide a modular framework for research and production

---

## Documentation Sections

### 1. Installation

- Set up Python 3.9+ environment
- Install dependencies from `requirements.txt`
- Configure environment variables with `.env`
- Install the package in editable mode

### 2. Quick Start

Use the CLI or Python API to generate a design from a natural language prompt.

### 3. Architecture

Understand the layered design of the agent, from LLM orchestration to Docker flow execution.

### 4. API Reference

Learn the package API for classes such as `AgentCoordinator`, `LLMOrchestrator`, `VerilogGenerator`, and `OpenLaneConfigGenerator`.

### 5. Deployment

Deploy locally with Docker or package the project for cloud and containerized environments.

### 6. Contribution

Instructions for contributing code, reporting issues, and adding new features.

---

## Getting Started

### Install

```bash
git clone https://github.com/yourusername/openlane_ai_agent.git
cd openlane_ai_agent
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
pip install -e .
```

### Configure

```bash
cp .env.example .env
# Edit .env with your API key and settings
```

### Run Example

```bash
python -m src.cli \
  --design "8-bit counter with reset and enable" \
  --output ./designs \
  --verbose
```

---

## Learn More

Read the rest of the docs in this repository:

- `docs/ARCHITECTURE.md`
- `docs/API_REFERENCE.md`
- `docs/DEPLOYMENT.md`

For complete project documentation, visit the GitHub Wiki:

- `docs/OPENWIKI.md`

---

## Notes for ReadTheDocs

This page is designed to work as a ReadTheDocs landing page. If you publish the repository documentation on ReadTheDocs, set the documentation root to `docs/` or source this file directly.
