#!/usr/bin/env bash
# Run from the repo root. Calibration bank is frozen before running any of these tests.
set -euo pipefail
w=$(realpath "$1")
d=scripts/active-culture/address
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
n="$w/narrow"
control(){
 "$w/network" "$n/sparse" "$n/basis-$1" "$w/narrow-$2.plan" "$w/$3"
}
control 20-2.5 nearest nearest
control 0-2.5 single bare
control 20-5 single coarse
control 50-2.5 single thick
"$w/network" "$n/sheath" "$n/basis-20-2.5" "$w/narrow-single.plan" "$w/noloss"
"$w/screen" "$w/broad/sparse" "$w/broad/basis-20-2.5" "$w/screenBroad.csv"
python3 -B "$d/freeze.py" "$w" broad screenBroad.csv broad
"$w/network" "$w/broad/sparse" "$w/broad/basis-20-2.5" "$w/broad-single.plan" "$w/wide"
