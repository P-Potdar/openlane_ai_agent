from setuptools import setup, find_packages

with open("README.md", "r", encoding="utf-8") as fh:
    long_description = fh.read()

setup(
    name="openlane-ai-agent",
    version="0.1.0",
    author="ASIC Design Automation Team",
    description="An AI-powered agent for automating OpenLane RTL-to-GDSII flow",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/yourusername/openlane_ai_agent",
    packages=find_packages(where="src"),
    package_dir={"": "src"},
    classifiers=[
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
        "License :: OSI Approved :: MIT License",
        "Operating System :: OS Independent",
    ],
    python_requires=">=3.9",
    install_requires=[
        "openai>=1.3.0",
        "langchain>=0.1.0",
        "langchain-openai>=0.0.7",
        "python-dotenv>=1.0.0",
        "pyyaml>=6.0",
        "pydantic>=2.0",
        "docker>=6.0.0",
        "pytest>=7.0.0",
    ],
)
