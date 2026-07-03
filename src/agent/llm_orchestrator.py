"""
LLM Orchestration Layer
Handles all interactions with OpenAI GPT models via Langchain
"""

import logging
from typing import Optional, Dict, Any, List
from dataclasses import dataclass
import os
from dotenv import load_dotenv

from langchain_openai import ChatOpenAI
from langchain.prompts import ChatPromptTemplate, PromptTemplate
from langchain.chains import LLMChain
from langchain.memory import ConversationBufferMemory

load_dotenv()

logger = logging.getLogger(__name__)


@dataclass
class LLMConfig:
    """Configuration for LLM"""
    model: str = "gpt-4-turbo-preview"
    temperature: float = 0.7
    max_tokens: int = 4096
    top_p: float = 0.9


class LLMOrchestrator:
    """Main orchestrator for LLM interactions"""

    def __init__(self, config: Optional[LLMConfig] = None):
        """Initialize LLM orchestrator with configuration"""
        self.config = config or LLMConfig()
        self.api_key = os.getenv("OPENAI_API_KEY")
        
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY not found in environment variables")
        
        self.llm = ChatOpenAI(
            api_key=self.api_key,
            model=self.config.model,
            temperature=self.config.temperature,
            max_tokens=self.config.max_tokens,
            top_p=self.config.top_p,
        )
        
        self.memory = ConversationBufferMemory(memory_key="chat_history")
        logger.info(f"LLMOrchestrator initialized with model: {self.config.model}")

    def generate_verilog(self, description: str, context: Optional[Dict[str, Any]] = None) -> str:
        """
        Generate Verilog code from natural language description
        
        Args:
            description: Natural language description of the circuit
            context: Additional context or constraints
            
        Returns:
            Generated Verilog code
        """
        context_str = ""
        if context:
            context_str = f"Additional constraints: {context}"
        
        prompt = ChatPromptTemplate.from_template("""
You are an expert hardware designer. Generate high-quality, synthesizable Verilog code for the following design:

Design Description: {description}

{context}

Requirements:
1. Code must be synthesizable by OpenLane
2. Include proper module definition with clear I/O ports
3. Follow Verilog best practices
4. Add meaningful comments
5. Ensure all signals are properly declared
6. Use proper reset and clock domains

Generate ONLY the Verilog code, no explanations.
""")
        
        chain = LLMChain(llm=self.llm, prompt=prompt)
        response = chain.run(description=description, context=context_str)
        logger.info("Verilog code generated successfully")
        return response.strip()

    def generate_config(self, design_specs: Dict[str, Any]) -> str:
        """
        Generate OpenLane configuration from design specifications
        
        Args:
            design_specs: Dictionary containing design specifications
            
        Returns:
            JSON configuration string
        """
        specs_str = "\n".join([f"- {k}: {v}" for k, v in design_specs.items()])
        
        prompt = ChatPromptTemplate.from_template("""
Generate an OpenLane JSON configuration for the following design specifications:

{specs}

The configuration should include:
1. Design name and paths
2. Synthesis parameters (effort level, timing constraints)
3. Place and Route settings
4. Clock configuration
5. Metal layers and spacing rules

Generate ONLY valid JSON, no explanations.
""")
        
        chain = LLMChain(llm=self.llm, prompt=prompt)
        response = chain.run(specs=specs_str)
        logger.info("OpenLane config generated successfully")
        return response.strip()

    def analyze_error(self, error_log: str, verilog_code: str) -> Dict[str, Any]:
        """
        Analyze synthesis/P&R errors and suggest fixes
        
        Args:
            error_log: Error output from OpenLane
            verilog_code: Current Verilog code
            
        Returns:
            Dictionary with analysis and suggestions
        """
        prompt = ChatPromptTemplate.from_template("""
Analyze the following OpenLane error and suggest corrections to the Verilog code:

Error Log:
{error_log}

Current Verilog:
{verilog_code}

Provide:
1. Root cause analysis
2. Specific issue in the code
3. Corrected Verilog snippet
4. Explanation of the fix

Format your response as JSON with keys: root_cause, issue, fix_code, explanation
""")
        
        chain = LLMChain(llm=self.llm, prompt=prompt)
        response = chain.run(error_log=error_log, verilog_code=verilog_code)
        logger.info("Error analysis completed")
        
        # Parse response as JSON (simplified)
        import json
        try:
            return json.loads(response)
        except json.JSONDecodeError:
            return {"analysis": response, "needs_manual_review": True}

    def refine_verilog(self, verilog_code: str, feedback: str) -> str:
        """
        Refine Verilog code based on feedback
        
        Args:
            verilog_code: Current Verilog code
            feedback: Feedback for improvement
            
        Returns:
            Refined Verilog code
        """
        prompt = ChatPromptTemplate.from_template("""
Refine the following Verilog code based on the provided feedback:

Original Verilog:
{verilog_code}

Feedback:
{feedback}

Generate the corrected Verilog code. Output ONLY the code, no explanations.
""")
        
        chain = LLMChain(llm=self.llm, prompt=prompt)
        response = chain.run(verilog_code=verilog_code, feedback=feedback)
        logger.info("Verilog code refined successfully")
        return response.strip()

    def get_design_insights(self, description: str) -> Dict[str, Any]:
        """
        Get design insights and recommendations
        
        Args:
            description: Design description
            
        Returns:
            Dictionary with design insights
        """
        prompt = ChatPromptTemplate.from_template("""
For the following chip design description, provide implementation insights:

{description}

Provide:
1. Recommended clock frequency
2. Suggested register width
3. Memory requirements
4. Power considerations
5. Area optimization tips

Format as JSON.
""")
        
        chain = LLMChain(llm=self.llm, prompt=prompt)
        response = chain.run(description=description)
        logger.info("Design insights generated")
        
        import json
        try:
            return json.loads(response)
        except json.JSONDecodeError:
            return {"insights": response}


class PromptBuilder:
    """Helper class for building complex prompts"""

    @staticmethod
    def build_verilog_prompt(design_req: str, constraints: List[str] = None) -> str:
        """Build a comprehensive Verilog generation prompt"""
        prompt = f"Generate Verilog for: {design_req}\n"
        
        if constraints:
            prompt += "Constraints:\n"
            for constraint in constraints:
                prompt += f"- {constraint}\n"
        
        return prompt

    @staticmethod
    def build_config_prompt(design_name: str, specs: Dict[str, Any]) -> str:
        """Build an OpenLane config generation prompt"""
        prompt = f"Generate OpenLane config for design '{design_name}':\n"
        for key, value in specs.items():
            prompt += f"{key}: {value}\n"
        
        return prompt


if __name__ == "__main__":
    # Example usage
    logging.basicConfig(level=logging.INFO)
    
    orchestrator = LLMOrchestrator()
    
    # Generate Verilog
    verilog = orchestrator.generate_verilog(
        "An 8-bit counter with reset and enable signals"
    )
    print("Generated Verilog:\n", verilog)
