#!/usr/bin/env bash
# Run at repository root. First argument is a new output folder. The second
# is a complete result from scripts/active-culture/reach/run.sh.
set -euo pipefail
x=scripts/active-culture/fields
root=${1:?supply a new work directory}
base=${2:?supply the prior eight-shank work directory}
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
bash "$x/build.sh" "$root"
"$root/velocity" > "$root/speeds.txt"
python "$x/benchmark.py" "$root"
for spec in 571654895 601927090 508378649;do node "$x/arbors.mjs" "$root" "$spec";done
python "$x/compare.py" "$root" "$base" virtual fixed plane lattice
python "$x/refine.py" "$root" "$base"
python "$x/focus.py" "$root"
python "$x/external.py" "$root"
python "$x/onset.py" "$root"
python "$x/sensitivity.py" "$root" "$base"
python "$x/menu.py" "$root" "$base" shank virtual plane lattice
python "$x/export.py" "$root" "$base"
