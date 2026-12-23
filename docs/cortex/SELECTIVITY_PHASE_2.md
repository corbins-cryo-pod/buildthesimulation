# Phase 2 · Can one model predict a human spike?

[Open the interactive experiment](https://buildthesimulation.com/simulations/crystal-palace/fields/?mode=verification&stage=2) · [Study data](../../public/simulations/neuron-selectivity/verification/phase-2/) · [Phase 1](SELECTIVITY_VERIFICATION.md)

**Decision — retain the published fit and keep the four reserved donors unopened.** In six development donors, changing the size of the injected step failed to remove any of 21 false positives. In the separate three-cell simulation, the two solvers agreed at matched settings, but some changes of resolution still changed the waveforms beyond the original limits. Neither result establishes selective extracellular activation.

## 1. What transferred to another human cell?

We used the active model for Allen specimen 601927090 to predict somatic responses to current injected through a recording electrode. The model describes one cell. It has no statistical distribution of excitability across donors or across repeated sweeps.

| Prediction on each omitted donor | Recorded spike, predicted spike | Missed | Extra | Both silent | Mean absolute timing error on pairs | Mean donor loss |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Unchanged fit | 35 | 0 | 21 | 7 | 0.977 ms | 0.4450 |
| Gain chosen on the other five | 35 | 0 | 21 | 7 | 1.327 ms | 0.4489 |

Of the 28 silent recordings, 75% had a predicted spike. Of the 35 paired spikes, 35 original and 34 calibrated predictions fell within 5 ms. An example of degraded timing is specimen 558181151, sweep 10. The recording crossed at 3.31 ms and the calibrated model at 18.62 ms. A correct event label can hide a substantial timing error. The earlier 15-spike experiment used different data. Its fraction cannot serve as a before-and-after comparison.

**Sampling.** The [development protocol](https://github.com/corbins-cryo-pod/buildthesimulation/blob/882cb2ef8b9a43581e2883bf0e4dae7ef4ff265f/scripts/selectivity-phase2/development.md) fixed the selection and scoring design before response extraction. The metadata frame contained 413 human specimens from 42 donors. The 46 layer 3 aspiny specimens represented 23 donors. Removing donors exposed through 16 existing fits left 13 eligible donors. A deterministic hash order assigned nine to development and four to reserve. We selected one specimen per donor. Reserve recordings were never fetched by these experiments. They come from the same database and cannot establish independent acquisition sites.

**Attrition.** We identified 125 eligible positive 3 ms Short Square commands across the nine development donors. Selection by command amplitude and sweep number kept 99. The [holding-current audit](https://github.com/corbins-cryo-pod/buildthesimulation/blob/b06b4797ab8fcd377eb4e94eab1a8265658da279/scripts/selectivity-phase2/bias-audit.md) records a metadata issue found after import. The stimulus channel alone omitted the bias. We excluded 31 unit conflicts and five missing values without replacing donors or inferring currents from voltages. The 63 scored sweeps represent six donors. We kept the other 36 in separate sensitivity analyses. Six more sweeps from source cell 601927090 also had conflicting units. This cell never entered training or scoring.

**Scoring.** Apply the measured hold for 120 ms before the pulse. Change only the 3 ms increment. Continue at hold for 27 ms. Score the first upward −25 mV crossing in [0, 20) ms that reaches 0 mV within 3 ms and recovers below −40 mV by the end of the trace. Use native sample clocks and linear crossing interpolation. Apply −14 mV once to recorded values. Omitting the correction at the same fold multipliers retained the aggregate counts and gave 1.301 ms mean paired error. The interactive traces are 100 µs bin means for display. The detection code never uses these averages.

Each donor contributes its mean loss with equal weight. Both silent costs 0. A missed or extra spike costs 1. Two spikes cost the lesser of 1 and their absolute timing error divided by 5 ms. This scale is exploratory. Each fold chooses among nine gains from 0.5 to 1.5 on the other donors. Five folds chose 0.875 and one chose 1. The all-development optimum of 0.875 is recorded for reproducibility only. The paired loss change was +0.00388 with a descriptive 95% donor bootstrap interval of −0.01549 to +0.02692 (10,000 draws, seed 601927090). Training sets overlap. No gain was applied to the public cable or the external electrode.

### Sensitivity to uncertain holding currents

The counts below are paired spikes / misses / extra spikes / both silent. Timing is mean absolute error in ms on pairs only. These scenarios use the unchanged model and the single 0.875 gain learned on all usable development donors. They were never used to choose a current unit, refit the gain or replace a primary result.

| Excluded commands | Assumption | Original counts | Original timing | 0.875 counts | 0.875 timing |
| --- | --- | --- | ---: | --- | ---: |
| 31 development conflicts | Zero hold | 10 / 4 / 8 / 9 | 6.174 | 10 / 4 / 8 / 9 | 4.364 |
| Same 31 | Treat number as pA | 14 / 0 / 15 / 2 | 5.378 | 14 / 0 / 15 / 2 | 5.308 |
| 5 development absences | Zero hold | 1 / 0 / 3 / 1 | 2.000 | 1 / 0 / 3 / 1 | 1.809 |
| 6 source conflicts | Zero hold | 5 / 0 / 1 / 0 | 0.197 | 5 / 0 / 1 / 0 | 0.538 |
| Same 6 | Treat number as pA | 2 / 3 / 0 / 1 | 5.427 | 0 / 5 / 0 / 1 | No pairs |

### Exploratory checks after scoring

- **Remove the step.** Replaying the holding current alone gave a model event in 16 of 63 windows, including 11 of the 21 false alarms and five of the 35 matched responses. There were 35 distinct holds. These deterministic model controls are reused across repeats. They have no paired human sham observation. In specimen 519853636 the model responded under hold alone on all 12 trials. The model also reached +17.11 to +17.31 mV before the step in those 12 windows. None of the 63 scored recordings had a qualifying event in the preceding 20 ms. The baseline voltage mismatch deserves investigation before further amplitude tuning.
- **Check repeatability.** Two of six repeated command groups had mixed outcomes. At specimen 561432315, a 210 pA step with a 4.9072 pA hold produced four recorded events in five repeats. At specimen 488386504, a 590 pA step with a −1.87852 pA hold produced one in two. The same model state and command always give the same answer. These recordings cannot identify which state variables, histories or sources of noise account for the differences.
- **Check the intracellular solver.** The same 12 unscaled commands at two time steps gave 24 of 24 passing JavaScript versus NEURON comparisons. Reducing the step from 5 to 1.25 µs preserved all 12 labels, but only four passed all waveform limits in either solver. Retain this numerical uncertainty in interpreting the timing errors.

## 2. Can the three-cell calculation be reproduced?

We reconstructed Allen 601927090 from its original morphology and fitted mechanisms in NEURON 9.0.1. Three uncoupled copies receive the same translated probe field. The study holds geometry, hypothetical ±25 µA biphasic pulse, tissue conductivity and temperature fixed. We varied one numerical quantity at a time. The initial seven placements were center and ±5 µm on each axis. The focused extension tested center, −X, −Y and +Z after viewing the original results. The final time study tested center alone. The finest space and time resolutions were never combined.

| Comparison | Passing driven pairs | Interpretation |
| --- | ---: | --- |
| JavaScript and NEURON, matched physical and numerical settings | 68/68 | All 11 matched zero-current controls also passed. Shared assumptions remain. |
| Spatial length 10 → 5 → 2.5 µm at 0.625 µs | 4/7, then 5/7 | Two positions still exceeded a limit. |
| Spatial length 2.5 → 1.25 µm at 1.25 µs | 4/4 | Only the four selected positions were run. |
| Drive grid 8 → 16 → 32 → 64 samples per side | 4/7, 5/7, 7/7 | At 10 µm and 5 µs, preserve the original smoothing radius and both recording grids. |
| Native center, time step 0.0390625 → 0.01953125 µs at 10 µm | 1/1 | Target crossing 1.448277 ms. Maximum timing difference 0.004245 ms, RMS 0.229 mV and maximum error 2.760 mV. |

Each comparison uses all three cells and the ideal summed differential signal on a common, unshifted clock. Require matching event classifications, at most 0.1 ms timing difference, 1 mV somatic RMS, 5 mV peak absolute difference, neural recording RMS no larger than the greater of 0.01 µV and 5% of reference peak, and current residual no larger than 10⁻⁸ nA. The original fit gave a center event at 2.566 ms with a 5 µs step. At 0.0390625 µs this had moved to 1.453 ms. The preceding halving still differed by 5.57 mV at its worst sample. No time shift was used to improve agreement.

**The +Z event.** At 2.5 µm and 0.625 µs the target crossed at 0.598 ms, before drive offset at 1.2 ms. Its peak was +18.75 mV with the full model, −49.32 mV without voltage-gated sodium conductance and −49.24 mV with gates and calcium fixed. The controls start from the same conditioned state. This supports sodium dependence in this model. There was no new qualifying crossing after the drive. The synthetic 60 µm axon stub cannot demonstrate propagation along an intact axon.

## 3. What would change the decision?

First resolve the remaining position and current-clamp waveform differences. Check joint space and time refinement at the difficult positions. Develop a model of the pre-pulse state using development donors only. Compare held-out repeat probabilities and timing with the current deterministic comparator. Do not use the four reserved donors to select a model.

For an independent extracellular test, follow the [confirmation protocol](SELECTIVITY_CONFIRMATION.md). Reserve complete preparations, donors and acquisition sites. Freeze the model, paired active and sham predictions and maximum errors under independent expert review before outcome access. Record target and both bystanders independently. Preserve missing outcomes and require a propagation endpoint before making claims about downstream transmission. The [plan template](../../public/simulations/neuron-selectivity/verification/phase-2/confirmation-plan.json) deliberately fails readiness because those inputs and approvals are absent.

## Reproduction

From the repository root, use Node 22 and Python 3.12. The published archive can be checked offline with the following commands. The Python checks use NumPy and h5py. The replay tests use only the released derived files and synthetic fixtures.

```sh
node --test tests/palace-neuron-fields.mjs tests/palace-selectivity-*.mjs tests/palace-verification*.mjs tests/palace-confirmation.mjs tests/palace-phase2-*.mjs
for t in tests/palace_selectivity_*_test.py
do
  python "$t" || exit 1
done
```

To regenerate the human results, the following commands download only the [pinned development and source files](../../scripts/selectivity-phase2/sources.json). Temporary raw NWB files are removed after use. Run from a fresh working directory at the repository root.

```sh
python -m pip install numpy==2.2.6 h5py==3.14.0
out=artifacts/phase-2
mkdir -p "$out"
python scripts/selectivity-phase2/measure.py
node scripts/selectivity-phase2/replay.mjs artifacts/selectivity-development/measurements.json "$out/development.json" 4
node scripts/selectivity-phase2/hold-control.mjs "$out/development.json" "$out/hold-control.json"
python scripts/selectivity-phase2/trace-windows.py
node scripts/selectivity-phase2/traces.mjs "$out" artifacts/selectivity-traces/windows.json.gz 4
```

Follow the [native build and clamp instructions](SELECTIVITY_NATIVE.md) to create the primary, extension and nominal NEURON files in `native-output/` and both clamp exports in `clamp-output/`. The [JavaScript refinement guide](SELECTIVITY_REFINEMENT.md) explains the matched simulations. With the same output variable, run

```sh
python scripts/palace-selectivity-geometry.py native-output --extension
node scripts/palace-phase2-refine.mjs native-output native-output/js-reference.json.gz 4
node scripts/palace-phase2-refine.mjs native-output native-output/js-extension.json.gz 3 --extension
node scripts/selectivity-phase2/numerics.mjs native-output "$out"
node scripts/selectivity-phase2/compare-clamp.mjs clamp-output "$out/clamp.json"
```

The public archive contains trial identities, command parameters, comparison results, the original analysis grids, compressed trace blocks and file digests. The manual workflow logs document the [human replay](https://github.com/corbins-cryo-pod/buildthesimulation/actions/runs/50878380943), [display windows](https://github.com/corbins-cryo-pod/buildthesimulation/actions/runs/50881692207), [clamp checks](https://github.com/corbins-cryo-pod/buildthesimulation/actions/runs/50878414898), [native baseline](https://github.com/corbins-cryo-pod/buildthesimulation/actions/runs/50875494112), [extension](https://github.com/corbins-cryo-pod/buildthesimulation/actions/runs/50876738614) and [final halving series](https://github.com/corbins-cryo-pod/buildthesimulation/actions/runs/50879087273). Workflow artifacts can expire. Rerun the generators to obtain full intermediate files.

**Source credit.** The [Allen Cell Types Database](https://celltypes.brain-map.org/), © Allen Institute for Brain Science, supplied the human recordings for this noncommercial research analysis. See the [physiology documentation](https://brain-map.org/support/documentation/cell-types-database-physiology-and-morphology), [source cell](https://celltypes.brain-map.org/experiment/electrophysiology/601927090), [Mosher, Wei et al. (2020)](https://doi.org/10.1016/j.celrep.2020.02.027) and [pinned upstream model](https://github.com/AllenInstitute/Human_all_active_models_EAP/tree/750e7840cc1a9eb32492c924e79609a85a893b8a). The Allen Institute has not endorsed this analysis.
