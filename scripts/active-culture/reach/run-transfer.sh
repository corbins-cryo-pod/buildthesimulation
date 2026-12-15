#!/usr/bin/env bash
# Run at repository root. Reuse the original Reach spatial solves when present.
set -euo pipefail
b=scripts/active-culture/reach
root=${1:?supply a fresh work directory or an unmodified spatial cache}
archive=${2:?supply Neuron-Reach-Data.zip}
mkdir -p "$root"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
for prog in sample recruit shortlist; do
  g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno "$b/$prog.cpp" -o "$root/$prog"
done
python "$b/array3d.py" "$root" tissue
for mesh in 5 2.5; do
  python "$b/array3d.py" "$root" "$mesh" 0 1
  for seed in 386721 410317 527119; do
    "$root/sample" "$root" "$seed" "$mesh"
  done
done
python "$b/geometry_audit.py" "$root" --out "$root/geo"
python "$b/reach_patterns.py" "$archive" "$root/archive-audit"
for seed in 386721 410317 527119; do
  for stage in baseline train test grid off all; do
    python "$b/transfer.py" "$root" "$archive" "$seed" "$stage"
  done
  python "$b/transfer_witness.py" "$root" "$archive" "$seed"
done
for mesh in 2.5 5; do
  for part in 0 1 2; do
    python "$b/transfer_challenge.py" "$root" "$archive" "$mesh" "$part" 3
  done
done
python "$b/transfer_export.py" "$root" "$archive" "$root/geo"
