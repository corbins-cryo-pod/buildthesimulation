#!/usr/bin/env bash
# Start from the intact virtual positions and individual calibration in access.
set -euo pipefail
root=${1:?access study root}
work=${2:?new working directory}
t=scripts/active-culture/timing
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=${OMP_NUM_THREADS:-6} PYTHONDONTWRITEBYTECODE=1
bash "$t/fixed.sh" "$root" "$work"
bash "$t/joint.sh" "$root" "$work"
python "$t/checkset.py" "$root" "$work"
bash "$t/feedback.sh" "$root" "$work"
bash "$t/extend.sh" "$root" "$work"
bash "$t/controls.sh" "$root" "$work"
python "$t/omit.py" "$root" "$work"
python "$t/export.py" "$root" "$work"
