#!/usr/bin/env bash
set -euo pipefail
z=scripts/active-culture/access
root=${1:?working directory}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
g++ -std=c++17 -O3 -fno-math-errno -march=native -fopenmp "$z/replay.cpp" -o "$root/replay"
python "$z/plan.py" "$root"
for seed in 386721 410317 527119;do
    "$root/replay" "$root/$seed" "$root/$seed/plan.txt"
done
