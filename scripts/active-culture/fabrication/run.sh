#!/usr/bin/env bash
# Run at the repository root. A fresh work directory needs about 4 GB.
set -euo pipefail
root=${1:?pass a fresh directory}
s=scripts/active-culture
f=$s/fabrication
j=public/models/cortex/validation/culture/fabrication
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
mkdir -p "$root/base" "$j"
flags=(-std=c++17 -O3 -march=native -fopenmp -fno-math-errno)
g++ "${flags[@]}" -DREACH_SCREEN "$s/address/screen.cpp" -o "$root/base/screen"
g++ "${flags[@]}" "$s/reach/recruit.cpp" -o "$root/base/recruit"
g++ "${flags[@]}" -shared -fPIC "$s/architecture/sample.cpp" -o "$root/sample.so"
python "$f/film.py" "$root" tissue
jobs=()
for k in 0 1 2;do
    python "$f/film.py" "$root" "$k" 3 &
    jobs+=($!)
done
for pid in "${jobs[@]}";do wait "$pid";done
python "$f/testbank.py" "$root" "$root/base"
python "$f/routes.py" "$j/routes.json"
python "$f/export.py" "$root"
