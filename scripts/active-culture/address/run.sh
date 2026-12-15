#!/usr/bin/env bash
# Run from the repository root with a new work directory.
set -euo pipefail
w=$(realpath "${1:?new work directory required}")
mkdir -p "$w"
if [[ -n $(ls -A "$w") ]]; then echo "Use a fresh output directory to avoid reusing old events." >&2; exit 1; fi
v=scripts/active-culture/volume
d=scripts/active-culture/address
a=public/models/cortex/validation/culture/address
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
python3 -B "$v/design.py" "$w"
for prog in network screen pairs; do
 g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra "$d/$prog.cpp" -o "$w/$prog"
done
for h in 20 0 50;do python3 -B "$d/basis.py" "$w" narrow "$h" 2.5 {1..32};done
python3 -B "$d/basis.py" "$w" narrow 20 5 {1..32}
python3 -B "$d/basis.py" "$w" broad 20 2.5 {1..32}
cells="$w/narrow/sparse"
basis="$w/narrow/basis-20-2.5"
python3 -c 'print("reference",*[.5 if i%8==3 else 0 for i in range(32)])' > "$w/check.plan"
"$w/network" "$cells" "$basis" "$w/check.plan" "$w/audit"
"$w/screen" "$cells" "$basis" "$w/screen20.csv"
python3 -B "$d/freeze.py" "$w"
"$w/network" "$cells" "$basis" "$w/narrow.plan" "$w/full"
bash "$d/controls.sh" "$w"
bash "$d/refit.sh" "$w"
python3 -B "$d/pairs.py" "$w"
"$w/pairs" "$cells" "$basis" "$w/proposals.txt" "$w/repair.plan" 2>"$w/choices.log"
python3 -B "$d/changes.py" "$w"
"$w/network" "$cells" "$basis" "$w/changed.plan" "$w/adjusted"
"$w/network" "$cells" "$w/narrow/basis-20-5" "$w/repair.plan" "$w/paircoarse"
python3 -B "$d/checkset.py" "$w"
"$w/network" "$cells" "$w/narrow/basis-20-5" "$w/subset.plan" "$w/subcoarse"
"$w/network" "$cells" "$w/narrow/basis-50-2.5" "$w/subset.plan" "$w/subthick"
python3 -B "$d/adapt.py" "$w"
"$w/network" "$cells" "$w/narrow/basis-50-2.5" "$w/adapt.plan" "$w/adapt"
python3 -B "$d/pack.py" "$w" "$a"
python3 -B "$d/offline.py" "$w/Neuron-Addressability.html"
node --test tests/palace-*culture.mjs
