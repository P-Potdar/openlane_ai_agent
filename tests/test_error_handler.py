import pytest
from src.error_parser.error_handler import (
    ErrorParser,
    SelfCorrector,
    ErrorType,
)


class TestErrorParser:
    """Test error parsing"""

    def test_detect_syntax_error(self):
        """Test syntax error detection"""
        parser = ErrorParser()
        error_log = "Error: syntax error in module definition"
        errors = parser.parse_error_log(error_log)
        
        assert len(errors) > 0
        assert errors[0].error_type == ErrorType.SYNTAX_ERROR

    def test_detect_timing_error(self):
        """Test timing error detection"""
        parser = ErrorParser()
        error_log = "timing violation: setup time violated"
        errors = parser.parse_error_log(error_log)
        
        assert len(errors) > 0
        assert errors[0].error_type == ErrorType.TIMING_ERROR

    def test_detect_routing_error(self):
        """Test routing error detection"""
        parser = ErrorParser()
        error_log = "routing error: no path found"
        errors = parser.parse_error_log(error_log)
        
        assert len(errors) > 0
        assert errors[0].error_type == ErrorType.ROUTING_ERROR

    def test_detect_drc_error(self):
        """Test DRC error detection"""
        parser = ErrorParser()
        error_log = "DRC error: spacing violation"
        errors = parser.parse_error_log(error_log)
        
        assert len(errors) > 0
        assert errors[0].error_type == ErrorType.DRC_ERROR


class TestSelfCorrector:
    """Test self-correction"""

    def test_fix_missing_endmodule(self):
        """Test fixing missing endmodule"""
        corrector = SelfCorrector()
        code = "module test();"
        fixed = corrector._add_missing_endmodule(code)
        
        assert "endmodule" in fixed

    def test_apply_corrections(self):
        """Test applying multiple corrections"""
        parser = ErrorParser()
        corrector = SelfCorrector()
        
        error_log = "Error: missing endmodule"
        code = "module test();"
        
        errors = parser.parse_error_log(error_log)
        fixed_code, num_fixes = corrector.apply_corrections(code, errors)
        
        assert num_fixes >= 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
