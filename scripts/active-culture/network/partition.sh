#!/usr/bin/env bash
# Use the same directory as the original study. Group 1 is mask 9131.
set -euo pipefail
work=$(realpath "${1:?provide steering work directory}")
src=scripts/active-culture/network
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
for program in partition prepare replay; do
  g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra "$src/$program.cpp" -l:libfftw3.so.3 -o "$work/coverage-$program"
done
"$work/coverage-partition" "$work/spaced.txt" "$work/spaced.csv" 16 "$work/coverage"
for file in "$work"/coverage-all-92*; do cp "$file" "$work/s-spaced-${file##*/coverage-}"; done
"$work/coverage-prepare" "$work" spaced --partition
for ((n=9202;n<=9210;n++)); do
  echo "$n ais 0 1500"
  echo "$n network 1 1500"
done > "$work/coverage.plan"
"$work/coverage-replay" "$work" spaced "$work/coverage.plan"
python3 "$src/summarize.py" "$work" --partition
