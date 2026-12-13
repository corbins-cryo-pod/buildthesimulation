# Do the calibrated commands still work in a connected culture?

Open **Neuron validation → Design search → Explore 10,000 neurons → See the active neuron test → Compare local returns and current steering → Follow all 10,000 cells through a connected network**. The viewer is at `/simulations/crystal-palace/validation/culture/active/steering/network/`. It uses recorded solver outputs. Map markers indicate projected axon initial segment (AIS) midpoints. All IDs are one-based and local to a sheet.

The [connected current optimization study](PALACE_CONNECTED_STEERING.md) retains these ten groups, runs the 30 planned additional commands and evaluates both strategies across all 40. The scores below describe the earlier study.

## Watch or inspect

Choose **Watch the animation** or open `/simulations/crystal-palace/validation/culture/active/steering/network/replay/`. The 69-second film shows the calibrated pulse, whole-sheet maps, a post-pulse response in cell 6,380, an axon event without a positive soma crossing in cell 1,432, a synaptic strength comparison and the scoring of all ten groups. The clock in the film shows simulated milliseconds. The playback bar measures real seconds. The six chapters use different time scales.

To inspect these events, select **One pattern at a time → Coverage group 1 · 9131**, set **Soma + main axon** and look up cell 6380. Press **Replay** to start at stimulus onset, pause or change the cutoff with the slider, and compare the same pattern with synapses off. The first positive soma sample is 3.47 ms and the main tip reaches threshold at 4.81 ms with synapses on. Cell 1432 triggers every tip detector but misses the soma threshold. Select **All three tips + strict veto** to flag the unrequested tip response. The inspector displays cumulative classifications. The film uses actual voltage samples for the individual axon close-ups and cumulative classifications for the culture maps.

**Trace provenance.** Pattern 9131 was replayed with both synapse settings. The solver recorded the equilibrium and post-step voltages at 0.01 ms intervals in 123 compartments for seven selected cells. Both full-cell CSVs matched the original runs byte for byte, and the five detector times for all seven cells matched in both conditions. The film uses three illustrative cells (3214, 6380 and 1432) and stores only the needed time intervals. The camera shows selected locations in projection, hiding the vertical dendrite. Cable lengths use the modeled geometry. Widths and light effects emphasize signals. The film uses soma centers for cell maps. The separate inspector retains AIS midpoints. An axon can extend beyond the modeled electrode sheet.

The asset `public/models/cortex/validation/culture/replay/events.json` contains base64 arrays. The arrays `xy` (interleaved soma coordinates in tenths of a micrometer) and `ais`, `network`, `strong` (first full-response steps, 0 for absent) use unsigned little-endian 16-bit values. `wanted` holds the pattern flag and `states` holds group, hit, main pass and strict pass as bytes per cell. Sites contain the local contact centers and simulated signed weight rounded to 1 nA. Each cell stores its node coordinates in µm, exact detector steps, connected voltages in step-major order and the uncoupled soma trace. Voltages use signed 16-bit hundredths of a millivolt. `tests/palace-replay-culture.mjs` checks timings, coordinates and group assignments against the separate inspector data.

## Findings

The coverage test produced **9,886 on-cue responses in 10,000 distinct cells** with synapses enabled. Of those, 1,043 also met the main criterion on another command. The remaining **8,843 (88.43%)** passed both requirements through 15 ms. This is selectivity in the ten specified groups. No set of independent individual channels has been demonstrated.

| Coverage rule | Links | On cue | Any off-cue group | Pass both | Share |
| --- | --- | ---: | ---: | ---: | ---: |
| Earlier straight model, 5 ms | Off | 9,918 | 148 | 9,770 | 97.70% |
| Main criterion, 5 ms | On | 9,886 | 314 | 9,575 | 95.75% |
| Main criterion, 15 ms | Off | 9,886 | 155 | 9,734 | 97.34% |
| Main criterion, 15 ms | On | 9,886 | 1,049 | 8,843 | 88.43% |
| Soma only, 15 ms | On | 9,886 | 1,049 | 8,843 | 88.43% |
| Strict, 15 ms | Off | 9,886 | 160 | 9,729 | 97.29% |
| Strict, 15 ms | On | 9,886 | 1,651 | 8,244 | 82.44% |

On the eight earlier unrestricted patterns, target responses stayed close to the previous 7,961/8,000. The larger change was in unintended responses. Comparing matched cells with the same commands and 15 ms window, the reference network added 630 unintended full responses and 693 unintended soma responses. It lost none of the corresponding uncoupled responses. These are cell–pattern counts. A dash means that the arm ended at 5 ms.

| Eight patterns | Hits at 5 ms | Extras at 5 ms | Hits at 15 ms | Extras at 15 ms | Soma extras at 15 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Straight axon | 7,961 | 118 | — | — | — |
| Two collateral branches | 7,960 | 119 | — | — | — |
| Branches and AIS variation | 7,944 | 126 | 7,944 | 126 | 126 |
| Same cells, 0.5× links | 7,944 | 126 | 7,944 | 126 | 126 |
| Same cells, reference links | 7,944 | 197 | 7,944 | 756 | 819 |
| Same cells, 2× links | 7,944 | 11,999 | 7,945 | 23,930 | 34,821 |
| Independent shaft stress, links off | 5,240 | 72 | — | — | — |

Full responses use the soma and main axon. In the shaft stress test, 7,944 targets still produced somatic responses by 5 ms. For the first spaced pattern with reference links, 122 unrequested cells had a soma response by 15 ms and 82 more registered a terminal event alone. In the original pattern 8131, target 2,121 reached all three tips while missing the soma detector even with links off.

## Two different questions

1. **Transfer.** The eight unrestricted [steering patterns](PALACE_STEERING.md) used 1,000 simultaneous targets apiece. Seeds 8131–8134 requested 3,440 distinct cells on the original sheet and 9131–9134 requested 3,436 on the spaced sheet. Each sheet contains 10,000 cells. The 8,000 requests include repeats. Each arm of a comparison reuses the identical signed electrode vector, target IDs, cell positions and pulse timing. A cell can be counted once per pattern. All conditions start from equilibrium.
2. **Coverage.** The ten disjoint masks on the spaced sheet use every neuron once as a target and nine times as an unrequested cell. Starting with the MT19937 shuffle of seed 9131, split the shuffled IDs into consecutive 1,000-cell groups. Keep the existing vector for group 1. Optimize each of the other nine using the same individually calibrated sites, 40 µm local return basis, signed limits and ten-round margin search. The IDs 9202–9210 denote these groups. No failed target is removed. Group 1 also belongs to the eight-pattern comparison. Never pool the two denominators. Coverage is scored per unique cell over all ten patterns.

The 385 × 210 grid has 5 × 9 µm rectangular openings on a 10 µm pitch. The coverage patterns use 5,782–6,080 nonzero net weights each. The [earlier calibration study](PALACE_ACTIVE_CULTURE.md) gives the original detector and conductance definitions. The optimization observes the original simulated responses for each group. None of the new connected outcomes feeds back into the weights. We are measuring transfer of those commands. An optimizer with access to network responses might do better or worse. These virtual scenes omit electrode impedance, interface dynamics, artifacts, routing, channel availability and fabrication tolerances. The 10 µm grid is a proposed geometry. [Ronchi et al.](https://doi.org/10.3389/fnins.2019.00208) used 5 × 9 µm electrodes at 17.5 µm pitch.

## Biology and field

- The [Goethals and Brette](https://doi.org/10.7554/eLife.53432) channel model is reduced and adapted to synthetic geometry. The original 87-compartment cell has a vertical 1,000 × 6 µm dendritic load, a spherical soma and an unmyelinated 500 × 1 µm axon. The original sheet permits overlap of equivalent 30 µm soma projections. The alternative uses nonoverlapping 16 µm soma disks. It also changes load and position, so it cannot isolate an effect of spacing alone.
- Two active side branches leave the shaft at 136.25 and 293.75 µm from the axon origin. The first is 120 × 0.65 µm and the second 150 × 0.55 µm. They turn to opposite sides by deterministic angles between 45° and 105°. The 123 compartments share a parent-first implicit voltage solve with exponential gate relaxation. Each branch joins the parent node at its center via its own first half-cylinder. The electrodes act on every compartment of every cell. All axon branches use the parent height. The conductive half-space, FFT, interpolation and near-field correction follow the earlier steering study. There is no early exit.
- The original five AIS sodium density multipliers are 0.8 through 1.2 in steps of 0.1. The variable model applies a fixed second multiplier drawn from 0.9, 1 or 1.1 by cell ID. This represents a change since calibration. All three branched network strengths and the uncoupled AIS arm share the same assigned cells. The stress condition adds an independent second draw applied uniformly along a cell’s post-AIS shaft and branches. These distributions are assumptions.
- Each sheet uses 2,000 inhibitory sources chosen by seeded shuffle and 8,000 excitatory sources. Each soma gets 100 distinct inputs, excluding self. Choose the closest modeled tip of each source in projection, then select the 100 nearest sources. These are effective links. Mean projected gaps are 68.68 and 68.71 µm on the original and spaced sheets respectively. There is no anatomical reconstruction of boutons. Every detected release at a connected tip schedules a somatic conductance increment 0.50–0.99 ms later. A tip can release again after 2 ms if it returns below −40 mV. Minimum delay permits causal integration in 0.5 ms blocks. Events are delivered on 0.01 ms steps.
- Peak excitatory conductance is scaled so 15 simultaneous mean inputs reach 0 mV at the soma of the resting reference template. Bisection on the combined peak gives per-link values of approximately 1.253 nS on the original and 1.131 nS on the spaced sheet. Inhibitory links have twice the nominal peak. Each link has a fixed 0.5–1.5 multiplier. Reversals are 0 and −80 mV. Exponential decay times are 3.7 and 8.6 ms. The strength sensitivity test scales both types by 0.5 or 2 relative to the reference.
- [Soriano et al.](https://doi.org/10.1073/pnas.0707492105) reported about 20% inhibitory cells in cortical cultures and inferred connectivity conditional on an assumed number of active inputs needed to fire a neuron. [Lüthi et al.](https://doi.org/10.1523/JNEUROSCI.21-23-09101.2001) reported the decay times in cultured cortical cell pairs. These papers motivate the scenarios. The particular graphs, delays, gains and synchronous threshold are unmeasured. There are no spontaneous spikes, channel noise, release failures, short-term plasticity or accumulated activity between groups.

## Scoring

The simulated pulse begins at t = 0 and ends at 0.50 ms. The first eligible sample is 0.51 ms. Time is measured from pulse onset. Observations through a time cutoff use the first qualifying sample at each probe. Repeated spikes count once for the response score.

| Rule | Required for a hit | Off-cue veto |
| --- | --- | --- |
| Soma and main axon | Soma ≥0 mV plus shaft ≥−20 mV near 180 µm followed by a main tip ≥0 mV | Same rule |
| Soma | Soma ≥0 mV | Same rule |
| Strict | Main rule and both collateral tips ≥0 mV | Soma or any tip ≥0 mV |

For coverage, require a hit in the assigned group **and** no veto in the other nine. A hit and an off-cue event can occur in the same cell on different trials. Subtract only the intersection of those two sets from hits. Cells that miss their own group and also respond elsewhere are counted as failures once. For single patterns, the map compares target and unrequested cells. Purple means an unintended event in the enabled condition with none in the disabled condition under the selected rule and cutoff. Gain and loss counts compare IDs at a common cutoff. Time alone cannot ascribe a spike to a synapse. A quiet detector cannot exclude other membrane activity. The strict veto omits a shaft signal in isolation. The thresholds do not establish that all probes belong to the same propagating spike.

## Model and numerical checks

- The nominal axial density was retained **after** a pilot exposed propagation sensitivity. No-drive controls were quiet in all 50 templates on each sheet. A separate transient 0.1 µS excitatory input to the soma in zero field reached the soma and all three tips at baseline and 1.1× shaft density in all 15 combinations per sheet per level. At 0.9× each combination reached the soma and first collateral but missed the main tip and the second collateral. These are parameter combinations, some with equal effective AIS density. They are not independent observations. [Radivojevic et al.](https://doi.org/10.7554/eLife.30198) observed no conduction or branch-point failures in over eight million recorded action potentials in their cortical culture study. The stress result exposes a limitation of the reduced model. Passing the isolated control cannot guarantee propagation during network activity.
- Each straight-axon replay reproduces the stored full-response labels of its prior steering run. Two pilot runs of mask 8131 with both AIS and shaft variation gave byte-identical per-cell outputs for scalar and AVX-512 calculations with links off and on. The event solver also checks for invalid voltages. Input current balance and each tree's summed field source are checked before replay.
- For 125 selected cell–pattern observations in the uncoupled variable-AIS arm, the scalar solve reproduced every stored response code. Direct summation over analytic rectangles converted one of 16 misses to a hit (8131, cell 6,362). Halving the time step from 0.01 to 0.005 ms with those fields converted three more (8131, cells 6,681 and 6,725, and 9131, cell 2,591). These changes are reported separately. The audit intentionally oversamples errors and gives no population error rate. The audit covers all errors and partial responses plus the first 20 ordinary hits and the first 20 quiet unrequested cells by ID for each of 8131 and 9131. It compares five binary flags through 5 ms, namely full, soma, main tip and the two side tips. It holds the spatial mesh fixed and does not test numerical convergence of recurrent activity.

## Statistical scope and follow-up

A passing cell could always fire with another member of its own group. The ten groups assign identical commands to 4,995,000 unordered pairs. Including all three additional spaced-sheet patterns still leaves 2,744,455 indistinguishable pairs. Only four cells have a unique assignment history across these 13 commands. This is a property of the commands, independent of the response model.

Use **Export all four rounds** to retrieve the balanced follow-up design. Preserve group 1–10 as the first digit of a four-digit assignment using zero-based digits internally. Shuffle 000–999 separately within each group. Regroup cells by each new digit to make three more rounds of ten groups. This gives all 10,000 cells unique histories, and every pair receives opposite commands in both directions. The [connected steering comparison](PALACE_CONNECTED_STEERING.md) includes all 30 additional patterns. Distinct commands do not guarantee distinct responses. To assess conditional statistical independence, use repeated randomized commands across independent network states, include sham and isolated-cell trials, measure spontaneous and joint spike probabilities, and test for dependence of residuals after conditioning on the command and state. Pairwise tests alone cannot prove joint independence.

## Reproduce

Run on Linux from the repository root. See [steering prerequisites](PALACE_STEERING.md#reproduce). The accelerated path uses AVX-512 when compiled for a supporting CPU. The scalar path is available everywhere and can be forced with `-DNET_SCALAR`. Different CPU and compiler math may change borderline events. Use a new work directory to avoid mismatching artifacts.

```sh
work=$(mktemp -d)
bash scripts/active-culture/steering-study.sh "$work"
bash scripts/active-culture/network/run.sh "$work"
bash scripts/active-culture/network/partition.sh "$work"
bash scripts/active-culture/network/audit.sh "$work"
node --test tests/palace-*culture.mjs
```

The two JSON files encode only requested cells and cells with a recorded soma or terminal event in the paired condition, using 24 symbols per record. Absent events use step zero. Browser downloads use cell IDs beginning at 1, times in ms and a blank time for absent events. The working directory contains the following outputs.

- `Network-Trials.csv` has one row per pattern, model and cutoff. Flags distinguish the two studies. Empty comparisons were not tested. The column `repeat_somas` counts cells with multiple soma events through the end of each replay. The `all` criterion includes the soma, ordered main axon and both collateral tips. The `any` criterion counts any soma or tip event.
- `Network-Coverage.csv` gives the assigned group, hit flag, number of off-cue groups and combined pass flag by cell. The `prior` columns refer to the original optimized straight model. The `off` and `on` columns use branched cells with variable AIS and disabled or reference synapses.
- The raw `net-<pattern>-<model>.csv` tables use 0.01 ms steps with −1 for absent events. The controls and `net-audit.csv` provide the numerical checks. Audit bit weights for full, soma, main tip, first collateral and second collateral are 1, 2, 4, 8 and 16.
