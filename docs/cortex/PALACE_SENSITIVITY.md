# How much of the fifth-group failure depends on the synapse model?

**Simulation Laboratory · Study 06 Q · 14 December 2026**

In Connected network, choose **Test synaptic assumptions**. The replay has two linked scales. The first follows one cell and the 1,000 neurons waiting for the final pulse in culture A. The second compares the same commands across three synthetic 3D cultures.

## Interpretation

**The severe fifth-position loss depends strongly on the assumed effective synaptic drive.** At the original weights, near-simultaneous excitation produces early events and inhibition can leave shaft and tip responses without a qualifying soma voltage. A smaller effective input restores many hits. A more permissive response definition also raises the score without changing a single voltage. Those effects overlap.

There is no empirical reference here for the true synaptic strengths, placement, release statistics or spike readout. These experiments cannot assign a fraction of biological failures to model error, identify the best physiological setting or determine a physical limit on independent control. The electrodes in this comparison are hypothetical sources next to individual axon initial segments. No ribbon, shank or implantation injury is present.

## Two paired denominators

Each 500 µm cube contains 10,000 synthetic active cells with 123 compartments. Five groups of 1,000 are requested at 0, 1, 2, 3 and 4 ms. Another 5,000 cells per culture should stay quiet. The readout runs to 22 ms with a 0.01 ms step. We reused the [timing study](PALACE_TIMING.md) command and all its corrected amplitudes, including three zero-current fits across 15,000 total requests. Groups share membrane and network history. Every condition starts from rest except the explicitly labeled preparation tests.

**Original order.** One group goes last per culture, giving 3,000 final targets and 15,000 unrequested cells across three cultures. Most comparisons use this order.

**Five rotations.** Each cell in the requested half goes last once. A rotation changes the preceding groups and the position of the same targets. This gives 15,000 distinct last-position targets. The three underlying geometries remain the biological-scale units of comparison. No cell-level binomial precision or claim of generalization to new cultures is implied.

### Repeated across all five rotations

| Transmission or placement | Hits / 15,000 | Hit rate | Early | Other misses | Regained | Lost |
|---|---:|---:|---:|---:|---:|---:|
| Reference | 5,144 | 34.29% | 4,380 | 5,476 | 0 | 0 |
| Transmission off | 14,247 | 94.98% | 619 | 134 | 9,159 | 56 |
| Excitation only | 7,525 | 50.17% | 6,746 | 729 | 3,119 | 738 |
| Inhibition only | 9,934 | 66.23% | 606 | 4,460 | 5,580 | 790 |
| Both at half strength | 13,902 | 92.68% | 826 | 272 | 8,763 | 5 |
| Excitation dendritic, inhibition somatic | 14,162 | 94.41% | 688 | 150 | 9,035 | 17 |

Regained means a miss at reference became a hit for that same cell and order. Lost is the reverse. Each cell can only be counted once within one row. Setting-specific gains cannot be added across rows. Silencing transmission preserves the imposed currents, active membrane equations, reset state and eligibility test. It removes the deliveries of both excitatory and inhibitory conductances.

**Of the 9,856 reference misses, 8,704 qualified under both alternative models when tested separately.** Another 59 qualified only at half strength, 331 only under mixed placement, and 762 under neither. The two changes were tested separately on the same cells. The overlap is 88.31% of the original misses. The similar scores are consistent with a common sensitivity to effective drive, but cannot establish a shared mechanism.

| Culture | Reference hits / 5,000 | Half strength | Mixed placement | Transmission off |
|---|---:|---:|---:|---:|
| A | 1,751 | 4,662 | 4,739 | 4,770 |
| B | 1,729 | 4,644 | 4,734 | 4,749 |
| C | 1,664 | 4,596 | 4,689 | 4,728 |

Improved coverage still leaves a substantial specificity problem. Across all 15 rotation runs, there were 75,000 unrequested cell-by-command observations, revisiting the same 15,000 unrequested cells five times. Reference, half strength and mixed placement had 69,991, 19,045 and 15,443 unintended events respectively. The stricter full-response counts were 22,155, 8,176 and 7,746. No dense command achieved exact control in these conditions.

## Does the readout itself explain some misses?

The reference rule checks for any compartment at 0 mV or higher before or at the scheduled onset. Such an event is early and disqualifies the response. Otherwise the target must reach 0 mV at the soma, −20 mV at the shaft and 0 mV at the main tip after the shaft. A qualifying response does not prove that the intended source caused it. A nontarget with any compartment at 0 mV counts once as an extra. A full extra also meets the soma, shaft and tip rules.

In the original order 1,021 of 3,000 final targets qualified. Of 1,979 misses, 864 were early and 1,115 were other misses. In 1,036 of those other misses the shaft and subsequent tip crossed their thresholds without a soma crossing. We checked the actual peak after the fifth onset, varying only the soma rule. The early, shaft and tip rules stayed fixed. This was an exploratory check prompted by the single-cell traces.

| Soma cutoff | Reference hits | Transmission off | Reference with peak measured after 4.5 ms |
|---:|---:|---:|---:|
| −20 mV | 2,057 | 2,860 | 2,057 |
| −10 mV | 2,056 | 2,860 | 2,056 |
| −5 mV | 1,948 | 2,858 | 1,926 |
| 0 mV | 1,021 | 2,847 | 843 |
| +5 mV | 67 | 2,583 | 13 |

Changing the cutoff to −5 mV reclassified **927 of 1,979 misses (46.84%)** on identical trajectories. In culture A, neuron 2 reached −4.81 mV at the soma and crossed the shaft and tip thresholds at 4.71 and 5.88 ms. Its equal-drive, transmission-off soma peak was +5.92 mV. We chose this illustration after seeing its event record. The animation uses recorded voltages through 8 ms. The population cutoff comparison uses data through 22 ms.

### Observation and release timing

The original detector excludes the first 0.50 ms of the whole train. The all-pulse mask extends that exclusion to the first 0.50 ms of every pulse. The score-only tests rescore the same trajectory. A separate network replay applies the mask to both detection and the release gate.

| Intervals excluded | Reference hits / 3,000 | Transmission off / 3,000 |
|---|---:|---:|
| First onset only, original | 1,021 | 2,847 |
| All five onsets, score only | 843 | 2,847 |
| All five onsets, score and release | 862 | 2,847 |
| None, score only | 1,021 | 2,847 |
| None, score and release | 1,021 | 2,847 |

The original asymmetry does not explain away the loss in this comparison. Symmetric masking reduced the number of accepted responses. Including later pulse intervals can admit transients. Excluding them can hide actual events.

## Which assumptions matter?

The reference selects the nearest terminal of each other cell, then the closest 100 distinct sources per soma. The seeded population has 20% inhibitory sources. The terminal voltage must reach 0 mV for release, with at least 2 ms and a return below −40 mV before rearming. A fixed per-edge delay of 0.50–0.99 ms precedes a conductance increment. Nominal excitatory and inhibitory weights are 1.13118 and 2.26236 nS, each multiplied by an edge-specific factor from 0.5 to below 1.5. The reversal potentials are 0 and −80 mV, with 3.7 and 8.6 ms decay. Reference release is deterministic. Connectivity is a geometric proxy. These graph and conductance parameters remain unvalidated in living cultures.

### Synaptic strength

Weights for both signs change together. The 75%, 90%, 110% and 125% levels were added after inspecting the first culture. All columns are counts over the original order. There are 3,000 fifth targets and 15,000 unrequested cells.

| Weight | Fifth hits | Early | Other misses | Extras | Full extras |
|---:|---:|---:|---:|---:|---:|
| 25% | 2,847 | 136 | 17 | 965 | 962 |
| 50% | 2,792 | 156 | 52 | 3,814 | 1,659 |
| 75% | 2,102 | 290 | 608 | 10,789 | 2,932 |
| 90% | 1,421 | 574 | 1,005 | 13,134 | 3,803 |
| 100% | 1,021 | 864 | 1,115 | 13,989 | 4,358 |
| 110% | 742 | 1,117 | 1,141 | 14,413 | 4,971 |
| 125% | 398 | 1,574 | 1,028 | 14,725 | 5,655 |
| 200% | 15 | 2,692 | 293 | 14,992 | 7,565 |

Even a 10% change in either direction moved coverage from 34.03% to 47.37% or 24.73%. Halving the weights recovered 1,774 prior misses while losing three prior hits. At half strength 3,814 unintended cells still had events.

### Connection count versus total available weight

Each row retains the nearest K sources. In the scaled arm each individual weight is multiplied by 100/K. This keeps the nominal sum of incoming weights constant in expectation. Distances, actual source mix, variance and timing still change.

| Inputs per cell | Fixed weights, hits | Scaled weights, hits | Fixed weights, extras | Scaled weights, extras |
|---:|---:|---:|---:|---:|
| 10 | 2,847 | 1,048 | 825 | 14,259 |
| 25 | 2,837 | 1,030 | 1,095 | 14,251 |
| 50 | 2,685 | 1,072 | 5,099 | 14,128 |
| 100 | 1,021 | 1,021 | 13,989 | 13,989 |
| 250 | 0 | 1,023 | 14,999 | 13,778 |
| 500 | 0 | 996 | 15,000 | 13,832 |

At 500 inputs with fixed weights all 3,000 final targets were early. The apparent count dependence mostly disappears under scaling. At fixed nominal total the final hit rates span 33.20–35.73%, even as the type of miss changes.

### Inhibition, placement and terminal contributions

We retained the original seeded ranking of source identities and varied the fraction designated inhibitory. To test placement, the receiving site was moved to one compartment of a simplified dendrite, 450 µm along the cable. Mixed placement routes excitation there and leaves inhibition at the soma. This is a deliberately large change in effective drive. It represents neither a reconstructed distribution of synapses nor a validated correction. Terminal restrictions remove connections that would have transmitted through the muted terminals. They do not preserve the total input.

| Original-order condition | Fifth hits | Early | Other misses | Extras | Full extras |
|---|---:|---:|---:|---:|---:|
| 10% inhibitory | 968 | 1,504 | 528 | 14,939 | 8,504 |
| 20% inhibitory, reference | 1,021 | 864 | 1,115 | 13,989 | 4,358 |
| 30% inhibitory | 835 | 406 | 1,759 | 9,905 | 1,895 |
| Both at dendrite | 2,862 | 138 | 0 | 6,897 | 2,937 |
| Mixed placement | 2,838 | 136 | 26 | 3,096 | 1,550 |
| Main terminal transmits alone | 2,840 | 132 | 28 | 1,744 | 1,097 |
| Two collaterals transmit alone | 1,933 | 343 | 724 | 10,028 | 2,782 |

The change in classification between 10% and 30% inhibitory is consequential. Increasing the inhibitory fraction reduced the number of early targets by 1,098 but increased the number of other misses by 1,231. A single success metric conceals that shift.

### Stochastic release

For each eligible terminal event we made an independent draw for each outgoing connection. Each probability below 100% has three streams per culture. Matching source, recipient and release ordinal uses paired uniform draws across probabilities. The same cells are reused. Changing release probability also changes average drive.

| Release probability | Fifth hits / target observations | Unintended events / bystander observations |
|---:|---:|---:|
| 10% | 8,544 / 9,000 | 2,485 / 45,000 |
| 30% | 8,480 / 9,000 | 4,379 / 45,000 |
| 50% | 8,025 / 9,000 | 15,397 / 45,000 |
| 100% | 1,021 / 3,000 | 13,989 / 15,000 |

### Starting state

In a 10 ms lead-in the same 500 cells per culture received a single 30 nS excitatory conductance increment. We spread inputs across the first 8 ms or synchronized them 6 ms before the train. Both conditions retained the resulting voltage, conductances, delayed releases and refractory history. Only observation counters were restarted. This artificial perturbation probes recent activity. It is not a model of sustained spontaneous firing.

| History | Fifth hits | Early | Other misses | Unintended cells |
|---|---:|---:|---:|---:|
| Rest | 1,021 | 864 | 1,115 | 13,989 |
| Staggered | 157 | 1,179 | 1,664 | 11,834 |
| Synchronous | 165 | 1,124 | 1,711 | 11,472 |
| Staggered, no electrode pulses | 0 | 0 | 3,000 | 2 |
| Synchronous, no electrode pulses | 0 | 0 | 3,000 | 1 |

The effect of either lead-in was larger than the difference between the two tested timings. Their impact does not establish how an ongoing active preparation would behave.

## Next decision

Prioritize calibration over further optimization of this particular reference network. Measure the distribution of postsynaptic responses and their variation with pre-stimulus state in independently recorded cultures. Benchmark the soma criterion against waveforms and independently observed propagation. Compare plausible model families on held-out placements and commands. For a proposed controller, demand improvement across the calibrated family and keep the number of unintended cells alongside target coverage. None of these tests establishes statistical independence or a biological maximum.

## Reproducibility

There are 60 protocols per geometry. The 180 scheduled 22 ms runs comprise 168 initial and 12 finer gain comparisons, including six exact reproductions of the earlier connected and disconnected controls. Twenty-four earlier rotated baseline and disconnected records were reused. Sixteen additional passive audit replays (10 for traces and alternative clocks, 6 for peak thresholds) were verified against the corresponding event files and do not increase replication. All simulations use fixed seeds. The three geometries share intrinsic cell variants and the original rank order of inhibitory assignments.

Run from the repository root with Python, NumPy and a C++17 compiler with OpenMP. The archive includes the corrected commands, geometry and reference event inputs. Use a fresh output folder because existing event paths are resumed by name. The scalar and vectorized backends can round differently. The saved data were checked using the vectorized solver on this host.

```bash
J=scripts/active-culture/sensitivity
unzip -q Sensitivity-Data.zip -d /tmp/sensitivity-input
P=/tmp/sensitivity-input
W=/tmp/sensitivity-new
bash "$J/run.sh" "$P/access" "$P/timing" "$W"
bash "$J/observe.sh" "$P/access" "$W"
bash "$J/extend.sh" "$P/access" "$W"
python "$J/analysis.py" "$W" "$P/access" "$P/timing" "$P/rotation"
python "$J/offline.py" Synaptic-Lab.html
node "$J/movie.cjs" . Fifth-Group
node "$J/movie.cjs" . Synaptic-Sensitivity
node --test tests/palace-*culture.mjs
```

Movie export uses Node, @napi-rs/canvas, fontTools and FFmpeg. The offline builder optionally embeds Order-Lab.html as its second argument. The analysis script accepts an optional fifth output path for the data archive.

- paired-targets.csv holds the matched last-position status for all 15,000 cells. conditions.csv describes the 60 settings. outcomes.csv contains one row per culture and comparison, including reused rotations and score-only counterfactuals. The hit, early, other and axon columns refer to the final group. Axon is a subset of other. Extra counts cells outside the full five-group request. Blank input metrics mean they were unavailable for a reused record or were unchanged by rescoring.
- base1 through base4 and off1 through off4 are the reused controls. half1 through half4 correspond to g50 in the original order. MaskScore and OpenScore use unchanged trajectories. The mask and open simulations modify the release gate as well. Site codes 0, 1 and 2 mean soma, dendrite and mixed. Branch codes 0, 1 and 2 mean all terminals, main only and collaterals only.
- Runs are grouped by seed. The event CSV records one-based IDs and zero-based slots. Event times are in 0.01 ms ticks. Missing first or compartment-group events use zero. Body, shaft and tip use −1 for absent observations. Silent unrequested cells have no event row.
- The arrivals files contain counts of excitatory and inhibitory deliveries to group five per step, starting at step zero. The trace files sample every 0.5 ms, with mean synaptic conductances in nS. The occupied columns count distinct target-by-time bins containing input before the fifth onset. Multiple deliveries can occupy the same bin.
- In audit, each voltage file has one tick column and 123 voltage columns in mV for culture-local neuron 2. The film uses culture A. The soma is node 10, the shaft probe 44 and the three terminals 86, 102 and 122. The alternative clock files use code 0 for symmetric masking and 1 for no masking. The peaks files record maxima after 4 and 4.5 ms. The cell drawing uses actual compartment centers with exaggerated diameters. Cube positions are simulated soma locations. Animation play speed is adjusted for readability.
