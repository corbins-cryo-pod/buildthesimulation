#!/usr/bin/env bash
set -euo pipefail
root=${1:?source}
work=${2:?work}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
g++ -std=c++17 -O3 -march=native -fno-math-errno -fopenmp scripts/active-culture/timing/feedback.cpp -o "$work/longfit"
for seed in 386721 410317 527119;do
    p="$work/$seed"
    grep -E '^joint_(1000_(8_100|2_100|4_200)|5000_5_100) ' "$p/joint.txt" | sed 's/^joint_/_/' > "$p/long-proposals.txt"
    "$work/longfit" "$root/$seed/inward" "$p/long-proposals.txt" "$p/long-adjusted.txt" "$p/long-correction.csv"
    grep '^guard_' "$p/long-adjusted.txt" > "$p/extended.txt"
    "$work/sim" "$root/$seed/inward" "$p/extended.txt" "$p"
done
