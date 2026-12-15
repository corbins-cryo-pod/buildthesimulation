#!/usr/bin/env bash
set -euo pipefail
w=$(realpath "$1")
d=scripts/active-culture/address
for cuff in 0 50;do
 test -s "$w/screen$cuff.csv" || "$w/screen" "$w/narrow/sparse" "$w/narrow/basis-$cuff-2.5" "$w/screen$cuff.csv"
 python3 -B "$d/freeze.py" "$w" narrow "screen$cuff.csv" "fit$cuff"
 "$w/network" "$w/narrow/sparse" "$w/narrow/basis-$cuff-2.5" "$w/fit$cuff-single.plan" "$w/fit$cuff"
done
