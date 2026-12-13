# Can 10,000 connected model neurons follow 40 different commands?

Open the [ten-pattern study](PALACE_NETWORK.md), then choose **Compare all 40 fitted patterns**. The new viewer lives at `/simulations/crystal-palace/validation/culture/active/steering/network/optimization/`. It includes a one-minute animation, a paired replay of any command, an individual-cell inspector and a CSV export for each scoring rule.

**9,167 of 10,000 neurons (91.67%) followed all 40 instructions.** The same test with the original currents passed 7,328 neurons. The gain was 18.39 percentage points. The stricter test passed 8,163 after fitting. The optimized network produced 0 error-free patterns out of 40. These counts describe fitted performance on one synthetic network. They do not estimate a physical upper limit or establish statistical independence.

The [3D implant study](PALACE_VOLUME.md) adds insulating shanks, encapsulation, soma overlap counts and 3D connections. The fitted 40-pattern scores below apply only to the original monolayer.

## Matched results

The target response rate was 98.88%. That fraction counts only instructions to respond. The primary question is harder. A given cell must respond to every one of its four requests and avoid a full response on all 36 other commands. The first table counts each neuron once in the last column. A cell with both kinds of error is excluded only once.

### All 40 commands

There were 40,000 requests and 360,000 instructions to stay quiet.

| Currents | Rule | On cue | Off cue | Cells with misses | Cells firing off cue | Both | Perfect cells |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | Full | 39,559 (98.90%) | 4,415 | 333 | 2,362 | 23 | 7,328 (73.28%) |
| Original | Strict | 39,559 (98.90%) | 7,137 | 333 | 3,574 | 39 | 6,132 (61.32%) |
| Optimized | Full | 39,551 (98.88%) | 686 | 335 | 508 | 10 | 9,167 (91.67%) |
| Optimized | Strict | 39,551 (98.88%) | 1,971 | 335 | 1,522 | 20 | 8,163 (81.63%) |

The number of unintended full responses fell by 84.5%. The off-cue fraction changed from 1.226% to 0.191%. Across cells, 7,175 passed both full tests, 1,992 newly passed, 153 lost their pass and 680 failed under both strategies. There were 325 cells with misses alone, 498 with off-cue responses alone and 10 with both types of error after fitting.

The stricter detector flagged 1,971 off-cue events after fitting. Of these, 686 were full responses and 1,283 involved one or more tips without a soma crossing. Two others met the strict veto without qualifying as full responses. This accounts for much of the gap between the two scores. A targeted next test would focus on axonal signals that the soma detector misses.

### Only the 30 additional commands

These commands provide 30,000 requests and 270,000 quiet instructions. The last column requires all three requests and all 27 quiet instructions in this subset.

| Currents | Rule | On cue | Off cue | Cells with misses | Cells firing off cue | Both | Perfect cells |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | Full | 29,673 (98.91%) | 3,227 | 267 | 1,962 | 11 | 7,782 (77.82%) |
| Original | Strict | 29,673 (98.91%) | 5,240 | 267 | 3,050 | 21 | 6,704 (67.04%) |
| Optimized | Full | 29,667 (98.89%) | 476 | 274 | 378 | 7 | 9,355 (93.55%) |
| Optimized | Strict | 29,667 (98.89%) | 1,414 | 274 | 1,166 | 12 | 8,572 (85.72%) |

### Cumulative passes out of 10,000

| Patterns | Requests per cell | Quiet instructions per cell | Original full | Fitted full | Original strict | Fitted strict |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 1 | 9 | 8,843 | 9,678 | 8,244 | 9,346 |
| 20 | 2 | 18 | 8,163 | 9,475 | 7,276 | 8,878 |
| 30 | 3 | 27 | 7,687 | 9,303 | 6,614 | 8,479 |
| 40 | 4 | 36 | 7,328 | 9,167 | 6,132 | 8,163 |

Within each row, both strategies receive identical commands. Across rows, later tests require success on a longer list. The falling cumulative count is a property of that rule. Each simulation starts from rest.

### Variation among individual commands

| Arm | Hits, min / median / max | Extras, min / median / max | Latest first full response | Repeated soma cases |
| --- | ---: | ---: | ---: | ---: |
| before | 983 / 989 / 993 | 58 / 109.5 / 148 | 6.21 ms | 0 |
| fit | 983 / 989 / 994 | 7 / 16.5 / 27 | 6.32 ms | 0 |

All 40 matched commands produced fewer off-cue full responses. In 24, the fitted currents reduced extras and maintained or increased target hits. The group result alone cannot identify whether any particular error was fixed or exchanged for another.

## What changed in the simulator

- **Assignments.** We ran the exact previously proposed schedule. Original pattern 9131 becomes command 1, and 9202–9210 become commands 2–10. The remaining three digits of the shuffled assignment give commands 11–40. Each round partitions all 10,000 cells into ten disjoint sets of 1,000 targets. Every pair of cells has a different four-digit assignment, so all 49,995,000 unordered pairs get different instructions in both directions at least once.
- **Shared model.** Both conditions use the [spaced, branched, variable-AIS network](PALACE_NETWORK.md) with one million effective connections, the same transmission delays and the same reference synaptic strengths. Each of 10,000 model cells has 123 active and passive compartments in total, including a soma, an axon initial segment, a main axon and two side branches. A step takes 0.01 ms. The 385 × 210 grid has 5 × 9 µm openings and 10 µm pitch. The solver uses a uniform half-space approximation.
- **Original arm.** The [calibration and steering model](PALACE_STEERING.md) supplies a separate joint spatial pattern for each command. We retained its nominal 40 µm local returns and 6% margin search. For patterns 1–10 we reused the actual connected replay files. All 30 new patterns received a fresh current search and a full connected replay.
- **Early corrections.** For a target without a complete response including both side tips by 2.20 ms, or an off-cue soma or tip event by then, the optimizer tests a local change to the initial drive. It uses the original combined field and a single active branched model of that cell, looking for the first successful signed change among 0.035, 0.07, 0.12, 0.20 and 0.30 model µA. The accepted change receives a 5% margin. The search uses the calibrated site or a nearby available alternative and compensating returns. It does not search all possible spatial combinations.
- **Delayed correction.** For an unrequested cell whose first soma or tip event occurs after 2.20 ms in the original run, the correction uses its calibrated contact and local returns. The signed coefficient is 0.18 model µA times a timing factor. The factor is 0.5 if only tips respond. Otherwise it is 1.1 − 0.005 × (soma step − 350), clipped to 0.5–1.5. The second field ramps from zero at 2.20 ms to its positive peak at 2.95 ms, remains at peak through 3.15 ms, and tapers to zero at 7.40 ms. The opposite phase ramps and balances the integral by 14.50 ms. The code in `optimize.cpp` defines the exact discrete shape.
- **Recalculation.** The optimizer merges currents and projects them back within the per-site and per-polarity instantaneous limits, preserving a zero signed sum. The opening and later waveforms do not overlap. Both have zero signed integral per site within numerical precision. The final network replay restarts at equilibrium and recalculates every voltage, release and synaptic input. It uses no frozen release train. This is a model-based, one-pass, pattern-specific adjustment. Each command informs its own correction. There is no held-out set and no claim of a global optimum.
- **Playback.** The browser pairs each command with its original drive condition, shows cumulative detector crossings at the modeled soma locations and permits replay with the stricter rule. The second chapter uses time-resolved voltages from the 30 ms audit, with the time axis compressed after 7 ms. Cell 6,380 was selected as an illustrative delayed response from the earlier study.

## Electrical cost

| Arm | Sites used per command | Peak site µA | Peak one-polarity µA | Mean absolute nC per command | Largest site phase nC |
| --- | ---: | ---: | ---: | ---: | ---: |
| before | 5,658–6,091 | 1.200 | 783.41 | 618.04 | 0.2400 |
| fit | 6,143–7,051 | 1.200 | 785.68 | 845.01 | 0.7533 |

Mean absolute charge increased by 36.7%. We summed the time integral of the absolute current over every contact including returns and both polarities. The number of sites counts the union used at any time and ignores numerical roundoff below 1e−10 nC. A zero net integral does not remove the phase charge burden. The comparison allows extra time and charge. It cannot separate the contribution of the later waveform from the benefit of the spatial update. No measured electrode impedance, polarization, charge-injection performance, routing limits or compliance data were available. The parameters are numerical inputs only.

## Detection and the extended check

After the opening pulse, the first eligible sample is 0.51 ms. Monitoring continues during both phases of the correction and ends at 15 ms. A full response requires the soma at or above 0 mV and a main tip at or above 0 mV after a shaft reading at or above −20 mV. The soma need not precede the shaft. A strict hit adds both side tips. A strict off-cue event needs any soma or tip crossing. A shaft signal alone is allowed. Repeated crossings count once per cell–command pair. A threshold crossing during an applied field can reflect polarization, so this is an operational detector.

Both versions of command 1 were rerun to 30 ms from the stored current weights. All five first detector times for all 10,000 cells matched the 15 ms records through their common interval. From 15 to 30 ms, the fitted run added 0 full responses, 0 soma crossings and 0 first soma or terminal crossings. This check covers one command. It cannot rule out delayed activity in the other 39.

## What remains unknown

The culture is deterministic, begins at rest and uses fixed topology, synaptic efficacy, cell positions and excitability. It lacks spontaneous activity, plasticity, trial-to-trial noise and a measured electrode interface. The earlier [numerical sensitivity checks](PALACE_NETWORK.md) show that near-threshold classifications can shift with resolution. The counts here are exact for these solver outputs. Treating 400,000 linked cell–pattern observations as independent Bernoulli trials would give misleading uncertainty estimates.

The 10,000 distinct command histories produced 9,982 distinct full-response histories under the original strategy and 9,976 under the optimized one. The count of distinct responses alone can reward erroneous extra spikes. Unique target histories address command coverage. Statistical independence would require repeated trials in different network states and an analysis of joint errors conditional on the requested activity. A stronger test of calibration would freeze the currents before evaluating independent network perturbations and compare strategies under an equal charge budget.

## Reproduction

From the repository root on Linux, use a C++17 compiler, FFTW3, OpenMP, Node.js and Python 3 with NumPy. Use a fresh work directory. The first three steps generate the prior inputs.

```sh
work=$(mktemp -d)
bash scripts/active-culture/steering-study.sh "$work"
bash scripts/active-culture/network/run.sh "$work"
bash scripts/active-culture/network/partition.sh "$work"
bash scripts/active-culture/commands/run.sh "$work"
node --test tests/palace-*culture.mjs
```

The run script builds the current search, connected baseline, optimization and extended verification. For the recorded study, independent commands were pipelined to overlap computation. The reproducibility script executes them sequentially. The event tables use one-based cell IDs, step numbers from pulse onset and −1 for absence. The browser files under `public/models/cortex/validation/culture/optimization/` use base64 little-endian unsigned 16-bit records with 11 entries. The first entry holds a zero-based cell index with the requested flag in bit 15. The remaining entries hold soma, full, main tip, first side tip and second side tip times for the two conditions, using zero for absence. The voltage traces use signed hundredths of a millivolt. The later current at the selected contact is in signed 1e−5 model µA. Browser tests verify exact assignments, both scores, the original ten replays and the demonstration trace.
