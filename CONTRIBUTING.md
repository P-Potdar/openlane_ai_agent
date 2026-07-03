# Contributing to OpenLane AI Agent

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the project.

## Code of Conduct

Be respectful, inclusive, and constructive in all interactions.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/yourusername/openlane_ai_agent.git`
3. Create a branch: `git checkout -b feature/your-feature`
4. Set up development environment:

```bash
cd openlane_ai_agent
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install -e ".[dev]"
```

## Development Workflow

### Code Style

- Follow PEP 8
- Use type hints
- Max line length: 100 characters
- Use descriptive variable names

### Running Code Quality Checks

```bash
# Format code
black src/

# Sort imports
isort src/

# Lint
flake8 src/

# Type checking
mypy src/
```

### Running Tests

```bash
# All tests
pytest

# With coverage
pytest --cov=src --cov-report=html

# Specific test
pytest tests/test_verilog_generator.py::test_valid_module_syntax -v
```

## Commit Guidelines

- Write clear, descriptive commit messages
- Reference issues when relevant: `Fixes #123`
- Keep commits focused and atomic

Example:
```
Add error recovery for timing violations

- Add timing error detection in error parser
- Implement automatic constraint relaxation
- Add tests for timing recovery
Fixes #45
```

## Pull Request Process

1. Update `README.md` with any new features
2. Add/update tests for new functionality
3. Ensure all tests pass: `pytest`
4. Run code quality checks: `black`, `flake8`, `mypy`
5. Write clear PR description
6. Link related issues
7. Request review from maintainers

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #123

## Testing
- [ ] Added new tests
- [ ] All tests pass
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Documentation updated
- [ ] No new warnings generated
```

## Areas for Contribution

### High Priority
- [ ] Support for additional PDKs (TSMC, Intel)
- [ ] Enhanced error recovery strategies
- [ ] Performance optimization
- [ ] Documentation improvements

### Medium Priority
- [ ] Web UI for visualization
- [ ] Batch processing support
- [ ] Advanced timing optimization
- [ ] Integration with EDA tools

### Community Contributions Welcome
- Bug reports and fixes
- Documentation improvements
- Example designs
- Test cases
- Performance optimizations

## Reporting Bugs

Create an issue with:
1. Clear title
2. Description of bug
3. Steps to reproduce
4. Expected vs actual behavior
5. Environment details
6. Code snippet if applicable

## Feature Requests

Include:
1. Clear description
2. Use case/motivation
3. Proposed implementation
4. Potential alternatives
5. Impact assessment

## Documentation

- Update docstrings in code
- Follow Google-style docstrings
- Add examples for new features
- Update README.md as needed

## Development Tips

### Debugging
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Testing with Sample Designs
```bash
python -m src.cli \
  --design "8-bit counter" \
  --output ./test_designs \
  --verbose
```

### Docker Development
```bash
# Pull latest OpenLane image
docker pull efabless/openlane2:latest

# Run with custom settings
docker run -v $(pwd):/designs efabless/openlane2:latest
```

## Performance Guidelines

- Minimize LLM API calls
- Cache configurations when possible
- Profile code before optimizing
- Use async for I/O operations

## Security

- Never commit API keys
- Use environment variables for secrets
- Validate all external inputs
- Report security issues privately

## Questions?

- Open an issue for questions
- Check existing issues first
- Read documentation carefully
- Ask in GitHub Discussions

## Recognition

Contributors will be:
- Listed in README.md
- Credited in release notes
- Given appropriate permissions for major contributions

Thank you for making OpenLane AI Agent better! 🚀
