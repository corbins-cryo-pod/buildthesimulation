# What if every neuron had an electrode?

**Simulation Laboratory · 06 N · 14 December 2026**

Open Connected network → Give each neuron a source. The viewer replays modeled events in three 10,000-neuron cultures. Select a culture, group size and placement. At 1,000 targets compare the two distances with and without synapses. The accompanying film follows culture A.

## Engineering decision

Proximity was useful for individual and sparse commands. It did not solve dense pattern control. Moving the central source from 5 to 3.5 µm from one axon initial segment sample raised the exact individual count from 73 to 86 of 96. At 1,000 targets per culture, the closer configuration reached 95.8% of targets and also produced 1,047 unintended responding cells across three trials. At 5,000 targets it produced events in 99.08% of the other cells.

**I would use the half-on command as a failure test and the 1,000-target command as the next optimization benchmark.** Driving all cells together offers no opportunity to test unintended activation. For the next comparison keep the same targets, optimize currents jointly, and test whether splitting the group into time windows reduces unintended activity after accounting for latency, ongoing activity and refractoriness. Time-separated control answers a different question from simultaneous control.

This study isolates some electrical and network constraints in a deliberately unrealistic access scenario. It provides no physical maximum, experimental validation, estimate of statistical independence or device operating limits.

## Simultaneous commands

These are pooled counts from one command per size in each of three cultures. The 3.5 µm comparison was expanded after reviewing culture A. Some requests lack a fitted source. They remain in the denominator. The solver counts a target responding to other sources or through synapses if it satisfies the full response criteria.

| Asked per culture | Placement | Full targets / requested | Extra cells / unrequested | Extras with no soma event |
|---:|---|---:|---:|---:|
| 10 | 5 µm | 30 / 30 | 4 / 29,970 | 0 |
| 10 | 3.5 µm | 30 / 30 | 2 / 29,970 | 0 |
| 100 | 5 µm | 299 / 300 | 89 / 29,700 | 4 |
| 100 | 3.5 µm | 300 / 300 | 38 / 29,700 | 0 |
| 1,000 | 5 µm | 2,567 / 3,000 | 1,754 / 27,000 | 398 |
| 1,000 | 5 µm rotated | 2,586 / 3,000 | 1,455 / 27,000 | 312 |
| 1,000 | 3.5 µm | 2,874 / 3,000 | 1,047 / 27,000 | 269 |
| 5,000 | 5 µm | 12,106 / 15,000 | 14,846 / 15,000 | 5,994 |
| 5,000 | 3.5 µm | 13,222 / 15,000 | 14,862 / 15,000 | 6,298 |
| 9,000 | 5 µm | 20,709 / 27,000 | 3,000 / 3,000 | 1,306 |
| 10,000 | 5 µm | 22,987 / 30,000 | — | — |
| 10,000 | 3.5 µm | 23,622 / 30,000 | — | — |

At the closer spacing the three 1,000-target trials had 954, 955 and 965 full hits, alongside 273, 349 and 425 extras. The full target criterion is stricter than the extra-cell criterion. Of the 1,047 extras, 778 themselves met the full propagation test. The other 269 had distal axon events without detected soma activation. At 5,000 targets, 8,564 of the 14,862 extras met the full test. Thus even a stricter definition of an unintended response leaves a substantial problem.

Every cell showed at least one compartment event under the 10,000-target command in both layouts. At 3.5 µm only 78.74% met the full test. Incomplete events and full propagation must be reported separately.

## Matched synapse controls

We disconnected all synapses and replayed the identical applied fields from rest. The comparison measures the net effect of the model’s recurrent network. A difference of counts cannot identify the cause of an individual event.

| Targets per culture | Placement | Full with synapses | Full without | Extras with synapses | Extras without |
|---:|---|---:|---:|---:|---:|
| 100 | 5 µm | 299 | 299 | 89 | 89 |
| 1,000 | 5 µm | 2,567 | 2,560 | 1,754 | 834 |
| 1,000 | 3.5 µm | 2,874 | 2,873 | 1,047 | 343 |
| 5,000 | 5 µm | 12,106 | 9,772 | 14,846 | 2,646 |
| 5,000 | 3.5 µm | 13,222 | 11,702 | 14,862 | 1,107 |
| 10,000 | 5 µm | 22,987 | 20,295 | — | — |

The remaining extras with synapses disabled show direct electrical interference. The jump at high density is a property of this synthetic network. Its spontaneous activity, inhibition, topology and response under sustained population loading have not been validated in a living culture.

## Calibration and placement errors

A target-only search was run across all three populations. With local returns it found a setting for 29,980 of 30,000 at 5 µm and 29,997 at 3.5 µm. Local returns partly cancel the central potential. At the earlier search cap of 0.50 model µA, only 192 and 29,861 respectively had any passing level in this search. The distant-return model at 5 µm had 23,756 passing by that cap. The actual experiments below use a wider search to 0.80 model µA. The upper limit is a computational choice. It is neither a measured capability nor a safety recommendation.

We checked the same 32 prespecified cells per culture individually in the connected network. Each cell was compared against all 9,999 others. Only these 96 sampled targets received individual population-wide replays.

| Condition | Target full | Unrequested cells | Exact / 96 |
|---|---:|---:|---:|
| Distant return at 5 µm | 96 | 21 | 78 |
| Local returns at 5 µm | 96 | 27 | 73 |
| Local returns at 5 µm, rotated | 96 | 19 | 77 |
| Local returns at 5 µm, 90% of fitted current | 57 | 21 | 45 |
| Local returns at 3.5 µm | 96 | 11 | 86 |

The baseline, shifted and recalibrated trials share target IDs. Each cell has a random three-dimensional displacement direction, fixed across distances and designs. Translation moves all three sources together. It can bring a source toward the target as well as away from it. Refitting searches the same amplitude grid at the new pose. A failed fit contributes a silent failure. No contact is substituted.

| Initial offset | Translation | Exact with fixed current | Exact after refit | No refit available |
|---|---:|---:|---:|---:|
| 5 µm | 2 µm | 35 | 48 | 31 |
| 5 µm | 5 µm | 24 | 32 | 60 |
| 5 µm | 10 µm | 16 | 20 | 73 |
| 5 µm | 20 µm | 1 | 1 | 95 |
| 3.5 µm | 2 µm | 44 | 85 | 0 |
| 3.5 µm | 5 µm | 25 | 54 | 34 |

With the first eight randomly ordered targets per culture, we tested the same 30 random proper nonempty subsets using seed 753. Exact results were 16, 7 and 30 at 5 µm, totaling 53/90. At 3.5 µm they were 30, 16 and 30, totaling 76/90. The all-eight control passed in C at 5 µm, and in A and C at 3.5 µm. All empty controls passed. Shared masks and repeated cells make these paired descriptive counts. No trial-to-trial randomness was simulated.

## Why this cannot be built literally

Each model neuron receives its own mathematical source near the axon initial segment (AIS). Each local unit also has two returns. This would entail 30,000 source positions per 10,000-cell culture. They have no wires, shanks, supports or excluded volume. Currents superpose freely even if virtual contacts coincide with tissue or extend past the 500 µm cube.

We retrospectively gave each position a 3 µm solid radius. In the 5 µm arrangement, 29,928 of 30,000 units across the three cultures intersected a modeled soma or another cell’s axon. Even counting only the center source gave 28,311. At 3.5 µm the three-contact figure was 29,952. Soma radii are 8 µm. The foreign-axon check uses point-to-segment distances to every modeled axonal edge and a uniform 0.5 µm radius, conservative for the thinner collaterals. These counts exclude dendrites and the intended axon. They measure geometric conflict, with no claim about insertion damage. The generator allows intersecting cell processes, itself an important limitation.

A physically meaningful next layout should enforce separation from cellular volumes and neighboring contacts before evaluating electrical commands. The virtual placement mainly tells us how sensitive the predictions are to access. The prior [polymer study](PALACE_FABRICATION.md) had a different electrode count, anatomy around the supports, conductor, amplitude menu and target selection. Its population coverage cannot be compared directly to the 96 sampled results here.

## Simulation details

- Seeds 386721, 410317 and 527119 regenerate the intact [field study](PALACE_FIELDS.md) geometries. There are 123 compartments per cell, 15 membrane parameter variants and one million directed connections per culture. All trials start at rest with the original active cable model, simplified branches, one equivalent dendrite and deterministic delays. The earlier biological checks remain incomplete.
- Node 18 anchors the AIS. The next segment defines the tangent. The central source lies on a random perpendicular ray, with the local returns displaced ±15 µm parallel to this tangent. The rotated alternative takes the best of eight angular orientations by maximizing the smallest distance from any source center to sampled axon nodes on other cells. Scoring clearance uses no firing data. This exploratory comparison covers the first 1,000 targets.
- The medium is homogeneous, unbounded and has conductivity 1/3 S/m. A uniform spherical shell at distance r µm contributes 3000 I / (4π max(r, 3)) mV for current I in model µA. The local weights are 1, −0.5 and −0.5. A single source has its return at infinity. Fields sum analytically at compartment centers. The algorithm checks representative values against an independent scalar evaluation.
- Each target-only search runs in isolation for 3.5 ms at each of 16 amplitudes in 0.05 model µA increments. Take the first passing level and step up once if the next level also passes. The inherited biphasic forcing has 0.2 ms negative, a 0.1 ms gap and 0.2 ms positive. Full and sparse commands use frozen levels summed directly without joint optimization.
- Step size is 0.01 ms. A full response requires a post-pulse soma event at 0 mV, a shaft event at −20 mV and a later main tip event at 0 mV. Any unrequested cell at or above 0 mV anywhere from 0.51 through 15 ms is extra. The detector omits the pulse itself and later events. Activity on the intended cell’s own branches is allowed. First detection need not be spike initiation.
- We used the earlier quiet-cell acceleration, with a full-integration check of the 10-target command in A. Event rows and simulation totals matched. The comparison tests the acceleration for that case. It cannot establish numerical convergence or biological realism. The illustration picks the first individual baseline success that failed with a 5 µm frozen displacement per culture.

## Reproduction

From the repository root, use Python with NumPy and SciPy and a C++17 compiler with OpenMP. Use a fresh working directory. Rendering also uses Node, @napi-rs/canvas, Python fontTools and FFmpeg.

```bash
Z=scripts/active-culture/access
bash "$Z/run.sh" /tmp/ideal-access
python "$Z/package.py" /tmp/ideal-access Ideal-Access-Data.zip
python "$Z/offline.py" Ideal-Access-Lab.html
node "$Z/movie.cjs" . Ideal-Access
node --test tests/palace-*culture.mjs
```

The optional second argument to the offline builder is the previous Thin-Film-Lab.html. The website route ends in /validation/culture/active/steering/network/access/. The archive contains commands.csv, A/B/C replay JSON, network geometry, four sets of poses, fit masks, requested IDs, overlap checks and per-trial event logs. The base folder contains controls, individual and group tests. The close and rotated folders use the first 1,000 cells in the random request order. Other poses there are placeholders. The inward folder expands 3.5 µm placement to every cell. The overlap of the close and inward calibrations is checked for equality.

Cell IDs start at one. points.bin is little-endian float32 [10000,123,3] in µm. pose.bin is little-endian float64 [10000,4,3] for center, two returns and displacement direction. Fit files list ID, chosen level and passing-level bit mask, with bit zero the first level. A chosen zero means no command was applied. Each event CSV includes every requested cell and every unintended cell with an event. Multiply positive step indices by 0.01 ms. Event onset is the first observed crossing after blanking. A nonpositive time denotes no detection. Counts in the web replay are based on recorded events, with original positions rounded to 0.01 µm for display.
