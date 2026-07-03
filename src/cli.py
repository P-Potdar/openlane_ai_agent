"""
CLI Interface for OpenLane AI Agent
Provides command-line access to the design automation flow
"""

import argparse
import logging
import sys
import json
from pathlib import Path
from typing import Optional

from src.agent.coordinator import AgentCoordinator, DesignSpecification


def setup_logging(verbose: bool = False) -> None:
    """Setup logging configuration"""
    level = logging.DEBUG if verbose else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    )


def create_design_from_prompt(prompt: str) -> DesignSpecification:
    """
    Create design specification from user prompt
    
    Args:
        prompt: Natural language design description
        
    Returns:
        DesignSpecification object
    """
    # Simple parsing - in production, use LLM to parse requirements
    lines = prompt.split("\n")
    name = lines[0].split(":")[0].strip().replace(" ", "_").lower()
    
    return DesignSpecification(
        name=name,
        description=prompt,
        clock_period=10.0,
    )


def main() -> int:
    """Main CLI entry point"""
    parser = argparse.ArgumentParser(
        description="OpenLane AI Agent - Automated RTL-to-GDSII Design Flow",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Generate design from description
  python -m src.cli --design "8-bit counter" --output ./designs

  # Specify clock period
  python -m src.cli --design "adder" --clock 5.0 --output ./designs
        """,
    )
    
    parser.add_argument(
        "--design",
        type=str,
        required=True,
        help="Natural language design description",
    )
    
    parser.add_argument(
        "--name",
        type=str,
        help="Design name (default: auto-generated from description)",
    )
    
    parser.add_argument(
        "--clock",
        type=float,
        default=10.0,
        help="Clock period in nanoseconds (default: 10.0)",
    )
    
    parser.add_argument(
        "--output",
        type=str,
        default="./designs",
        help="Output directory for design files (default: ./designs)",
    )
    
    parser.add_argument(
        "--project-root",
        type=str,
        help="Project root directory (default: output directory)",
    )
    
    parser.add_argument(
        "--verbose",
        "-v",
        action="store_true",
        help="Enable verbose logging",
    )
    
    parser.add_argument(
        "--skip-docker",
        action="store_true",
        help="Skip Docker-based OpenLane flow (Verilog generation only)",
    )
    
    parser.add_argument(
        "--export",
        type=str,
        help="Export design to specified directory",
    )
    
    args = parser.parse_args()
    
    # Setup logging
    setup_logging(args.verbose)
    logger = logging.getLogger(__name__)
    
    try:
        # Create design specification
        spec = create_design_from_prompt(args.design)
        if args.name:
            spec.name = args.name
        spec.clock_period = args.clock
        
        logger.info(f"Design specification: {spec.name}")
        logger.info(f"Description: {spec.description}")
        logger.info(f"Clock period: {spec.clock_period}ns")
        
        # Initialize agent
        project_root = args.project_root or args.output
        agent = AgentCoordinator(project_root=project_root)
        
        # Run design flow
        logger.info("Starting design flow...")
        result = agent.process_design_request(spec)
        
        # Print results
        print("\n" + "="*60)
        print("DESIGN FLOW EXECUTION SUMMARY")
        print("="*60)
        print(f"Design Name: {result['design_name']}")
        print(f"Overall Status: {result.get('overall_status', 'unknown')}")
        print(f"Timestamp: {result['timestamp']}")
        
        if "stages" in result:
            print("\nStage Results:")
            for stage, info in result["stages"].items():
                status = info.get("status", "unknown")
                print(f"  - {stage}: {status}")
        
        # Export if requested
        if args.export:
            logger.info(f"Exporting design to: {args.export}")
            export_path = agent.export_design(args.export)
            print(f"\nExported to: {export_path}")
        
        print("="*60 + "\n")
        
        # Return success/failure
        return 0 if result.get("overall_status") in ["success", "success_after_recovery"] else 1
    
    except KeyboardInterrupt:
        logger.info("Interrupted by user")
        return 130
    except Exception as e:
        logger.error(f"Error: {e}", exc_info=args.verbose)
        return 1


if __name__ == "__main__":
    sys.exit(main())
