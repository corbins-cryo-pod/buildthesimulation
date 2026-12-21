# Replaying the Phase 2 numerical experiments

The question is whether the three simulated somatic responses and the ideal differential recording survive changes to numerical resolution. Agreement between two implementations of the same equations is a software check. It cannot establish whether a living target or a bystander would respond.

## Reproduce

From the repository root, install the project dependencies and obtain the native reference output produced by `scripts/palace-selectivity-native.py`. The directory must contain `summary.json` and the two NEURON mesh exports `allen601927090-5.json.gz` and `allen601927090-2.5.json.gz`. The 10 µm mesh and Phase 1 baseline come from the repository. For a local checkout with the native files in `native-output/`, run

```sh
node --test tests/palace-phase2-refine.mjs
node scripts/palace-phase2-refine.mjs native-output js-reference.json.gz 4
```

The last number specifies concurrent workers, from 1 to 8. Omitting it selects two. Each block conditions a cell for 100 ms and restores the conditioned state for each trial. This is an offline calculation. The public simulator retains its prior step limits.

The script checks the original 10 µm asset digest, the two native export digests against the supplied manifest, the fit and source identities, and mesh topology. The manifest and NEURON outputs must come from the same trusted run. Each of the 24 shared Phase 1 rows must reproduce all cell labels with at most 0.00001 mV maximum soma difference, 0.0000001 ms crossing difference and 0.0000001 µV recording RMS difference. Those tighter limits apply only to replaying the identical algorithm. Cross-resolution comparisons retain the published [Phase 1 limits](SELECTIVITY_VERIFICATION.md).

## Read the record

The gzip JSON schema is `bts.selectivity-refinement/1`. The embedded Phase 1 protocol and inputs define the fixed physical problem. The top-level schedule gives the actual Phase 2 mesh, time step and drive grid dimensions. Probe displacements use world XYZ in µm, and time starts at the beginning of each 12 ms trial.

| Array | Trials | Changes |
| --- | ---: | --- |
| `rows` | 64 | 10 µm mesh at 5, 2.5, 1.25 and 0.625 µs, plus 5 and 2.5 µm meshes at 1.25 and 0.625 µs |
| `quadrature` | 24 | Drive grid of 16, 32 or 64 samples per side, with 10 µm mesh and 5 µs step |
| `diagnostic` | 18 | Three matched target conditions × three conductance settings × two resolutions |

Each eight-row block of the first two arrays starts with a zero-current control, followed by center, −X, +X, −Y, +Y, −Z and +Z. Each translation moves the whole probe by 5 µm. The `controlId` indexes the containing array. Each row carries three cells, the summed recording, separate registration coordinates and the largest current balance residual. The 481 soma values start at zero. The 480 differential samples start at 0.025 ms. Compare matching placements on the original time axis with `compare(a,b)` in `verification/compare.js`. Use the finer result as the second argument, or NEURON as the second argument for a cross-solver check.

**Pad sampling.** The reference in `rows` has eight midpoint samples per side of the drive pad. Successive subdivisions preserve each tile's integrated current and the original softening radius of 1.5 / (2√π) µm. Both recording contacts stay at 8 × 8. This isolates integration accuracy under one specified smoothing rule. It leaves sensitivity to contact shape and the physical validity of smoothing open.

## Repeat the focused extension

For the separate native output from `scripts/palace-selectivity-extension.py`, put `summary-extension.json` and `allen601927090-1.25.json.gz` in `native-extra/`. Generate a second file with

```sh
node scripts/palace-phase2-refine.mjs native-extra js-extension.json.gz 3 --extension
```

This follow-up selects center, −X, −Y and +Z after the original discrepancies were identified. The output schema is `bts.selectivity-refinement-extension/1`. The three five-row blocks contain a fresh control followed by these four placements, all at the original drive grid. Two blocks hold the mesh at 10 µm and reduce the step to 0.3125 and 0.15625 µs. The third holds the step at 1.25 µs and tests the 1.25 µm mesh. This isolates one numerical change at a time. It leaves the joint fine-mesh, short-step limit untested.

## Inspect a crossing during the pulse

The target-only diagnostic repeats zero drive, center and +Z at 10 µm / 1.25 µs and 2.5 µm / 0.625 µs. The three modes have identical states through 0.2 ms. They then apply the following changes for the remainder of the trial.

| Mode | Intervention at 0.2 ms |
| --- | --- |
| `active` | Keep the fitted channel dynamics. Verify the full sampled soma trace against the corresponding trial in `rows`. |
| `noNaV` | Set maximal voltage-gated sodium conductance to zero in every compartment. Other mechanisms remain active. |
| `fixedGates` | Hold all gates, sodium state probabilities and intracellular calcium at their onset values. This leaves a linear cable with fixed conductances and reversal potentials. |

For each mode, `somaMv` and `stubMv` are sampled at 0.025 ms. Crossing and peak calculations use every integration step. `somaCrossingMs` and `stubCrossingMs` report first upward crossings of −25 mV. `zeroCrossingMs` reports first upward soma crossing of 0 mV. `recoveryMs` reports the first return below −40 mV following that zero crossing. `offsetMv` is the soma voltage at 1.2 ms. The `post` fields cover times strictly after 1.2 ms, requiring a new upcrossing even if the previous depolarization persists. An absent crossing is null. A large post-drive peak can belong to an event already underway.

The controls test whether a modeled threshold crossing requires active conductances. Removing NaV changes excitability throughout the cable. It cannot localize where excitation began. The final axon compartment lies on a synthetic 60 µm stub whose sampling point changes with segment length. Its voltage cannot demonstrate long-distance propagation in an intact axon. These numerical interventions provide no evidence of biological selectivity or hardware safety.
