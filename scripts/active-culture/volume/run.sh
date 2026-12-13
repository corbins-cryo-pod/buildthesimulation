#!/usr/bin/env bash
# From the repository root, with an empty work directory.
set -euo pipefail
root=$(realpath "${1:?provide a work directory}")
src=scripts/active-culture/volume
dest=public/models/cortex/validation/culture/volume
mkdir -p "$root"
export OPENBLAS_NUM_THREADS=1
python3 -B "$src/design.py" "$root"
python3 -B "$src/field.py" "$root"
python3 -B "$src/refine.py" "$root"
bash "$src/replay.sh" "$root"
python3 -B "$src/pack.py" "$root" "$dest"
python3 -B "$src/offline.py" "$root/Implant-Laboratory.html"
node --test tests/palace-volume-culture.mjs
