#!/usr/bin/env bash
# Call with bash from the repository root, in a fresh work directory.
set -euo pipefail
root=$(realpath -m "${1:?supply a fresh work directory}")
mkdir -p "$root"
if test -n "$(ls -A "$root")";then echo 'Please use an empty work directory to avoid stale model inputs.' >&2;exit 1;fi
s=scripts/active-culture
b=$s/scaling
t=$root/scaling
mkdir -p "$t"
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
flags=(-std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra)
g++ "${flags[@]}" "$s/address/screen.cpp" -o "$t/screen"
g++ "${flags[@]}" "$s/address/network.cpp" -o "$t/reference"
g++ "${flags[@]}" -DSCALING_EVENTS "$s/address/network.cpp" -o "$t/network"
python3 "$s/volume/design.py" "$root"
for key in quad plate narrow broad; do
    python3 "$b/fields.py" "$root" "$key" 2.5
    python3 "$b/sweep.py" "$root" "$t" "$key"
done
python3 "$b/fields.py" "$root" quad 5
python3 "$b/transfer.py" "$root" "$t"
python3 "$b/sweep.py" "$root" "$t" refit
python3 "$b/replay.py" "$root" "$t" --audit
python3 "$b/pack.py" "$root" "$t"
python3 "$b/offline.py" "$t/Channel-Scaling.html"
node --test tests/palace-scaling-culture.mjs
