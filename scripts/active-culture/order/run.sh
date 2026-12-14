#!/usr/bin/env bash
# Use fresh work directory. Previous studies supply the matched baseline inputs.
set -euo pipefail
access=${1:?access}; timing=${2:?timing}; fab=${3:?fabrication}; work=${4:?output}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-7} OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
p=scripts/active-culture/order
mkdir -p "$work"
flags=(-std=c++17 -O3 -march=native -fno-math-errno -fopenmp)
g++ "${flags[@]}" "$p/../timing/multiplex.cpp" -o "$work/sim"
g++ "${flags[@]}" "$p/cached.cpp" -o "$work/cached"
g++ "${flags[@]}" "$p/ribbon.cpp" -o "$work/ribbon"
python "$p/design.py" "$timing" "$work"
for plan in rotate spacing;do bash "$p/sweep.sh" "$access" "$work" "$work/sim" "$plan";done
bash "$p/sweep.sh" "$access" "$work" "$work/cached" single
bash "$p/sweep.sh" "$access" "$work" "$work/cached" disconnect
python "$p/ribbons.py" "$fab" "$work"
python "$p/report.py" "$timing" "$fab" "$work"
