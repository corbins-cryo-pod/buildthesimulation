#!/usr/bin/env bash
set -euo pipefail
root=${1:?source}
work=${2:?work}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
for seed in 386721 410317 527119;do
    p="$work/$seed"
    grep '^joint_5000_1_100 ' "$p/joint.txt" | sed 's/^joint_/_/' > "$p/dense-proposal.txt"
    "$work/longfit" "$root/$seed/inward" "$p/dense-proposal.txt" "$p/dense.txt" "$p/dense-correction.csv"
    cat "$p/dense.txt" > "$p/controls.txt"
    grep -hE '^guard_(1000_(1|4)|5000_(1|5))_100 ' "$p/guard.txt" "$p/extended.txt" "$p/dense.txt" | sed -E 's/^guard_(\S+ [0-9]+ 100) 1 /offguard_\1 0 /' >> "$p/controls.txt"
    test "$(wc -l < "$p/controls.txt")" = 5
    "$work/sim" "$root/$seed/inward" "$p/controls.txt" "$p"
done
