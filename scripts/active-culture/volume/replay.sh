#!/usr/bin/env bash
set -euo pipefail
root=$(realpath "$1")
dir=scripts/active-culture/volume
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
ulimit -c 0
g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra "$dir/active.cpp" -o "$root/replay"
for base in "$root/fine" "$root"; do
 for shape in plate narrow broad quad; do
  for stage in clear sheath sparse thick; do
   if [[ $shape == plate && $stage != clear ]];then continue; fi
   d="$base/$shape/$stage"
   while [[ ! -e "$d/values.bin" ]]; do sleep 3; done
   "$root/replay" "$d"
  done
 done
done
