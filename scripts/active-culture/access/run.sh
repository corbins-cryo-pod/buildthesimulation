#!/usr/bin/env bash
# Run at the repository root with a new working directory.
set -euo pipefail
root=${1:?provide work directory}
z=scripts/active-culture/access
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
mkdir -p public/models/cortex/validation/culture/access
bash "$z/fit.sh" "$root"
bash "$z/replay.sh" "$root"
python "$z/placement.py" "$root"
g++ -std=c++17 -O3 -fno-math-errno -march=native -fopenmp -DLOCAL_ONLY "$z/choose.cpp" -o "$root/fitlocal"
python "$z/extend.py" "$root"
python "$z/confirm.py" "$root"
python "$z/overlap.py" "$root"
python "$z/export.py" "$root"
