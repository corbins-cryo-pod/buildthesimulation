#!/usr/bin/env bash
# Additional gain sweeps plus a passive observation of soma peak and alternative clocks.
set -euo pipefail
access=${1:?access}
work=${2:?experiment work}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-7}
j=scripts/active-culture/sensitivity
audit="$work/peaks"
mkdir -p "$audit"
g++ -O3 -std=c++17 -DSYNAPSE_OBSERVE -fopenmp -march=native -fno-math-errno "$j/experiment.cpp" -o "$audit/record"
for seed in 386721 410317 527119;do
    "$work/solver" "$access" "$work" "$seed" "$work/followup.txt" all
    mkdir -p "$audit/$seed"
    cp "$work/$seed/command.txt" "$audit/$seed/"
    grep -E '^(base|off) ' "$work/conditions.txt" >"$audit/$seed/plan.txt"
    "$audit/record" "$access" "$audit" "$seed" "$audit/$seed/plan.txt" all
done
