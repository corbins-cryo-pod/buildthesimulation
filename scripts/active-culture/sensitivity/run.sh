#!/usr/bin/env bash
set -euo pipefail
access=${1:?access}
timing=${2:?timing}
work=${3:?use a fresh work directory}
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-7}
j=scripts/active-culture/sensitivity
python "$j/protocol.py" "$timing" "$work"
g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno "$j/experiment.cpp" -o "$work/solver"
for seed in 386721 410317 527119;do
 "$work/solver" "$access" "$work" "$seed" "$work/conditions.txt" all
 cmp "$work/$seed/base.csv" "$timing/$seed/guard_5000_5_100.csv"
 cmp "$work/$seed/off.csv" "$timing/$seed/offguard_5000_5_100.csv"
done
