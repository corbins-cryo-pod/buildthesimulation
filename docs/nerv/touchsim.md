# Nerve and TouchSim under a centered probe

**The largest disagreement occurs in high-frequency vibration.** At a 225 Hz drive with 25 µm peak displacement, Nerve generated 11.42 spikes/s per FA-II fiber. TouchSim generated 318.75 spikes/s per PC model under the same displacement trace. At 1 mm sustained indentation, the corresponding SA-I and SA1 means were closer, at 11.92 and 8.25 spikes/s. These comparisons measure agreement between two simulations. Neither rate is a recording from a human participant.

## Main comparison

Every cell reports **Nerve / TouchSim** in spikes/s per unit. The denominator includes silent units. The windows include the start and exclude the end. Loading, hold and release use one pressure trial. The tap row covers the first of five taps. Both periodic stimuli have a 0.50 mm baseline and 25 µm peak amplitude during the plateau.

| Input | Window in ms | FA-I / RA | SA-I / SA1 | FA-II / PC |
|---|---:|---:|---:|---:|
| No indentation | 0–6,000 | 0 / 0 | 0 / 0 | 0 / 0 |
| Loading | 250–550 | 6.47 / 0 | 9.02 / 8.33 | 2.05 / 0 |
| Hold | 1,500–3,500 | 0 / 0 | 5.99 / 0 | 0 / 0 |
| Release | 4,300–4,700 | 3.62 / 0.28 | 1.84 / 0 | 1.72 / 0 |
| First tap | 360–560 | 4.11 / 15.56 | 6.31 / 12.50 | 1.55 / 7.50 |
| 30 Hz flutter | 1,500–3,500 | 1.49 / 3.33 | 0.84 / 6.25 | 0.22 / 17.50 |
| 225 Hz vibration | 1,500–3,500 | 1.91 / 7.94 | 0.03 / 3.75 | 11.42 / 318.75 |

Weighting the six stimulated windows equally, mean absolute differences were 4.86 spikes/s for FA-I, 3.97 for SA-I and 55.72 for FA-II. The first tap produced 0.82 versus 3.11 spikes per FA-I/RA unit over 200 ms. Comparing the whole trial would dilute the brief response with long silent intervals.

In the 225 Hz window, FA-II/PC units averaged 0.051 and 1.417 spikes per drive cycle. The Nerve vibration rule permits at most one spike per cycle. Its probability of firing on a cycle is also low at this stimulus setting. In contrast, some TouchSim models fired multiple times per cycle. The gap therefore includes a structural difference in the spike generator.

For units with at least ten spikes in that window, the mean within-unit vector strength was 0.985 in Nerve (340 of 362 units) and 0.612 in TouchSim (4 of 4 models). For each unit we took the magnitude of the mean of exp(2πift), with t in seconds and f in Hz. A value near one indicates concentration at one phase. A unit can skip most cycles and still have high phase concentration. The different inclusion rates, masked silent units and finite spike counts make this a descriptive timing check.

## Sensitivity to displacement

The following checks halve or double the primary displacement or vibration amplitude. Each window runs from 1,500 to 3,500 ms. Rates have the same units and ordering as above. The high-frequency FA-II discrepancy persisted across this range.

| Input | FA-I / RA | SA-I / SA1 | FA-II / PC |
|---|---:|---:|---:|
| Hold at 0.25 mm | 0 / 0 | 2.98 / 0 | 0 / 0 |
| Hold at 1.00 mm | 0 / 0 | 11.92 / 8.25 | 0 / 0 |
| 30 Hz, 12.5 µm | 0.76 / 0 | 0.44 / 4.00 | 0.11 / 15.00 |
| 30 Hz, 50 µm | 2.92 / 21.39 | 1.66 / 10.625 | 0.41 / 22.50 |
| 225 Hz, 12.5 µm | 0.98 / 3.56 | 0.01 / 2.00 | 5.69 / 296.88 |
| 225 Hz, 50 µm | 3.85 / 15.17 | 0.04 / 5.50 | 22.74 / 337.50 |

## How the inputs were matched

1. We used Nerve `nerv-r1`, seed 42 and trial 0. We included every synthetic palmar index-finger mechanoreceptor in the three supported classes routed through the median nerve at the wrist. This gave 1,199 FA-I, 756 SA-I and 362 FA-II parents. Each was stimulated separately at its own receptive center. The placements are separate experiments. A simultaneous population response would require a shared probe location.
2. We ran the unmodified Python TouchSim 0.1.2 implementation with all nine RA, four SA1 and four PC parameter sets at the origin on its default infinite sheet. We disabled added noise and recording-site delay. Nerve supplied local initiation times from `train()` before conduction. The Nerve generator retained its seeded timing variation. The comparison used one realization.
3. For every condition, the harness sampled Nerve's actual indentation waveform at 5,000 samples/s for six seconds and supplied all 30,000 values directly to TouchSim. Pressure rises smoothly over 260 ms beginning at 250 ms and returns to zero by 4,560 ms. A tap lasts 160 ms with 52 ms shoulders. The periodic drives use texture gains 0.1, 0.2 or 0.4 around a 0.50 mm baseline.
4. A single TouchSim pin of radius 1.68 mm produces a static load of 0.20 N per mm of indentation in this implementation. We chose this radius to match the Nerve control pair 0.10 N and 0.50 mm. We verified the one-pin load profile numerically for every input. Static and tap load histories matched within 10⁻⁹ N. During vibration, Nerve modulates displacement and force by different fractions. The maximum absolute load discrepancies were 0.6, 1.2 and 2.4 mN at 12.5, 25 and 50 µm, respectively. Displacement remained matched.
5. Nerve uses a phenomenological event generator. TouchSim computes a mechanical response and drives fitted neuron models. Comparing identical displacement commands does not equate their underlying tissue stresses. We made no parameter adjustments to fit outcomes. The test excludes off-center recruitment, spatial interactions, nerve propagation, SA-II, motor and autonomic activity.

## Provenance and reproduction

Saal HP, Delhaye BP, Rayhaun BC and Bensmaia SJ. [Simulating tactile signals from the whole hand with millisecond precision](https://doi.org/10.1073/pnas.1704856114). PNAS 114, E5693–E5702 (2017). The original model used monkey single-afferent recordings for fitting and separate monkey and human measurements for evaluation. The [training-data review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9201416/) identifies rhesus macaques and sinusoidal and bandpass-noise vibration stimuli. This run used the published parameter sets. It contains no independent human donor trial and cannot establish human predictive accuracy.

[Python TouchSim](https://github.com/hsaal/touchsim/tree/c67860f6334728d088b1a5a8de91c058c10368eb) is credited to Hannes Saal and the TouchSim contributors under the [MIT license](https://github.com/hsaal/touchsim/blob/c67860f6334728d088b1a5a8de91c058c10368eb/LICENSE). The harness imports a separately installed copy. No TouchSim source, parameter arrays, hand maps or external raw recordings are bundled.

Run from the project root in a separate Python environment with Node available. The harness computes only the benchmark. It does not modify the laboratory.

```sh
python3 -m pip install "git+https://github.com/hsaal/touchsim.git@c67860f6334728d088b1a5a8de91c058c10368eb"
NUMBA_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 scripts/nerv-touchsim.py
NUMBA_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 scripts/nerv-touchsim.py --json
```

The run used Python 3.12.16, Node 24.24.0, NumPy 2.3.5, SciPy 1.17.0, Numba 0.62.1, llvmlite 0.45.1, scikit-image 0.25.2, Matplotlib 3.10.8 and Pillow 13.0.0. The 29 upstream response, mechanics and wave propagation test functions passed. Two complete harness runs produced byte-identical JSON. The two local scripts are `scripts/nerv-touchsim.mjs` and `scripts/nerv-touchsim.py`. The JSON output includes the condition settings, mean counts, rates, number active, eligible sample sizes, phase statistics and maximum load discrepancies.

The population module used here has SHA-256 digest `9b5f75cbccb1f91f68b6c4174af70a01213e48c77b4b3ea3689f33ae79041034`.
