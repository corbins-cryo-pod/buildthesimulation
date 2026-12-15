# Can the network cable reproduce human firing?

**Crystal Palace · Study 06 R · 14 December 2026**

In Connected network choose **Replay human firing**. The same replay is linked from [the synaptic sensitivity study](PALACE_SENSITIVITY.md). Select any of eight voltage records, scrub the common time axis, change the comparison model or download voltage samples.

## Decision

Retain the modified 123-compartment model on the validation bench. The existing culture solver, its synapses, current optimization and previously reported network outcomes are unchanged. Nothing in this experiment estimates the fraction of neurons that electrodes can stimulate independently.

The [previous benchmark](PALACE_FIELDS.md) found no sustained spikes in the reduced cell family on three positive long steps that produced 17 recorded spikes. We tested whether a single new set of parameters could improve both long and brief responses. The human cell comes from [Allen specimen 571654895](https://celltypes.brain-map.org/experiment/electrophysiology/571654895). We reused the archived sweeps and the project's stored NEURON replay. The [recording](https://api.brain-map.org/api/v2/well_known_file_download/618228920) and [model source](https://github.com/AllenInstitute/Human_all_active_models_EAP) provide provenance. No new experiment or NEURON run was performed.

## Findings

| Sweep | Use | Step, pA | ms | Human | Original | Adaptation fit | Fitted cable | Allen replay | Fitted matches ±5 ms |
|---:|:---|---:|---:|---:|---:|---:|---:|---:|---:|
|58|Test|160|1000|12|0|14|13|12|2|
|54|Test|120|1000|2|0|1|2|3|0|
|14|Test|1000|3|0|1|0|0|0|0|
|12|Test|1200|3|1|1|1|1|0|1|
|51|Fit|120|1000|3|0|3|3|3|1|
|41|Fit|100|1000|0|0|0|0|0|0|
|68|Fit|−30|1000|0|0|0|0|0|0|
|15|Fit|1050|3|1|1|1|1|0|1|

Exact counts on the four test sweeps rose from 1/4 to 3/4. The total absolute count error fell from 15 to 1, or 3.75 to 0.25 spikes per sweep. The fitted cable emitted 16 test spikes against 15 observed. Three predictions could be paired to a recorded event within 5 ms. Two of those pairs were from sweep 58. In that sweep the first spike occurred at 42.41 ms versus 87.65 ms recorded. In sweep 54 it came at 396.91 ms versus 343.48 ms recorded. The two 120 pA traces had different measured holding currents. Neither the cause of their variability nor the implied reliability at a repeated identical input is identifiable.

The test data were excluded from parameter optimization and model choice. We already knew the eight responses from the prior benchmark. The split measures transfer between sweeps in one cell. It is neither blinded nor evidence of transfer to another cell. The training history of the archived Allen fit may overlap these measurements. No biological uncertainty interval can be learned from the optimizer's final candidates.

## Models and protocol

All current-clamp replays used the measured rectangular increment plus the archived holding current, converted from pA to nA. There is a 100 ms settling interval before the stored prestimulus window. Only the raw recorded voltage receives the −14 mV correction. The original uses the network's central 16 µm, branched 123-node template with default initial segment and distal sodium densities, 10 µs step, nearest 0.02 mV rate lookup and Hines solver. The original starts from its own equilibrated state. Modified cells start at their leak reversal with corresponding gate values before settling. There is no extracellular field or network input.

Both candidate families use the same solver with a fixed +8 mV shift of the sodium inactivation lookup, including the inactivation time constant. This was an exploratory modeling choice based on the training responses. The post-spike somatic outward conductance increases after an upward −25 mV crossing with a 2 ms lockout. It decays exponentially. The second family adds a transient somatic conductance proportional to the product of activation and availability. Activation tends to 1/(1+exp(−(V+72)/5)) with time constant 3 ms. Availability tends to 1/(1+exp((V+78)/3)) with time constant 135 ms. The two conductances reverse at −90 mV. These phenomenological terms do not establish the identity or kinetics of human channels.

The selected values are shown below. Values without units multiply the corresponding model quantities. Changing effective dendritic load and electrical coupling independently makes these electrical parameters unsuitable as measured geometry.

| Parameter | Selected |
|---|---:|
|Leak reversal, mV|−89.993|
|Dendritic membrane area|0.720|
|Axial coupling along dendrite and to soma|1.470|
|Specific capacitance|1.101|
|Leak density|0.653|
|Dendritic sodium density|1.357|
|Somatic and dendritic potassium density|0.978|
|Initial segment sodium density|1.317|
|Somatic sodium density|3.312|
|Post-spike increment, nS|2.324|
|Post-spike decay, ms|102.66|
|Maximum transient conductance, nS|2.182|

A seeded evolutionary search used 72 starting vectors, up to 32 trials per generation, and retained 40 candidates with distinct losses. The adaptation fit ran 32 generations at 40 µs followed by 10 at 10 µs. The second search was motivated by the overly early first spike on training sweep 51. It started from 40 final adaptation candidates with a randomized transient strength and 32 newly drawn vectors. It used 38 generations at 25 µs and 14 at 10 µs. The two searches had unequal budgets. The loss in fit.py includes early activity, baseline, sampled voltage, spike count, peak and spike timing. The two long silent training steps were truncated to 300 ms during search. Every reported replay uses its complete step. Training losses of 40.23 and 8.42 determined the model choice before scoring the tests. The result depends on the search path, fixed kinetic assumptions and loss weights. It does not establish optimality.

For the main analysis, simulation output is resampled at the archive interval of 0.02 ms for brief steps and 0.1 ms for long steps. Count interpolated upward crossings of −25 mV from onset up to, but excluding, 10 ms past pulse end, with a 2 ms refractory period. Match events in time order, one to one within ±5 ms. This descriptive tolerance is wider than the earlier 1 ms command spacing. It gives no evidence for independence. Scores use unrounded voltages. Cable plots store hundredths of a millivolt.

## Sensitivity

- Keeping the selected parameters fixed and deleting spike-triggered adaptation raised the 160 pA count from 13 to 64. Removing only the transient advanced the first spike from 396.92 to 68.05 ms in test 54 and raised the count from two to three. These are model interventions. The adaptation-only column in the table instead uses a separate fit.
- Test counts held for every combination of 10, 5, 2.5, 1.25 and 0.625 µs steps and nearest or linearly interpolated gate tables. Training sweep 51 gave 3, 2, 3, 3 and 3 spikes with the original lookup and two in every interpolation run. Even at 0.625 µs first-spike times differed by about 25 ms on that sweep. The alternate solver is built only in a temporary directory. Audit times use the solver clock.
- The simulated 120 pA step was also replayed with 27 holding currents per lookup method. With interpolation, both measured biases yielded two spikes. The baseline solver gave two at −1.01298 pA and three at +0.37987 pA. The apparent success in distinguishing the repeats is numerically sensitive.
- All 40 final candidates count three spikes on 51, whereas the 160 pA predictions span 12–15. These are related candidates from a single optimization.

Before any new network estimate, compare channel interpolation and training across independent specimens. Hold out brief pulse trains and recovery intervals. Then separately test propagation, extracellular recruitment and synaptic drive. Good somatic counts alone cannot justify replacing the existing population model.

## Reproduction

Run from the project root. The recorded run used GCC 14.2, OpenMP with eight threads, Python 3.12 and NumPy 2.3.5. Numerical variation can affect the trajectory of the search. Use a fresh output directory. To regenerate the replays directly, extract the numerical supplement and place the adaptation and fitted frozen.json and ensemble.json files under W and W/delayed respectively, then skip both fit.py calls.

```bash
J=scripts/active-culture/excitability
W=$(mktemp -d)
export OMP_NUM_THREADS=8 OPENBLAS_NUM_THREADS=1
g++ -std=c++17 -march=native -O3 -fopenmp "$J/clamp.cpp" -o "$W/clamp"
python "$J/fit.py" "$W/clamp" "$W"
python "$J/fit.py" "$W/clamp" "$W/delayed" --delayed
python "$J/evaluate.py" "$W/clamp" "$W"
python "$J/audit.py" "$W/clamp" "$W"
node --test tests/palace-excitability-culture.mjs
python "$J/offline.py" "$W/exports" "$W"
```

The final command writes the report and numeric archive. The optional movie renderer uses Node with @napi-rs/canvas, FFmpeg and the DM Sans and DM Mono font files. Run `node "$J/movie.cjs" "$W/exports/Neuron-Firing.mp4" /path/to/fonts` with dm-sans and dm-mono subdirectories. The movie captions describe the checked-in run and should be checked after any refit.
