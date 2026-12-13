#!/usr/bin/env bash
# From the repository root, after steering-study.sh has created the vectors.
set -euo pipefail
work=$(realpath "${1:?provide steering work directory}")
src=scripts/active-culture/network
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
for program in prepare replay; do
  g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra "$src/$program.cpp" -l:libfftw3.so.3 -o "$work/net-$program"
done
for sheet in original spaced; do
  if [[ "$sheet" == original ]]; then first=8131; else first=9131; fi
  if [[ "${2:-}" != --reuse-fields ]]; then "$work/net-prepare" "$work" "$sheet"; fi
  plan="$work/net-$sheet.plan"
  for ((n=first;n<first+4;n++)); do
    echo "$n straight 0 500"
    echo "$n branches 0 500"
    echo "$n fragile 0 500"
    echo "$n ais 0 1500"
    echo "$n network 1 1500"
    echo "$n weak 0.5 1500"
    echo "$n strong 2 1500"
  done > "$plan"
  "$work/net-replay" "$work" "$sheet" "$plan" 2>&1 | tee "$work/net-$sheet.log"
done
python3 "$src/summarize.py" "$work"
