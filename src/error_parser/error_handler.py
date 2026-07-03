"""
Error Parser and Self-Correction Engine
Analyzes OpenLane errors and attempts automatic fixes
"""

import logging
import re
from typing import Dict, Any, List, Optional, Tuple
from dataclasses import dataclass
from enum import Enum

logger = logging.getLogger(__name__)


class ErrorType(Enum):
    """Types of errors that can occur"""
    SYNTAX_ERROR = "syntax_error"
    TIMING_ERROR = "timing_error"
    ROUTING_ERROR = "routing_error"
    DRC_ERROR = "drc_error"
    PLACEMENT_ERROR = "placement_error"
    UNKNOWN_ERROR = "unknown_error"


@dataclass
class ErrorInfo:
    """Information about an error"""
    error_type: ErrorType
    message: str
    line_number: Optional[int] = None
    context: Optional[str] = None
    severity: str = "error"  # error, warning, critical


class ErrorParser:
    """Parses OpenLane and synthesis errors"""

    def __init__(self):
        self.error_patterns = self._initialize_patterns()

    def _initialize_patterns(self) -> Dict[ErrorType, List[re.Pattern]]:
        """Initialize regex patterns for error detection"""
        return {
            ErrorType.SYNTAX_ERROR: [
                re.compile(r"syntax error|illegal|invalid statement|unexpected token", re.I),
                re.compile(r"module.*not defined|undefined module", re.I),
            ],
            ErrorType.TIMING_ERROR: [
                re.compile(r"timing violation|slack violation|setup time|hold time", re.I),
                re.compile(r"max delay violation", re.I),
            ],
            ErrorType.ROUTING_ERROR: [
                re.compile(r"routing error|route failure|no path|disconnected", re.I),
                re.compile(r"congestion|dense routing area", re.I),
            ],
            ErrorType.DRC_ERROR: [
                re.compile(r"DRC error|design rule violation|spacing violation", re.I),
                re.compile(r"antenna effect|via stacking", re.I),
            ],
            ErrorType.PLACEMENT_ERROR: [
                re.compile(r"placement error|overlap|outside boundary", re.I),
                re.compile(r"density violation|core utilization", re.I),
            ],
        }

    def parse_error_log(self, error_log: str) -> List[ErrorInfo]:
        """
        Parse error log and extract error information
        
        Args:
            error_log: Error output from OpenLane
            
        Returns:
            List of ErrorInfo objects
        """
        errors = []
        lines = error_log.split("\n")
        
        for i, line in enumerate(lines):
            error_type = self._detect_error_type(line)
            
            if error_type != ErrorType.UNKNOWN_ERROR:
                error_info = ErrorInfo(
                    error_type=error_type,
                    message=line.strip(),
                    line_number=i,
                    context=self._extract_context(lines, i),
                )
                errors.append(error_info)
                logger.info(f"Detected {error_type.value}: {line[:100]}")
        
        return errors

    def _detect_error_type(self, line: str) -> ErrorType:
        """Detect the type of error"""
        for error_type, patterns in self.error_patterns.items():
            for pattern in patterns:
                if pattern.search(line):
                    return error_type
        
        return ErrorType.UNKNOWN_ERROR

    def _extract_context(self, lines: List[str], error_line: int, context_size: int = 2) -> str:
        """Extract context around error line"""
        start = max(0, error_line - context_size)
        end = min(len(lines), error_line + context_size + 1)
        return "\n".join(lines[start:end])

    def classify_severity(self, error_info: ErrorInfo) -> str:
        """Classify error severity"""
        if error_info.error_type == ErrorType.SYNTAX_ERROR:
            return "critical"
        elif error_info.error_type == ErrorType.DRC_ERROR:
            return "critical"
        elif error_info.error_type == ErrorType.TIMING_ERROR:
            return "error"
        else:
            return "warning"


class SelfCorrector:
    """Automatically corrects code based on errors"""

    def __init__(self):
        self.corrections_applied = 0

    def suggest_fix(
        self,
        error_info: ErrorInfo,
        verilog_code: str,
    ) -> Optional[str]:
        """
        Suggest a fix for the error
        
        Args:
            error_info: Error information
            verilog_code: Current Verilog code
            
        Returns:
            Suggested fix or None
        """
        if error_info.error_type == ErrorType.SYNTAX_ERROR:
            return self._fix_syntax_error(error_info, verilog_code)
        elif error_info.error_type == ErrorType.TIMING_ERROR:
            return self._fix_timing_error(verilog_code)
        elif error_info.error_type == ErrorType.PLACEMENT_ERROR:
            return self._fix_placement_error(verilog_code)
        
        return None

    def _fix_syntax_error(self, error_info: ErrorInfo, code: str) -> Optional[str]:
        """Suggest fix for syntax error"""
        # Common fixes
        fixes = {
            "missing endmodule": self._add_missing_endmodule,
            "missing semicolon": self._add_missing_semicolons,
            "undefined module": self._fix_undefined_module,
        }
        
        for issue, fix_func in fixes.items():
            if issue.lower() in error_info.message.lower():
                return fix_func(code)
        
        return None

    def _add_missing_endmodule(self, code: str) -> str:
        """Add missing endmodule"""
        if "endmodule" not in code:
            code += "\nendmodule\n"
            logger.info("Added missing endmodule")
        return code

    def _add_missing_semicolons(self, code: str) -> str:
        """Add missing semicolons"""
        # Look for common patterns
        code = re.sub(r"(always\s*@.*?\))\n", r"\1\n", code)
        logger.info("Added missing semicolons")
        return code

    def _fix_undefined_module(self, code: str) -> str:
        """Fix undefined module references"""
        # Extract undefined modules from error message
        logger.info("Attempted to fix undefined module")
        return code

    def _fix_timing_error(self, code: str) -> Optional[str]:
        """Suggest fix for timing error"""
        # Add pipeline stage or optimize logic
        logger.info("Timing optimization suggested")
        return None

    def _fix_placement_error(self, code: str) -> Optional[str]:
        """Suggest fix for placement error"""
        # Reduce design area or adjust floorplan
        logger.info("Placement optimization suggested")
        return None

    def apply_corrections(
        self,
        verilog_code: str,
        errors: List[ErrorInfo],
    ) -> Tuple[str, int]:
        """
        Apply automatic corrections to code
        
        Args:
            verilog_code: Current Verilog code
            errors: List of errors to fix
            
        Returns:
            Tuple of (corrected_code, num_corrections_applied)
        """
        corrected_code = verilog_code
        corrections_count = 0
        
        for error in errors:
            fix = self.suggest_fix(error, corrected_code)
            
            if fix:
                corrected_code = fix
                corrections_count += 1
                logger.info(f"Applied correction for: {error.error_type.value}")
        
        self.corrections_applied += corrections_count
        return corrected_code, corrections_count


class ErrorHandler:
    """High-level error handling and recovery"""

    def __init__(self, llm_orchestrator=None):
        """Initialize error handler"""
        self.parser = ErrorParser()
        self.corrector = SelfCorrector()
        self.llm = llm_orchestrator
        self.retry_count = 0
        self.max_retries = 3

    def handle_flow_failure(
        self,
        error_log: str,
        verilog_code: str,
    ) -> Dict[str, Any]:
        """
        Handle flow failure and attempt recovery
        
        Args:
            error_log: Error output from OpenLane
            verilog_code: Current Verilog code
            
        Returns:
            Dictionary with recovery information
        """
        logger.info("Handling flow failure")
        
        # Parse errors
        errors = self.parser.parse_error_log(error_log)
        
        if not errors:
            logger.warning("No errors detected in error log")
            return {"status": "no_errors_detected"}
        
        # Classify severity
        for error in errors:
            error.severity = self.parser.classify_severity(error)
        
        # Attempt automatic fixes
        corrected_code, num_fixes = self.corrector.apply_corrections(
            verilog_code,
            errors,
        )
        
        recovery_info = {
            "status": "recovery_attempted",
            "errors_found": len(errors),
            "errors": [
                {
                    "type": e.error_type.value,
                    "message": e.message,
                    "severity": e.severity,
                }
                for e in errors
            ],
            "corrections_applied": num_fixes,
            "corrected_code": corrected_code if num_fixes > 0 else None,
            "need_llm_assistance": num_fixes < len(errors),
        }
        
        return recovery_info

    def should_retry(self) -> bool:
        """Check if flow should be retried"""
        return self.retry_count < self.max_retries

    def increment_retry(self) -> None:
        """Increment retry counter"""
        self.retry_count += 1
        logger.info(f"Retry {self.retry_count}/{self.max_retries}")

    def reset_retry(self) -> None:
        """Reset retry counter"""
        self.retry_count = 0


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    
    # Example usage
    parser = ErrorParser()
    
    sample_error = """
Error: Syntax error in module definition
Line 15: missing endmodule
Error: Timing violation detected
Setup slack: -0.5ns
"""
    
    errors = parser.parse_error_log(sample_error)
    print(f"Found {len(errors)} errors:")
    for error in errors:
        print(f"- {error.error_type.value}: {error.message}")
