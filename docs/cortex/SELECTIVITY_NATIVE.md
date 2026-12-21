# Reproducing the native selectivity checks

The native calculation rebuilds Allen 601927090 from its SWC, fitted parameters and original NMODL, checks the reconstruction against the published 10 µm geometry and solves each sealed cell in NEURON 9.0.1. The JavaScript solver supplies no voltages, currents, event times or pad fields. Both implementations share the fit, morphology convention, finite-pad approximation and event definition. Agreement tests implementation consistency. It leaves biological validity and convergence under refinement open.

## Run from the repository root

Use Python 3.12 on Linux x86-64 with a C++ compiler and Make. The working directory for each Python simulation must be separate from the build directory so NEURON loads the mechanism library only once. The example keeps dependencies and binaries in a temporary directory.

```sh
set -eu
repo="$PWD"
work="$(mktemp -d)"
python3.12 -m venv "$work/env"
. "$work/env/bin/activate"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python -m pip install --only-binary=:all: neuron==9.0.1 numpy==2.2.6
python tests/palace_selectivity_native_test.py
mkdir "$work/build"
(cd "$work/build" && nrnivmodl "$repo/scripts/cortex-active-mechanisms")
export CORTEX_ACTIVE_MECHANISM_LIBRARY="$work/build/x86_64/libnrnmech.so"
cd "$work"
python -u "$repo/scripts/palace-selectivity-native.py" --output "$repo/native-output"
python -u "$repo/scripts/palace-selectivity-extension.py" --output "$repo/native-output"
```

The extension pins the original native script by SHA-256. Use both from the same study release. The two workflows also produce the separate artifacts `selectivity-native` and `selectivity-extension`. Extract both to `native-output/` before [replaying in JavaScript](SELECTIVITY_REFINEMENT.md). The extension's three independent jobs can also be run locally via `--part time-03125`, `--part time-015625` and `--part mesh-125` with the same output directory. Once all three finish, run `python scripts/palace-selectivity-extension.py --merge PARTS_DIRECTORY --output native-output` from the repository root.

| Output | Mesh (µm) | Steps (µs) | Rows per resolution |
| --- | ---: | --- | ---: |
| `reference.json.gz` | 10 | 5, 2.5, 1.25, 0.625 | 8 |
| `reference.json.gz` | 5 and 2.5 | 1.25, 0.625 | 8 |
| `reference-extension.json.gz` | 10 | 0.3125, 0.15625 | 5 |
| `reference-extension.json.gz` | 1.25 | 1.25 | 5 |

Every block starts with a new zero-current control at the same resolution. The full study follows it with nominal placement, then −X, +X, −Y, +Y, −Z and +Z. The targeted extension uses nominal, −X, −Y and +Z. All translations are 5 µm. The index `controlId` refers to a row in that same record. The final model exports are `allen601927090-5.json.gz`, `allen601927090-2.5.json.gz` and `allen601927090-1.25.json.gz`. Each summary records file digests, geometry counts, response labels and any issues. Use the full records for waveform checks.

## Check the exported geometry

From the repository root, run `python scripts/palace-selectivity-geometry.py native-output --extension` to check all four meshes. Omit `--extension` for the main set. The independent audit checks each file digest and compares the section attachments, lengths, areas, axial resistance, field locations and taper along the full reconstructed paths. The two directed axon sections must each measure 30 µm. It also reconstructs physical areas and axial resistance from tapered frustums. The latter checks allow 10⁻⁶ relative error to accommodate single-precision path coordinates on the synthetic stub. These are geometry consistency checks. The waveform limits remain unchanged.

## What to compare

At each resolution the script conditions the native cable from −80 mV at 34 °C for 100 ms and saves the complete dynamic state. It restores the checkpoint before each target or neighbor trial. The two phases span 0.2–0.7 and 0.7–1.2 ms with currents of −25 and +25 µA. All transitions fall on integration boundaries. NEURON uses fixed steps with `secondorder = 0` and its extracellular mechanism. On each physical compartment, the imposed potential is computed independently in SI units from the translated finite pad.

Every physical membrane voltage is checked at every integration step. A somatic event requires an upward −25 mV crossing, a peak of at least 0 mV within 3 ms and recovery below −40 mV. Crossing and recovery times are interpolated. During-drive events retain that flag. A qualifying waveform alone cannot distinguish direct forcing from active propagation.

Each sampled recording projects outward `i_membrane_` currents in nA onto the site 2 minus site 12 lead in µV/nA. Junctions have no membrane source. The sealed-cell current residual is tested after every integration step. Waveforms use the shared 25 µs sampling grid, with 481 soma samples including time zero and 480 current-derived samples starting at 25 µs. Only reported sample times are converted to the JavaScript Float32 grid. The solver and voltage values retain double precision.

Apply the [original comparison limits](SELECTIVITY_VERIFICATION.md) unchanged to all three cells and their summed recording. For implementation checks, compare the identical resolution and shift across solvers. For time sensitivity, hold mesh fixed and halve the step. For spatial sensitivity, hold the step fixed and compare adjacent meshes. The new 1.25 µm mesh pairs with 2.5 µm at 1.25 µs. Combining the smallest mesh and shortest step from different runs would change both factors. Preserve raw, unaligned traces even when event times agree.

## Final nominal time checks

The final sequence fixes the 10 µm mesh, nominal geometry and pulse. At each step a fresh zero control and the driven trial include all three cells. The planned steps are 0.078125, 0.0390625 and 0.01953125 µs. Stop at the last step regardless of agreement. Compare each with the previous step, beginning with 0.15625 µs from the targeted extension. A pass at nominal placement does not extend to other placements.

With the same shell variables and compiled library, run the following away from the build directory.

```sh
python -u "$repo/scripts/palace-selectivity-nominal.py" --output "$repo/native-output"
```

The `selectivity-nominal` artifact contains `reference-nominal.json.gz` and `summary-nominal.json`. The separate `nominal-part-*` files hold one complete control and trial pair each. Keep an incomplete sequence marked as such if any job fails.

## Intracellular command check

This separate experiment applies 12 unscaled development commands to the fixed 601927090 cable. It uses only two commands from each of six donors with usable holding-current metadata. It does not use the donor's measured response to drive or modify the model. The frozen input records the donor, source cell, sweep, holding current and pulse increment. The native and JavaScript solvers independently repeat the commands at 5 and 1.25 µs using a 10 µm mesh. Use Node.js 22 and the same Python environment.

```sh
cd "$repo"
python tests/palace_selectivity_clamp_test.py
node --test tests/palace-selectivity-clamp.mjs
python scripts/selectivity-phase2/native-clamp.py --output clamp-output
node scripts/selectivity-phase2/js-clamp.mjs clamp-output/js-clamp.json.gz
node scripts/selectivity-phase2/compare-clamp.mjs clamp-output clamp.json
```

Both models receive the holding current for 100 ms of conditioning, 20 ms before onset and throughout the trial. At onset the command adds its increment for 3 ms followed by 27 ms at the holding level. The reported trace starts at pulse onset and contains 1,201 samples on the common 25 µs grid. Check event candidates at each integration step in the half-open interval [0, 20) ms. A dip below −40 mV before overshoot retires a candidate. The qualifying crossing must reach 0 mV within 3 ms and recover below −40 mV before the trace ends.

The comparison reports event-label agreement, event-time error for paired events, RMS and maximum absolute voltage differences on the unshifted traces. It uses the original 0.1 ms, 1 mV and 5 mV limits. Report cross-solver agreement at fixed step separately from time refinement within each solver. The additional JS 5 µs to native 1.25 µs comparison changes both factors. No ideal extracellular recording exists in this current-clamp test.
