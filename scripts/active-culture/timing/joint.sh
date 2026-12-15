#!/usr/bin/env bash
set -euo pipefail
root=${1:?path to previous access study}
work=${2:?work directory}
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
python scripts/active-culture/timing/optimize.py "$root" "$work"
for seed in 386721 410317 527119;do
   "$work/sim" "$root/$seed/inward" "$work/$seed/joint.txt" "$work/$seed"
done
