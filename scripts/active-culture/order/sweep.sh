#!/usr/bin/env bash
set -euo pipefail
root=${1:?access}
work=${2:?work}
binary=${3:?timing solver}
plan=${4:?schedule}
for seed in 386721 410317 527119; do
    echo "$seed"
    "$binary" "$root/$seed/inward" "$work/$seed/$plan.txt" "$work/$seed"
done
