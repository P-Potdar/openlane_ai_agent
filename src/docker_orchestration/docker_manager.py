"""
Docker Orchestration for OpenLane
Manages Docker containers and runs the ASIC flow
"""

import subprocess
import logging
import json
import re
from typing import Optional, Dict, Any, List, Tuple
from pathlib import Path
from dataclasses import dataclass
import os

logger = logging.getLogger(__name__)


@dataclass
class DockerConfig:
    """Docker configuration"""
    image: str = "efabless/openlane2:latest"
    mount_path: str = "/designs"
    interactive: bool = False
    remove_after_exit: bool = True


@dataclass
class FlowOptions:
    """OpenLane flow options"""
    steps: Optional[List[str]] = None  # Specific steps to run
    timeout: int = 3600  # 1 hour default
    verbose: bool = True
    export_gds: bool = True


class DockerManager:
    """Manages Docker operations for OpenLane"""

    def __init__(self, config: Optional[DockerConfig] = None):
        """Initialize Docker manager"""
        self.config = config or DockerConfig()
        self.container_id = None
        self._verify_docker()
        logger.info("Docker manager initialized")

    def _verify_docker(self) -> bool:
        """Verify Docker is installed and running"""
        try:
            result = subprocess.run(
                ["docker", "--version"],
                capture_output=True,
                text=True,
            )
            if result.returncode != 0:
                raise RuntimeError("Docker not available")
            logger.info(f"Docker verified: {result.stdout.strip()}")
            return True
        except FileNotFoundError:
            logger.error("Docker not found in PATH")
            raise RuntimeError("Docker is not installed")

    def pull_image(self) -> bool:
        """Pull the OpenLane Docker image"""
        try:
            logger.info(f"Pulling Docker image: {self.config.image}")
            result = subprocess.run(
                ["docker", "pull", self.config.image],
                capture_output=True,
                text=True,
            )
            
            if result.returncode == 0:
                logger.info("Image pulled successfully")
                return True
            else:
                logger.error(f"Failed to pull image: {result.stderr}")
                return False
        except Exception as e:
            logger.error(f"Error pulling image: {e}")
            return False

    def run_flow(
        self,
        design_path: str,
        config_file: str,
        flow_options: Optional[FlowOptions] = None,
    ) -> Tuple[int, str, str]:
        """
        Run OpenLane flow in Docker
        
        Args:
            design_path: Path to design directory
            config_file: Path to config.json
            flow_options: Flow execution options
            
        Returns:
            Tuple of (return_code, stdout, stderr)
        """
        flow_options = flow_options or FlowOptions()
        design_path = Path(design_path).resolve()
        
        if not design_path.exists():
            raise ValueError(f"Design path does not exist: {design_path}")
        
        # Build Docker command
        cmd = self._build_docker_command(
            str(design_path),
            config_file,
            flow_options,
        )
        
        logger.info(f"Running OpenLane flow: {' '.join(cmd)}")
        
        try:
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=flow_options.timeout,
            )
            
            logger.info(f"OpenLane flow completed with return code: {result.returncode}")
            
            if result.returncode != 0:
                logger.error(f"Flow error: {result.stderr}")
            
            return result.returncode, result.stdout, result.stderr
        
        except subprocess.TimeoutExpired:
            logger.error(f"Flow timeout after {flow_options.timeout} seconds")
            return -1, "", "Flow execution timed out"
        except Exception as e:
            logger.error(f"Error running flow: {e}")
            return -1, "", str(e)

    def _build_docker_command(
        self,
        design_path: str,
        config_file: str,
        flow_options: FlowOptions,
    ) -> List[str]:
        """Build Docker run command"""
        cmd = [
            "docker",
            "run",
            "--rm",
            "-v", f"{design_path}:{self.config.mount_path}",
            "-v", "/tmp:/tmp",
            self.config.image,
            "openlane",
        ]
        
        # Add config file
        config_name = Path(config_file).name
        cmd.extend(["--config", f"{self.config.mount_path}/{config_name}"])
        
        # Add specific steps if provided
        if flow_options.steps:
            cmd.extend(["--steps"] + flow_options.steps)
        
        # Add verbose flag
        if flow_options.verbose:
            cmd.append("-v")
        
        return cmd

    def extract_results(
        self,
        design_path: str,
        run_name: str = "openlane_run",
    ) -> Dict[str, Any]:
        """
        Extract results from completed flow
        
        Args:
            design_path: Path to design directory
            run_name: Name of the run directory
            
        Returns:
            Dictionary with results
        """
        design_path = Path(design_path)
        run_path = design_path / "runs" / run_name
        
        results = {
            "gds": None,
            "lef": None,
            "verilog": None,
            "reports": {},
        }
        
        if not run_path.exists():
            logger.warning(f"Run directory not found: {run_path}")
            return results
        
        # Find GDS file
        gds_files = list(run_path.glob("**/*.gds"))
        if gds_files:
            results["gds"] = str(gds_files[0])
        
        # Find LEF file
        lef_files = list(run_path.glob("**/*.lef"))
        if lef_files:
            results["lef"] = str(lef_files[0])
        
        # Find final Verilog
        verilog_files = list(run_path.glob("**/*.v"))
        if verilog_files:
            results["verilog"] = str(verilog_files[0])
        
        # Extract reports
        reports_path = run_path / "reports"
        if reports_path.exists():
            results["reports"] = self._parse_reports(reports_path)
        
        logger.info(f"Extracted results from: {run_path}")
        return results

    def _parse_reports(self, reports_path: Path) -> Dict[str, Any]:
        """Parse OpenLane reports"""
        reports = {}
        
        # Parse timing report
        timing_file = reports_path / "06-final-timing.rpt"
        if timing_file.exists():
            reports["timing"] = self._parse_timing_report(timing_file)
        
        # Parse area report
        area_file = reports_path / "06-final-area.rpt"
        if area_file.exists():
            reports["area"] = self._parse_area_report(area_file)
        
        # Parse power report
        power_file = reports_path / "06-final-power.rpt"
        if power_file.exists():
            reports["power"] = self._parse_power_report(power_file)
        
        return reports

    def _parse_timing_report(self, filepath: Path) -> Dict[str, Any]:
        """Parse timing report"""
        # Simplified parsing - in production, use proper report parsing
        with open(filepath, "r") as f:
            content = f.read()
        
        return {
            "file": str(filepath),
            "summary": content[:500],  # First 500 chars as summary
        }

    def _parse_area_report(self, filepath: Path) -> Dict[str, Any]:
        """Parse area report"""
        with open(filepath, "r") as f:
            content = f.read()
        
        return {
            "file": str(filepath),
            "summary": content[:500],
        }

    def _parse_power_report(self, filepath: Path) -> Dict[str, Any]:
        """Parse power report"""
        with open(filepath, "r") as f:
            content = f.read()
        
        return {
            "file": str(filepath),
            "summary": content[:500],
        }

    def get_container_logs(self) -> str:
        """Get logs from running container"""
        if not self.container_id:
            logger.warning("No active container")
            return ""
        
        try:
            result = subprocess.run(
                ["docker", "logs", self.container_id],
                capture_output=True,
                text=True,
            )
            return result.stdout
        except Exception as e:
            logger.error(f"Error getting logs: {e}")
            return ""

    def stop_container(self) -> bool:
        """Stop running container"""
        if not self.container_id:
            return True
        
        try:
            subprocess.run(
                ["docker", "stop", self.container_id],
                capture_output=True,
            )
            logger.info(f"Container stopped: {self.container_id}")
            self.container_id = None
            return True
        except Exception as e:
            logger.error(f"Error stopping container: {e}")
            return False


class OpenLaneRunner:
    """High-level interface for running OpenLane"""

    def __init__(self, docker_manager: Optional[DockerManager] = None):
        """Initialize OpenLane runner"""
        self.docker = docker_manager or DockerManager()

    def run_complete_flow(
        self,
        design_path: str,
        config_file: str,
        design_name: str = "rtl_design",
    ) -> Dict[str, Any]:
        """
        Run complete OpenLane flow
        
        Args:
            design_path: Path to design directory
            config_file: Path to config.json
            design_name: Name of the design
            
        Returns:
            Dictionary with flow results
        """
        logger.info(f"Starting complete flow for: {design_name}")
        
        # Run flow
        return_code, stdout, stderr = self.docker.run_flow(
            design_path,
            config_file,
            FlowOptions(verbose=True),
        )
        
        # Extract results
        results = self.docker.extract_results(design_path, f"{design_name}_run")
        results["return_code"] = return_code
        results["stdout"] = stdout
        results["stderr"] = stderr
        
        if return_code != 0:
            logger.error(f"Flow failed with return code: {return_code}")
        else:
            logger.info("Flow completed successfully")
        
        return results


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    
    manager = DockerManager()
    manager.pull_image()
