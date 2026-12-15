#!/usr/bin/env bash
set -euo pipefail
root=${1:?source}
work=${2:?work}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
g++ -std=c++17 -O3 -march=native -fno-math-errno -fopenmp scripts/active-culture/timing/feedback.cpp -o "$work/feedback"
for seed in 386721 410317 527119;do
   p="$work/$seed"
   grep -E '^joint_1000_(1|4)_100 ' "$p/joint.txt" | sed 's/^joint_/_/' > "$p/proposals.txt"
   grep '^checkjoint_1000_4_100 ' "$p/check.txt" | sed 's/^checkjoint_/check_/' >> "$p/proposals.txt"
   "$work/feedback" "$root/$seed/inward" "$p/proposals.txt" "$p/guard.txt" "$p/correction.csv"
   "$work/sim" "$root/$seed/inward" "$p/guard.txt" "$p"
done
