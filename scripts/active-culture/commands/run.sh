#!/usr/bin/env bash
# From the repository root, after reproducing the original network and partition.
set -euo pipefail
work=$(realpath "${1:?provide previous working directory}")
src=scripts/active-culture/commands
out=$work/commands
bash "$src/inputs.sh" "$work"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
for program in base baseline optimize audit; do
  g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra "$src/$program.cpp" -l:libfftw3.so.3 -o "$out/$program"
done
"$out/base" "$out/spaced.txt" "$out/spaced.csv" 16 "$out" "$out/masks" 11 40
"$out/baseline" "$out" 11 40
{
  for p in {1..40}; do echo "$p 0.18 2 fit"; done
  echo 0
} >"$out/plan"
"$out/optimize" "$out" "$out/plan"
"$out/audit" "$out" 6380 1
python3 "$src/summarize.py" "$out"
python3 "$src/export.py" "$out" "$work"
