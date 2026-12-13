#!/usr/bin/env bash
# Rebuild the steering data. Give a new directory, or the prior active study's
# working directory containing sheet.txt, active.csv, spaced.txt and spaced.csv.
set -euo pipefail
d=scripts/active-culture
w=${1:-$(mktemp -d)}
mkdir -p "$w"
echo "Study outputs in $w"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
compiler=${CXX:-g++}
flags=(-std=c++17 -O3 -march=native -fopenmp)
"$compiler" "${flags[@]}" "$d/study.cpp" -o "$w/study"
for unit in steering steering-check; do
  "$compiler" "${flags[@]}" -fno-math-errno "$d/$unit.cpp" -l:libfftw3.so.3 -o "$w/$unit"
done
node "$d/population.mjs" > "$w/sheet.txt"
node "$d/spaced.mjs" > "$w/spaced.txt"
if [[ ! -s "$w/active.csv" ]]; then "$w/study" "$w/sheet.txt" 10000 1 1 > "$w/active.csv"; fi
if [[ ! -s "$w/spaced.csv" ]]; then "$w/study" "$w/spaced.txt" 10000 1 1 16 > "$w/spaced.csv"; fi
for seed in 7121 7122; do
  echo "screened $seed 4 1 1"
  echo "screened $seed 2 0 0"
  echo "screened $seed 6 0 0"
done > "$w/dev.cfg"
"$w/steering" "$w/sheet.txt" "$w/active.csv" 30 "$w/dev.cfg" "$w/s-dev" 0
python3 "$d/steering-plan.py" "$w"
"$w/steering" "$w/sheet.txt" "$w/active.csv" 30 "$w/s-original.cfg" "$w/s-original" .06
"$w/steering" "$w/spaced.txt" "$w/spaced.csv" 16 "$w/s-spaced.cfg" "$w/s-spaced" .06
check=("$w/steering-check" "$w/sheet.txt" "$w/active.csv" 30 "$w/s-original.cfg" "$w/s-original")
"${check[@]}" 0 1 > "$w/s-direct.csv"
"${check[@]}" 0 2 > "$w/s-refinement.csv"
"${check[@]}" 1 1 > "$w/s-offset.csv"
python3 "$d/steering-pack.py" "$w"
node --test tests/palace-*culture.mjs
