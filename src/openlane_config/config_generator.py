"""
OpenLane Configuration Generator
Generates OpenLane-compatible JSON configurations
"""

import json
import logging
from typing import Dict, Any, Optional, List
from pathlib import Path
from dataclasses import dataclass, asdict

logger = logging.getLogger(__name__)


@dataclass
class SynthesisConfig:
    """Synthesis configuration parameters"""
    synth_strategy: str = "DELAY 0"
    synth_max_fanout: int = 4
    synth_driving_cell: str = "sky130_fd_sc_hd__buf_1"
    synth_timing_driven: bool = True


@dataclass
class PlaceRouteConfig:
    """Place and Route configuration"""
    global_placement_density: float = 0.55
    placement_density: float = 0.8
    routing_layer_adjustment: float = 0.5
    max_slew_violation: int = 0


@dataclass
class ClockConfig:
    """Clock configuration"""
    clock_period: float = 10.0
    clock_port: str = "clk"
    clock_tree_buffer: str = "sky130_fd_sc_hd__buf_1"


@dataclass
class DesignConfig:
    """Complete design configuration"""
    design_name: str
    verilog_files: List[str]
    clock_port: str = "clk"
    clock_period: float = 10.0
    pdk: str = "sky130A"
    standard_cell_library: str = "sky130_fd_sc_hd"
    macro_placement: Optional[Dict[str, Any]] = None
    initial_clock_tree_path: Optional[str] = None
    timing_scripts: Optional[List[str]] = None
    

class OpenLaneConfigGenerator:
    """Generates OpenLane configuration files"""

    def __init__(self):
        self.sky130_defaults = {
            "FP_SIZING": "relative",
            "FP_ASPECT_RATIO": 1.0,
            "FP_CORE_UTIL": 50,
            "FP_PDN_CORE_RING": True,
            "FP_PDN_LOWER_LAYER": "met1",
            "FP_PDN_UPPER_LAYER": "met4",
            "RT_MAX_LAYER": "met5",
            "RT_MIN_LAYER": "met1",
            "VIAS_REDUCE_EFFORT": 1,
            "QUIT_ON_TIMING_VIOLATIONS": False,
            "QUIT_ON_LVS_ERROR": False,
            "QUIT_ON_DRC_ERROR": True,
            "LEC_ENABLE": False,
            "USE_ARC_ANTENNA_CHECK": True,
            "PL_RANDOM_INITIAL_PLACEMENT": False,
            "PL_RESIZER_HOLD_SLACK_MARGIN": 0.1,
            "PL_RESIZER_SETUP_SLACK_MARGIN": 0.05,
            "GLB_RESIZER_TIMING_OPTIMIZATIONS": True,
            "CLOCK_TREE_SYNTH": True,
            "CTS_CLK_BUFFER_LIST": [
                "sky130_fd_sc_hd__clkbuf_1",
                "sky130_fd_sc_hd__clkbuf_2",
                "sky130_fd_sc_hd__clkbuf_4",
                "sky130_fd_sc_hd__clkbuf_8",
            ],
        }

    def generate_config(
        self,
        design: DesignConfig,
        synth_config: Optional[SynthesisConfig] = None,
        pnr_config: Optional[PlaceRouteConfig] = None,
        clock_config: Optional[ClockConfig] = None,
    ) -> Dict[str, Any]:
        """
        Generate complete OpenLane configuration
        
        Args:
            design: Design configuration
            synth_config: Synthesis parameters
            pnr_config: Place and Route parameters
            clock_config: Clock configuration
            
        Returns:
            Configuration dictionary
        """
        synth_config = synth_config or SynthesisConfig()
        pnr_config = pnr_config or PlaceRouteConfig()
        clock_config = clock_config or ClockConfig()

        config = {
            # Design configuration
            "DESIGN_NAME": design.design_name,
            "VERILOG_FILES": design.verilog_files,
            "CLOCK_PORT": design.clock_port,
            "CLOCK_PERIOD": design.clock_period,
            "PDK": design.pdk,
            "CELL_PAD": 8,
            
            # Synthesis configuration
            "SYNTH_STRATEGY": synth_config.synth_strategy,
            "SYNTH_MAX_FANOUT": synth_config.synth_max_fanout,
            "SYNTH_DRIVING_CELL": synth_config.synth_driving_cell,
            "SYNTH_TIMING_DERATE": 5,
            
            # Floorplan configuration
            "FP_SIZING": "relative",
            "FP_ASPECT_RATIO": 1.0,
            "FP_CORE_UTIL": 50,
            "FP_MARGIN_CORE": 10,
            
            # PDN configuration
            "FP_PDN_CORE_RING": True,
            "FP_PDN_LOWER_LAYER": "met1",
            "FP_PDN_UPPER_LAYER": "met4",
            
            # Placement configuration
            "PL_RANDOM_INITIAL_PLACEMENT": False,
            "PL_TIME_DRIVEN": True,
            "PL_TARGET_DENSITY": pnr_config.global_placement_density,
            
            # Routing configuration
            "RT_MAX_LAYER": "met5",
            "RT_MIN_LAYER": "met1",
            "GRT_ALLOW_CONGESTION": False,
            
            # Clock Tree Synthesis
            "CLOCK_TREE_SYNTH": True,
            "CTS_TARGET_SKEW": 200,
            
            # DRC/LVS
            "QUIT_ON_DRC_ERROR": False,
            "QUIT_ON_LVS_ERROR": False,
            "QUIT_ON_TIMING_VIOLATIONS": False,
            
            # Timing
            "SETUP_TIME": 0,
            "HOLD_TIME": 0,
            "SETUP_SLACK": 0,
            "HOLD_SLACK": 0,
        }
        
        # Merge with sky130-specific defaults
        config.update(self.sky130_defaults)
        
        logger.info(f"Generated OpenLane config for design: {design.design_name}")
        return config

    def generate_config_json(
        self,
        design: DesignConfig,
        output_path: Path,
        **kwargs,
    ) -> Path:
        """
        Generate and write config.json
        
        Args:
            design: Design configuration
            output_path: Path to write config.json
            **kwargs: Additional arguments for config generation
            
        Returns:
            Path to generated config file
        """
        config = self.generate_config(design, **kwargs)
        
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(output_path, "w") as f:
            json.dump(config, f, indent=2)
        
        logger.info(f"OpenLane config written to: {output_path}")
        return output_path

    def generate_config_tcl(
        self,
        design: DesignConfig,
        output_path: Path,
        **kwargs,
    ) -> Path:
        """
        Generate OpenLane config in TCL format
        
        Args:
            design: Design configuration
            output_path: Path to write config.tcl
            **kwargs: Additional arguments
            
        Returns:
            Path to generated TCL file
        """
        config = self.generate_config(design, **kwargs)
        
        tcl_content = "# OpenLane Configuration\n\n"
        
        for key, value in config.items():
            if isinstance(value, str):
                tcl_content += f'set {key} "{value}"\n'
            elif isinstance(value, bool):
                tcl_content += f'set {key} {str(value).lower()}\n'
            elif isinstance(value, list):
                tcl_content += f'set {key} {{{" ".join(map(str, value))}}}\n'
            else:
                tcl_content += f'set {key} {value}\n'
        
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(output_path, "w") as f:
            f.write(tcl_content)
        
        logger.info(f"OpenLane TCL config written to: {output_path}")
        return output_path

    def merge_configs(
        self,
        base_config: Dict[str, Any],
        override_config: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Merge two configurations
        
        Args:
            base_config: Base configuration
            override_config: Configuration to override with
            
        Returns:
            Merged configuration
        """
        result = base_config.copy()
        result.update(override_config)
        return result

    def validate_config(self, config: Dict[str, Any]) -> List[str]:
        """
        Validate OpenLane configuration
        
        Args:
            config: Configuration to validate
            
        Returns:
            List of validation errors (empty if valid)
        """
        errors = []
        
        required_keys = ["DESIGN_NAME", "VERILOG_FILES", "CLOCK_PERIOD"]
        
        for key in required_keys:
            if key not in config:
                errors.append(f"Missing required key: {key}")
        
        # Validate value ranges
        if "CLOCK_PERIOD" in config:
            if config["CLOCK_PERIOD"] <= 0:
                errors.append("CLOCK_PERIOD must be positive")
        
        if "FP_CORE_UTIL" in config:
            if not (0 < config["FP_CORE_UTIL"] <= 100):
                errors.append("FP_CORE_UTIL must be between 0 and 100")
        
        return errors


class ConfigBuilder:
    """Builder pattern for creating configurations"""

    def __init__(self, design_name: str):
        self.design_name = design_name
        self.config = {"DESIGN_NAME": design_name}

    def set_clock(self, port: str, period: float) -> "ConfigBuilder":
        """Set clock configuration"""
        self.config["CLOCK_PORT"] = port
        self.config["CLOCK_PERIOD"] = period
        return self

    def set_verilog_files(self, files: List[str]) -> "ConfigBuilder":
        """Set Verilog files"""
        self.config["VERILOG_FILES"] = files
        return self

    def set_core_util(self, util: float) -> "ConfigBuilder":
        """Set core utilization"""
        self.config["FP_CORE_UTIL"] = util
        return self

    def set_pdk(self, pdk: str) -> "ConfigBuilder":
        """Set PDK"""
        self.config["PDK"] = pdk
        return self

    def add_option(self, key: str, value: Any) -> "ConfigBuilder":
        """Add custom option"""
        self.config[key] = value
        return self

    def build(self) -> Dict[str, Any]:
        """Build configuration"""
        return self.config


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    
    generator = OpenLaneConfigGenerator()
    
    design = DesignConfig(
        design_name="test_design",
        verilog_files=["design.v"],
        clock_period=10.0,
    )
    
    config = generator.generate_config(design)
    print(json.dumps(config, indent=2))
