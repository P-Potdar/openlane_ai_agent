# Deployment & Setup Guide

## Quick Start (5 minutes)

### Prerequisites
- Python 3.9 or higher
- Docker (for OpenLane flow)
- OpenAI API key or Anthropic API key

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/openlane_ai_agent.git
cd openlane_ai_agent

# 2. Create virtual environment
python -m venv venv

# On Windows
venv\Scripts\activate

# On Linux/Mac
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Setup environment
cp .env.example .env
# Edit .env and add your OpenAI API key
```

### First Run

```bash
python -m src.cli \
  --design "8-bit counter with reset and enable" \
  --output ./my_first_design \
  --verbose
```

## Production Deployment

### Docker Deployment

#### Build Docker Image

Create `Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    docker.io \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Expose port for API
EXPOSE 5000

# Default command
CMD ["python", "-m", "src.cli", "--help"]
```

Build and run:
```bash
docker build -t openlane-ai-agent:latest .
docker run -it \
  -e OPENAI_API_KEY=$OPENAI_API_KEY \
  -v $(pwd)/designs:/app/designs \
  openlane-ai-agent:latest \
  python -m src.cli --design "8-bit counter" --output ./designs
```

### Kubernetes Deployment

Create `k8s-deployment.yaml`:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: openlane-ai-agent
spec:
  replicas: 3
  selector:
    matchLabels:
      app: openlane-ai-agent
  template:
    metadata:
      labels:
        app: openlane-ai-agent
    spec:
      containers:
      - name: agent
        image: openlane-ai-agent:latest
        env:
        - name: OPENAI_API_KEY
          valueFrom:
            secretKeyRef:
              name: openai-secret
              key: api-key
        - name: LOG_LEVEL
          value: "INFO"
        resources:
          requests:
            memory: "2Gi"
            cpu: "1"
          limits:
            memory: "4Gi"
            cpu: "2"
        volumeMounts:
        - name: designs
          mountPath: /app/designs
      volumes:
      - name: designs
        persistentVolumeClaim:
          claimName: designs-pvc
```

Deploy:
```bash
kubectl apply -f k8s-deployment.yaml
```

### Cloud Deployment (AWS)

#### Using AWS EC2

```bash
# Launch instance
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type g4dn.xlarge \
  --key-name mykey

# SSH and setup
ssh -i mykey.pem ec2-user@<instance-ip>

# Clone and setup
git clone https://github.com/yourusername/openlane_ai_agent.git
cd openlane_ai_agent
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Configure environment
cat > .env << EOF
OPENAI_API_KEY=<your-key>
OPENAI_MODEL=gpt-4-turbo-preview
EOF

# Run
python -m src.cli --design "design description" --output ./designs
```

#### Using AWS Lambda + API Gateway

See [AWS Lambda integration guide](docs/AWS_LAMBDA.md) (coming soon)

## Development Environment

### With VS Code

1. Install extensions:
   - Python
   - Pylance
   - Docker

2. Configure `.vscode/settings.json`:
```json
{
    "python.defaultInterpreterPath": "${workspaceFolder}/venv/bin/python",
    "python.linting.enabled": true,
    "python.linting.pylintEnabled": true,
    "python.formatting.provider": "black",
    "[python]": {
        "editor.formatOnSave": true,
        "editor.defaultFormatter": "ms-python.python"
    }
}
```

3. Create `.vscode/launch.json`:
```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Python: CLI",
            "type": "python",
            "request": "launch",
            "module": "src.cli",
            "args": [
                "--design",
                "8-bit counter",
                "--output",
                "./test_designs",
                "--verbose"
            ]
        }
    ]
}
```

### With PyCharm

1. Configure interpreter: `Settings > Project > Python Interpreter`
2. Select `venv/bin/python`
3. Configure run configuration with CLI arguments

## Configuration Management

### Environment Variables

```bash
# Required
OPENAI_API_KEY=sk-...

# Optional (with defaults)
OPENAI_MODEL=gpt-4-turbo-preview
OPENAI_TEMPERATURE=0.7
OPENLANE_DOCKER_IMAGE=efabless/openlane2:latest
OPENLANE_PDK=sky130A
LOG_LEVEL=INFO
MAX_RETRIES=3
```

### Configuration Files

Create `config/custom_config.yaml`:
```yaml
llm:
  model: gpt-4-turbo-preview
  temperature: 0.7
  max_tokens: 4096

openlane:
  docker_image: efabless/openlane2:latest
  pdk: sky130A
  timeout: 3600

design:
  default_clock_period: 10.0
  default_core_util: 50

logging:
  level: INFO
  format: "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
```

Load in code:
```python
import yaml

with open("config/custom_config.yaml") as f:
    config = yaml.safe_load(f)
```

## Performance Tuning

### Memory Optimization

```python
# Reduce max tokens for faster responses
llm_config = LLMConfig(max_tokens=2048)

# Use streaming for large outputs
response = llm.generate_verilog(desc, stream=True)
```

### Parallel Processing

```python
from concurrent.futures import ThreadPoolExecutor

def process_designs(designs):
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = executor.map(process_one_design, designs)
    return list(results)
```

### Caching

```python
from functools import lru_cache

@lru_cache(maxsize=100)
def get_llm_response(prompt):
    return llm.generate(prompt)
```

## Monitoring & Logging

### Structured Logging

```python
import logging
from pythonjsonlogger import jsonlogger

logHandler = logging.StreamHandler()
formatter = jsonlogger.JsonFormatter()
logHandler.setFormatter(formatter)

logger = logging.getLogger()
logger.addHandler(logHandler)
```

### Metrics Collection

```python
import time
from datetime import datetime

metrics = {
    "design_name": spec.name,
    "timestamp": datetime.now().isoformat(),
    "verilog_generation_time": 0,
    "config_generation_time": 0,
    "openlane_execution_time": 0,
    "total_time": 0
}

start = time.time()
# ... run flow ...
metrics["total_time"] = time.time() - start
```

## Troubleshooting

### Common Issues

#### Docker not found
```bash
# Install Docker
# Linux: curl -fsSL https://get.docker.com -o get-docker.sh | sh
# Windows: Download from https://www.docker.com/products/docker-desktop
```

#### OpenAI API errors
```bash
# Verify API key
echo $OPENAI_API_KEY

# Check API key validity
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

#### Memory issues
```python
# Reduce design complexity
# Use smaller models
# Increase timeout
```

## Backup & Recovery

### Backup Design Files

```bash
# Backup designs
tar -czf designs_backup_$(date +%s).tar.gz designs/

# Backup environment
cp .env .env.backup
```

### Version Control

```bash
# Tag releases
git tag -a v0.1.0 -m "Release version 0.1.0"
git push origin v0.1.0

# Branch for features
git checkout -b feature/new-feature
```

## Security Best Practices

### API Key Management

```bash
# Never commit API keys
echo ".env" >> .gitignore

# Use environment variables in production
export OPENAI_API_KEY="your-key"

# Rotate keys regularly
```

### Input Validation

```python
# Validate user input
if not isinstance(spec.name, str) or len(spec.name) == 0:
    raise ValueError("Invalid design name")

if not (0 < spec.clock_period < 1000):
    raise ValueError("Clock period out of range")
```

### Access Control

```python
# Implement authentication if exposing via API
from functools import wraps

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        # Check API key
        if not verify_api_key():
            abort(401)
        return f(*args, **kwargs)
    return decorated
```

## Support Resources

- Documentation: [docs/](docs/)
- Examples: [examples/](examples/)
- Issues: [GitHub Issues](https://github.com/yourusername/openlane_ai_agent/issues)
- Discussions: [GitHub Discussions](https://github.com/yourusername/openlane_ai_agent/discussions)

## Next Steps

1. ✅ Install and test locally
2. ✅ Understand architecture
3. ✅ Run example designs
4. ✅ Customize for your needs
5. ✅ Deploy to production
6. ✅ Monitor and optimize

For detailed instructions, see specific deployment guide in `docs/` folder.
