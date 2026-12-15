#!/usr/bin/env bash
set -euo pipefail
t=scripts/active-culture/timing
root=${1:?path to previous access study}
work=${2:?new work directory}
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
mkdir -p "$work"
g++ -O3 -std=c++17 -march=native -fopenmp -fno-math-errno "$t/multiplex.cpp" -o "$work/sim"
python "$t/plans.py" "$root" "$work"
for seed in 386721 410317 527119;do
   "$work/sim" "$root/$seed/inward" "$work/$seed/fixed.txt" "$work/$seed"
done
