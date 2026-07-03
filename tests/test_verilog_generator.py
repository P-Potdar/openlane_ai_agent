import pytest
from src.verilog_generator.generator import VerilogGenerator, VerilogValidator


class TestVerilogValidator:
    """Test Verilog validation"""

    def test_valid_module_syntax(self):
        """Test valid module syntax"""
        validator = VerilogValidator()
        code = """
        module counter (
            input clk,
            output [7:0] count
        );
        endmodule
        """
        assert validator.validate(code)
        assert len(validator.get_errors()) == 0

    def test_missing_endmodule(self):
        """Test detection of missing endmodule"""
        validator = VerilogValidator()
        code = """
        module counter (
            input clk,
            output [7:0] count
        );
        """
        assert not validator.validate(code)
        errors = validator.get_errors()
        assert any("endmodule" in e.lower() for e in errors)

    def test_invalid_module_syntax(self):
        """Test invalid module declaration"""
        validator = VerilogValidator()
        code = "module counter"
        assert not validator.validate(code)


class TestVerilogGenerator:
    """Test Verilog generation and processing"""

    def test_clean_markdown_code(self):
        """Test cleaning markdown code blocks"""
        generator = VerilogGenerator()
        code = "```verilog\nmodule test();\nendmodule\n```"
        cleaned = generator.clean_code(code)
        assert "```" not in cleaned

    def test_extract_module_info(self):
        """Test extracting module information"""
        generator = VerilogGenerator()
        code = """
        module counter #(
            parameter WIDTH = 8
        ) (
            input clk,
            input reset,
            output [WIDTH-1:0] count
        );
        endmodule
        """
        module = generator.extract_module(code)
        assert module is not None
        assert module.name == "counter"
        assert "clk" in module.ports
        assert "count" in module.ports

    def test_validate_and_fix(self):
        """Test validation and fixing"""
        generator = VerilogGenerator()
        code = """
        module test (
            input clk
        );
        """
        fixed_code, is_valid = generator.validate_and_fix(code)
        assert "endmodule" in fixed_code

    def test_generate_testbench(self):
        """Test testbench generation"""
        generator = VerilogGenerator()
        code = """
        module counter (
            input clk,
            output [7:0] count
        );
        endmodule
        """
        module = generator.extract_module(code)
        tb = generator.generate_testbench(module)
        assert "tb_counter" in tb
        assert "forever #5 clk = ~clk" in tb


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
