"""
Verilog Code Generator
Converts LLM output to valid, synthesizable Verilog
"""

import re
import logging
from typing import Optional, List, Dict, Any
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass
class VerilogModule:
    """Represents a Verilog module"""
    name: str
    ports: Dict[str, str]
    parameters: Dict[str, Any]
    code: str


class VerilogValidator:
    """Validates Verilog code syntax and structure"""

    def __init__(self):
        self.errors = []
        self.warnings = []

    def validate(self, code: str) -> bool:
        """
        Validate Verilog code
        
        Args:
            code: Verilog code to validate
            
        Returns:
            True if valid, False otherwise
        """
        self.errors = []
        self.warnings = []
        
        checks = [
            self._check_module_syntax,
            self._check_port_declarations,
            self._check_signal_declarations,
            self._check_always_blocks,
            self._check_module_closure,
        ]
        
        for check in checks:
            if not check(code):
                logger.warning(f"Validation check failed: {check.__name__}")
        
        return len(self.errors) == 0

    def _check_module_syntax(self, code: str) -> bool:
        """Check basic module syntax"""
        if "module " not in code:
            self.errors.append("Missing module declaration")
            return False
        
        if not re.search(r"module\s+\w+\s*\(", code):
            self.errors.append("Invalid module declaration syntax")
            return False
        
        return True

    def _check_port_declarations(self, code: str) -> bool:
        """Check port declarations"""
        # Extract ports
        port_pattern = r"(?:input|output|inout)\s+(?:reg|wire)?\s*(?:\[\d+:\d+\])?\s+\w+"
        ports = re.findall(port_pattern, code)
        
        if not ports:
            self.warnings.append("No ports declared")
        
        return True

    def _check_signal_declarations(self, code: str) -> bool:
        """Check signal declarations"""
        # Look for undeclared signals
        # This is a simplified check
        return True

    def _check_always_blocks(self, code: str) -> bool:
        """Check always block syntax"""
        always_blocks = re.findall(r"always\s*@\s*\([^)]+\)", code)
        
        for block in always_blocks:
            if "begin" not in code[code.find(block):]:
                self.warnings.append(f"Possible missing 'begin' after {block}")
        
        return True

    def _check_module_closure(self, code: str) -> bool:
        """Check if module is properly closed"""
        module_count = code.count("module")
        endmodule_count = code.count("endmodule")
        
        if module_count != endmodule_count:
            self.errors.append(f"Module/endmodule mismatch: {module_count} modules, {endmodule_count} endmodules")
            return False
        
        return True

    def get_errors(self) -> List[str]:
        """Get validation errors"""
        return self.errors

    def get_warnings(self) -> List[str]:
        """Get validation warnings"""
        return self.warnings


class VerilogGenerator:
    """Generates and processes Verilog code"""

    def __init__(self):
        self.validator = VerilogValidator()

    def clean_code(self, code: str) -> str:
        """
        Clean LLM-generated code
        
        Args:
            code: Raw code from LLM
            
        Returns:
            Cleaned Verilog code
        """
        # Remove markdown code blocks if present
        code = re.sub(r"```verilog\n?", "", code)
        code = re.sub(r"```\n?", "", code)
        
        # Remove leading/trailing whitespace
        code = code.strip()
        
        # Fix common formatting issues
        code = self._fix_formatting(code)
        
        return code

    def _fix_formatting(self, code: str) -> str:
        """Fix common formatting issues"""
        lines = code.split("\n")
        fixed_lines = []
        
        for line in lines:
            # Remove trailing whitespace
            line = line.rstrip()
            
            # Fix spacing around operators
            line = re.sub(r"\s*=\s*", " = ", line)
            line = re.sub(r"\s*<=\s*", " <= ", line)
            
            fixed_lines.append(line)
        
        return "\n".join(fixed_lines)

    def extract_module(self, code: str) -> Optional[VerilogModule]:
        """
        Extract module information from Verilog code
        
        Args:
            code: Verilog code
            
        Returns:
            VerilogModule object or None
        """
        # Extract module name
        module_match = re.search(r"module\s+(\w+)\s*\(", code)
        if not module_match:
            logger.error("Could not extract module name")
            return None
        
        module_name = module_match.group(1)
        
        # Extract ports
        ports = self._extract_ports(code)
        
        # Extract parameters
        parameters = self._extract_parameters(code)
        
        return VerilogModule(
            name=module_name,
            ports=ports,
            parameters=parameters,
            code=code,
        )

    def _extract_ports(self, code: str) -> Dict[str, str]:
        """Extract port declarations"""
        ports = {}
        
        # Simple regex-based extraction
        port_pattern = r"(?:input|output|inout)\s+(?:reg|wire)?\s*(?:\[(\d+):(\d+)\])?\s+(\w+)"
        matches = re.finditer(port_pattern, code)
        
        for match in matches:
            msb, lsb, name = match.groups()
            if msb and lsb:
                ports[name] = f"[{msb}:{lsb}]"
            else:
                ports[name] = "bit"
        
        return ports

    def _extract_parameters(self, code: str) -> Dict[str, Any]:
        """Extract parameter declarations"""
        parameters = {}
        
        param_pattern = r"parameter\s+(\w+)\s*=\s*(.+?)(?:;|,)"
        matches = re.finditer(param_pattern, code)
        
        for match in matches:
            name, value = match.groups()
            parameters[name] = value.strip()
        
        return parameters

    def generate_testbench(self, module: VerilogModule) -> str:
        """
        Generate a basic testbench for the module
        
        Args:
            module: VerilogModule object
            
        Returns:
            Testbench Verilog code
        """
        tb_code = f"""
`timescale 1ns/1ps

module tb_{module.name}();
    reg clk, reset;
    
    // Port instantiation would go here
    {module.name} uut (
"""
        
        # Add port connections
        for port_name in module.ports:
            tb_code += f"        .{port_name}({port_name}),\n"
        
        tb_code = tb_code.rstrip(",\n") + "\n    );\n"
        
        tb_code += """
    // Clock generation
    initial begin
        clk = 0;
        forever #5 clk = ~clk;
    end
    
    // Test stimulus
    initial begin
        reset = 1;
        #10 reset = 0;
        
        // Add test cases here
        
        #1000 $finish;
    end
    
    // Monitoring
    initial begin
        $monitor("Time=%t", $time);
    end

endmodule
"""
        
        return tb_code

    def add_comments(self, code: str, description: str) -> str:
        """
        Add header comments to Verilog code
        
        Args:
            code: Verilog code
            description: Module description
            
        Returns:
            Code with comments added
        """
        header = f"""// ============================================
// Module: {description}
// Auto-generated by OpenLane AI Agent
// ============================================

"""
        return header + code

    def validate_and_fix(self, code: str) -> tuple[str, bool]:
        """
        Validate and attempt to fix Verilog code
        
        Args:
            code: Verilog code
            
        Returns:
            Tuple of (fixed_code, is_valid)
        """
        code = self.clean_code(code)
        
        if self.validator.validate(code):
            logger.info("Verilog code validation passed")
            return code, True
        else:
            logger.warning(f"Validation errors: {self.validator.get_errors()}")
            # Attempt basic fixes
            code = self._attempt_fix(code)
            return code, False

    def _attempt_fix(self, code: str) -> str:
        """Attempt to fix common Verilog issues"""
        # Add missing endmodule if needed
        if "endmodule" not in code:
            code += "\nendmodule"
        
        # Fix common bracket issues
        code = code.replace("module(", "module (")
        
        return code


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    
    # Example usage
    generator = VerilogGenerator()
    
    sample_code = """
module counter (
    input clk,
    input reset,
    input enable,
    output [7:0] count
);
    reg [7:0] counter_reg;
    
    always @(posedge clk or posedge reset) begin
        if (reset)
            counter_reg <= 8'b0;
        else if (enable)
            counter_reg <= counter_reg + 1;
    end
    
    assign count = counter_reg;
endmodule
"""
    
    cleaned = generator.clean_code(sample_code)
    print("Cleaned code:\n", cleaned)
    
    module = generator.extract_module(cleaned)
    print(f"\nModule: {module.name}")
    print(f"Ports: {module.ports}")
