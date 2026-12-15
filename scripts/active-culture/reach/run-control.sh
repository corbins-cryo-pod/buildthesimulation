#!/usr/bin/env bash
# Run from the repository root. Use a fresh directory with 12 GB free.
set -euo pipefail
b=scripts/active-culture/reach
root=${1:?supply a scratch directory}
mkdir -p "$root"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
for prog in sample recruit; do
  g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno "$b/$prog.cpp" -o "$root/$prog"
done
python "$b/array3d.py" "$root" tissue
for mesh in 5 2.5; do
  python "$b/array3d.py" "$root" "$mesh" 0 1
  for seed in 386721 410317 527119; do
    "$root/sample" "$root" "$seed" "$mesh"
    python "$b/control.py" "$root" "$seed" "$mesh"
  done
done
python "$b/control_export.py" "$root" "${@:2}"
