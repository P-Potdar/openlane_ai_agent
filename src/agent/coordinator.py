"""
Main Agent Coordinator
Orchestrates the entire AI-driven RTL-to-GDSII flow
"""

import logging
from typing import Dict, Any, Optional
from pathlib import Path
from datetime import datetime
import json

from ..agent.llm_orchestrator import LLMOrchestrator, LLMConfig
from ..verilog_generator.generator import VerilogGenerator
from ..openlane_config.config_generator import OpenLaneConfigGenerator, DesignConfig
from ..docker_orchestration.docker_manager import DockerManager, OpenLaneRunner
from ..error_parser.error_handler import ErrorHandler

logger = logging.getLogger(__name__)


class DesignSpecification:
    """Represents a complete design specification"""

    def __init__(
        self,
        name: str,
        description: str,
        clock_period: float = 10.0,
        constraints: Optional[Dict[str, Any]] = None,
    ):
        self.name = name
        self.description = description
        self.clock_period = clock_period
        self.constraints = constraints or {}
        self.created_at = datetime.now()


class AgentCoordinator:
    """Main coordinator for the AI-driven ASIC design flow"""

    def __init__(
        self,
        llm_config: Optional[LLMConfig] = None,
        project_root: Optional[str] = None,
    ):
        """Initialize the agent coordinator"""
        self.project_root = Path(project_root) if project_root else Path.cwd()
        self.project_root.mkdir(parents=True, exist_ok=True)
        
        # Initialize components
        self.llm = LLMOrchestrator(llm_config or LLMConfig())
        self.verilog_gen = VerilogGenerator()
        self.config_gen = OpenLaneConfigGenerator()
        self.docker = DockerManager()
        self.error_handler = ErrorHandler(self.llm)
        self.openlane_runner = OpenLaneRunner(self.docker)
        
        # Flow state
        self.current_design = None
        self.verilog_code = None
        self.config = None
        self.flow_results = None
        
        logger.info(f"Agent coordinator initialized at: {self.project_root}")

    def process_design_request(self, spec: DesignSpecification) -> Dict[str, Any]:
        """
        Process a complete design request from natural language to GDSII
        
        Args:
            spec: Design specification
            
        Returns:
            Dictionary with complete flow results
        """
        logger.info(f"Starting design flow for: {spec.name}")
        
        flow_log = {
            "design_name": spec.name,
            "timestamp": datetime.now().isoformat(),
            "stages": {},
        }
        
        try:
            # Stage 1: Generate Verilog
            logger.info("Stage 1: Generating Verilog code")
            self.verilog_code = self._generate_verilog_stage(spec)
            flow_log["stages"]["verilog_generation"] = {
                "status": "success",
                "code_lines": len(self.verilog_code.split("\n")),
            }
            
            # Stage 2: Generate Configuration
            logger.info("Stage 2: Generating OpenLane configuration")
            self.config = self._generate_config_stage(spec)
            flow_log["stages"]["config_generation"] = {
                "status": "success",
                "config_keys": len(self.config),
            }
            
            # Stage 3: Run OpenLane Flow
            logger.info("Stage 3: Running OpenLane flow")
            self.flow_results = self._run_openlane_stage(spec)
            
            if self.flow_results["return_code"] == 0:
                flow_log["stages"]["openlane_flow"] = {
                    "status": "success",
                    "results": self.flow_results,
                }
                logger.info("Design flow completed successfully")
                flow_log["overall_status"] = "success"
            else:
                # Stage 4: Error Recovery
                logger.info("Stage 4: Handling errors and attempting recovery")
                recovery_result = self._error_recovery_stage(spec)
                flow_log["stages"]["error_recovery"] = recovery_result
                
                if recovery_result["recovered"]:
                    logger.info("Successfully recovered and reran flow")
                    flow_log["overall_status"] = "success_after_recovery"
                else:
                    flow_log["overall_status"] = "failed"
        
        except Exception as e:
            logger.error(f"Design flow failed: {e}", exc_info=True)
            flow_log["overall_status"] = "error"
            flow_log["error"] = str(e)
        
        # Save flow log
        self._save_flow_log(spec.name, flow_log)
        
        return flow_log

    def _generate_verilog_stage(self, spec: DesignSpecification) -> str:
        """Generate Verilog code from specification"""
        logger.info(f"Generating Verilog for: {spec.description}")
        
        # Generate code using LLM
        raw_code = self.llm.generate_verilog(
            spec.description,
            context=spec.constraints,
        )
        
        # Clean and validate
        cleaned_code, is_valid = self.verilog_gen.validate_and_fix(raw_code)
        
        if not is_valid:
            logger.warning("Verilog validation failed, attempting fixes")
            # Could request LLM refinement here
        
        # Save Verilog file
        verilog_path = self.project_root / f"{spec.name}.v"
        with open(verilog_path, "w") as f:
            f.write(cleaned_code)
        
        logger.info(f"Verilog saved to: {verilog_path}")
        return cleaned_code

    def _generate_config_stage(self, spec: DesignSpecification) -> Dict[str, Any]:
        """Generate OpenLane configuration"""
        logger.info("Generating OpenLane configuration")
        
        design_config = DesignConfig(
            design_name=spec.name,
            verilog_files=[f"{spec.name}.v"],
            clock_period=spec.clock_period,
        )
        
        config = self.config_gen.generate_config(design_config)
        
        # Validate configuration
        errors = self.config_gen.validate_config(config)
        if errors:
            logger.warning(f"Configuration validation warnings: {errors}")
        
        # Save configuration
        config_path = self.project_root / "config.json"
        with open(config_path, "w") as f:
            json.dump(config, f, indent=2)
        
        logger.info(f"Configuration saved to: {config_path}")
        return config

    def _run_openlane_stage(self, spec: DesignSpecification) -> Dict[str, Any]:
        """Run OpenLane flow"""
        logger.info("Running OpenLane ASIC flow")
        
        config_path = self.project_root / "config.json"
        
        results = self.openlane_runner.run_complete_flow(
            str(self.project_root),
            str(config_path),
            design_name=spec.name,
        )
        
        return results

    def _error_recovery_stage(self, spec: DesignSpecification) -> Dict[str, Any]:
        """Handle errors and attempt recovery"""
        if not self.flow_results or not self.flow_results.get("stderr"):
            return {"recovered": False, "reason": "no_error_output"}
        
        error_log = self.flow_results["stderr"]
        
        # Analyze errors
        recovery_info = self.error_handler.handle_flow_failure(
            error_log,
            self.verilog_code,
        )
        
        # Check if automatic fixes were applied
        if recovery_info.get("corrections_applied", 0) > 0:
            corrected_code = recovery_info["corrected_code"]
            
            # Save corrected code
            verilog_path = self.project_root / f"{spec.name}_fixed.v"
            with open(verilog_path, "w") as f:
                f.write(corrected_code)
            
            # Retry flow
            if self.error_handler.should_retry():
                self.error_handler.increment_retry()
                logger.info("Retrying OpenLane flow with corrected code")
                
                # Update verilog code and retry
                self.verilog_code = corrected_code
                self.flow_results = self._run_openlane_stage(spec)
                
                recovery_info["recovered"] = self.flow_results["return_code"] == 0
                recovery_info["retry_count"] = self.error_handler.retry_count
            else:
                logger.warning("Max retries reached")
                recovery_info["recovered"] = False
                recovery_info["reason"] = "max_retries_exceeded"
        
        return recovery_info

    def _save_flow_log(self, design_name: str, flow_log: Dict[str, Any]) -> None:
        """Save flow execution log"""
        log_path = self.project_root / f"{design_name}_flow_log.json"
        with open(log_path, "w") as f:
            json.dump(flow_log, f, indent=2)
        
        logger.info(f"Flow log saved to: {log_path}")

    def get_design_summary(self) -> Dict[str, Any]:
        """Get summary of current design"""
        if not self.current_design:
            return {}
        
        return {
            "name": self.current_design.name,
            "description": self.current_design.description,
            "clock_period": self.current_design.clock_period,
            "verilog_lines": len(self.verilog_code.split("\n")) if self.verilog_code else 0,
            "config_keys": len(self.config) if self.config else 0,
            "flow_status": "completed" if self.flow_results else "pending",
        }

    def export_design(self, output_dir: str) -> str:
        """
        Export design files to output directory
        
        Args:
            output_dir: Output directory path
            
        Returns:
            Path to exported files
        """
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)
        
        # Copy results
        if self.flow_results and self.flow_results.get("gds"):
            import shutil
            gds_file = Path(self.flow_results["gds"])
            if gds_file.exists():
                shutil.copy2(gds_file, output_path / "design.gds")
        
        logger.info(f"Design exported to: {output_path}")
        return str(output_path)


def create_agent(project_root: Optional[str] = None) -> AgentCoordinator:
    """Factory function to create agent coordinator"""
    return AgentCoordinator(project_root=project_root)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    
    # Example usage
    agent = create_agent("/tmp/openlane_design")
    
    spec = DesignSpecification(
        name="counter_8bit",
        description="An 8-bit up counter with reset and enable signals",
        clock_period=10.0,
    )
    
    result = agent.process_design_request(spec)
    print("Design flow result:", json.dumps(result, indent=2))
