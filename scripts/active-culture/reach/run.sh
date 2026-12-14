#!/usr/bin/env bash
# From repository root, pass a fresh work directory with ~11 GB of free space.
set -euo pipefail
s=scripts/active-culture
b=$s/reach
root=${1:?supply a scratch directory}
mkdir -p "$root"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
flags=(-std=c++17 -O3 -march=native -fopenmp -fno-math-errno)
g++ "${flags[@]}" -DREACH_SCREEN "$s/address/screen.cpp" -o "$root/screen"
for prog in sample recruit shortlist; do
  g++ "${flags[@]}" "$b/$prog.cpp" -o "$root/$prog"
done
python "$b/array3d.py" "$root" tissue
for mesh in 5 2.5; do
  python "$b/array3d.py" "$root" "$mesh" 0 1
  for seed in 386721 410317 527119; do "$root/sample" "$root" "$seed" "$mesh"; done
done
for prog in calibrate experiment pairs population protect verify; do
  python "$b/$prog.py" "$root" --complete
done
python "$b/stretch.py" "$root"
python "$b/export.py" "$root"
