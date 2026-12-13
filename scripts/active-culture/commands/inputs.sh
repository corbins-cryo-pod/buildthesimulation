#!/usr/bin/env bash
set -euo pipefail
w=$(realpath "$1")
out=$w/commands
mkdir -p "$out"
for f in spaced.txt spaced.csv; do ln -sf "$w/$f" "$out/$f"; done
node scripts/active-culture/commands/assign.mjs > "$out/masks"
for k in {1..10}; do
 n=$((9200+k)); if [ "$k" = 1 ]; then n=9131; fi
 for suffix in txt bin; do ln -sf "$w/s-spaced-all-$n-40-steered.$suffix" "$out/base-all-$k-40-steered.$suffix"; done
 ln -sf "$w/net-$n-network.csv" "$out/before-$k.csv"
 ln -sf "$w/net-$n.field" "$out/before-$k.field"
done
