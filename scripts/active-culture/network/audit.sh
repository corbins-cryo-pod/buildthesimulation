#!/usr/bin/env bash
set -euo pipefail
work=$(realpath "${1:?provide steering work directory}")
g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno -Wall -Wextra \
  scripts/active-culture/network/audit.cpp -l:libfftw3.so.3 -o "$work/net-audit"
"$work/net-audit" "$work" > "$work/net-audit.csv"
awk -F, 'NR>1{n++; grid+=($4!=$5); exact+=($5!=$6); half+=($6!=$7)}END{print n,"cells. Changed with scalar, analytic fields, half step:",grid,exact,half}' "$work/net-audit.csv"
