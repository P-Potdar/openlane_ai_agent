import pytest
from src.openlane_config.config_generator import (
    OpenLaneConfigGenerator,
    DesignConfig,
    ConfigBuilder,
)


class TestOpenLaneConfigGenerator:
    """Test OpenLane configuration generation"""

    def test_generate_basic_config(self):
        """Test basic configuration generation"""
        generator = OpenLaneConfigGenerator()
        design = DesignConfig(
            design_name="test_design",
            verilog_files=["test.v"],
            clock_period=10.0,
        )
        config = generator.generate_config(design)
        
        assert config["DESIGN_NAME"] == "test_design"
        assert config["CLOCK_PERIOD"] == 10.0
        assert "VERILOG_FILES" in config

    def test_validate_config_success(self):
        """Test successful config validation"""
        generator = OpenLaneConfigGenerator()
        config = {
            "DESIGN_NAME": "test",
            "VERILOG_FILES": ["test.v"],
            "CLOCK_PERIOD": 10.0,
        }
        errors = generator.validate_config(config)
        assert len(errors) == 0

    def test_validate_config_missing_keys(self):
        """Test validation with missing keys"""
        generator = OpenLaneConfigGenerator()
        config = {"DESIGN_NAME": "test"}
        errors = generator.validate_config(config)
        assert len(errors) > 0

    def test_validate_config_invalid_values(self):
        """Test validation with invalid values"""
        generator = OpenLaneConfigGenerator()
        config = {
            "DESIGN_NAME": "test",
            "VERILOG_FILES": ["test.v"],
            "CLOCK_PERIOD": -1.0,  # Invalid
        }
        errors = generator.validate_config(config)
        assert len(errors) > 0

    def test_merge_configs(self):
        """Test configuration merging"""
        generator = OpenLaneConfigGenerator()
        base = {"KEY1": "value1", "KEY2": "value2"}
        override = {"KEY2": "new_value2", "KEY3": "value3"}
        merged = generator.merge_configs(base, override)
        
        assert merged["KEY1"] == "value1"
        assert merged["KEY2"] == "new_value2"
        assert merged["KEY3"] == "value3"


class TestConfigBuilder:
    """Test configuration builder"""

    def test_builder_pattern(self):
        """Test builder pattern"""
        builder = ConfigBuilder("test_design")
        config = (
            builder
            .set_clock("clk", 10.0)
            .set_verilog_files(["test.v"])
            .set_core_util(50.0)
            .build()
        )
        
        assert config["DESIGN_NAME"] == "test_design"
        assert config["CLOCK_PORT"] == "clk"
        assert config["CLOCK_PERIOD"] == 10.0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
