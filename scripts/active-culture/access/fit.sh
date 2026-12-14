#!/usr/bin/env bash
set -euo pipefail
z=scripts/active-culture/access
root=${1:?working directory}
mkdir -p "$root"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
g++ -std=c++17 -O3 -fno-math-errno -march=native -fopenmp "$z/choose.cpp" -o "$root/choose"
python "$z/arrange.py" "$root"
for seed in 386721 410317 527119; do
    "$root/choose" "$root/$seed" 10000 0
    for distance in 2 5 10 20; do "$root/choose" "$root/$seed" 32 "$distance"; done
done
