#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

pip install numpy scipy matplotlib -q

echo "=== Single level (default L2) ==="
python acoustrode_sim.py --save --no-show

echo ""
echo "=== Batch: common SCI levels ==="
python acoustrode_sim.py --batch --save --no-show --json output/batch_report.json

echo ""
echo "Results in: $SCRIPT_DIR/output/"
