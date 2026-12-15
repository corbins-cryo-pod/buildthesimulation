#!/usr/bin/env bash
# From the repository root after reach/run.sh and fields/run.sh
# Arguments are fresh scratch directory, completed reach and fields directories.
set -euo pipefail
out=${1:?new scratch directory}
old=${2:?reach results}
fields=${3:?field results}
g=scripts/active-culture/architecture
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
mkdir -p "$out"
ln -sf "$(realpath "$fields/faster/recruit")" "$out/faster"
g++ -std=c++17 -O3 -fopenmp -march=native -shared -fPIC "$g/sample.cpp" -o "$out/sample.so"
python "$g/geometry.py" "$out" tissue
for h in 2.5 5;do
    jobs=()
    for k in 0 1 2;do
        python "$g/geometry.py" "$out" "$h" "$k" 3 &
        jobs+=($!)
    done
    for pid in "${jobs[@]}";do wait "$pid";done
done
python "$g/trial.py" "$out" "$old"
python "$g/groups.py" "$out" "$old"
python "$g/drawing.py" public/models/cortex/validation/culture/architecture/layout.svg
python "$g/report.py" "$out" "$old" "$fields"
