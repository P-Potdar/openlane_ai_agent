# Quick start example script
python -m src.cli \
  --design "8-bit up counter with reset and enable signals" \
  --name counter_8bit \
  --clock 10.0 \
  --output ./example_designs \
  --verbose \
  --export ./exported_design
