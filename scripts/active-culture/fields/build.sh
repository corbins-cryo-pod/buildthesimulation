#!/usr/bin/env bash
set -eu
s=scripts/active-culture
x=$s/fields
dest=${1:?pass study output path}
mkdir -p "$dest"/faster
flags=(-std=c++17 -O3 -fno-math-errno -march=native -fopenmp)
g++ "${flags[@]}" -shared -fPIC "$x/interpolate.cpp" -o "$dest/interpolate.so"
for src in focus clamp velocity;do g++ "${flags[@]}" "$x/$src.cpp" -o "$dest/$src";done
g++ "${flags[@]}" -DDISTAL_GAIN=2.5 -DFIELD_QUIET_LIMIT=-73.24 "$s/reach/recruit.cpp" -o "$dest/faster/recruit"
g++ "${flags[@]}" -DDISTAL_GAIN=2.5 -DFIELD_QUIET_LIMIT=-73.24 -DREACH_SCREEN "$s/address/screen.cpp" -o "$dest/faster/screen"
g++ "${flags[@]}" -DDISTAL_GAIN=2.5 -DFIELD_QUIET_LIMIT=-73.24 "$x/focus.cpp" -o "$dest/faster/focus"
g++ "${flags[@]}" -DDISTAL_GAIN=2.5 -DFIELD_QUIET_LIMIT=-73.24 "$x/clamp.cpp" -o "$dest/faster/clamp"
g++ "${flags[@]}" "$x/onset.cpp" -o "$dest/onset"
ln -sf ../interpolate.so "$dest/faster/interpolate.so"
g++ "${flags[@]}" -DDISTAL_GAIN=2.5 -DFIELD_QUIET_LIMIT=-73.24 "$x/checkbound.cpp" -o "$dest/checkbound"
"$dest/checkbound"
