#!/usr/bin/env bash
set -euo pipefail
access=${1:?access}
work=${2:?experiment work}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-7}
j=scripts/active-culture/sensitivity
audit="$work/check"
mkdir -p "$audit"
g++ -O3 -std=c++17 -DSYNAPSE_OBSERVE -fopenmp -march=native -fno-math-errno "$j/experiment.cpp" -o "$audit/record"
for seed in 386721 410317 527119;do
    mkdir -p "$audit/$seed"
    cp "$work/$seed/command.txt" "$audit/$seed/"
    if [[ "$seed" == 386721 ]];then
        grep -E '^(base|off|exc|inh|g50|mixed) ' "$work/conditions.txt" >"$audit/$seed/plan.txt"
    else
        grep -E '^(base|off) ' "$work/conditions.txt" >"$audit/$seed/plan.txt"
    fi
    "$audit/record" "$access" "$audit" "$seed" "$audit/$seed/plan.txt" all
done
