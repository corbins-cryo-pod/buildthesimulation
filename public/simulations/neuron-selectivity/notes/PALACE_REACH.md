# Individual reach and unwanted axon responses

**Simulation Laboratory · 14 December 2026**
Connected network → Explore 256 channels and axons
`/simulations/crystal-palace/validation/culture/active/steering/network/reach/`

## What scaled

We tested the same eight shanks in three separately generated, synthetic 3D cultures. Each had 10,000 original neurons. A contact could have an independent driver or stay inactive. Extra drivers helped with one cell at a time. Of 30,000 original cells across three cultures, 260 passed alone on the fine grid (0.87%). The largest observed single-culture count was 95 of 10,000. These are search results for particular settings. The untested possibilities remain open.

| Culture and geometry seed | Available | Supports overlap | Paths regenerated | Synapses | 64 | 128 | 256 | 256 on both grids |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A · 386721 | 9,744 | 256 | 6,718 | 949,662 | 31 | 58 | 78 | 74 |
| B · 410317 | 9,737 | 263 | 6,734 | 947,854 | 28 | 63 | 87 | 79 |
| C · 527119 | 9,732 | 268 | 6,688 | 947,173 | 20 | 68 | 95 | 87 |

Each cell has one frozen setting once selected. The 64, 128 and 256 counts use nested sets of enabled pads on the same 256-pad structure. The last column requires the same setting to pass on both the 2.5 and 5 µm field grids. Mesh sensitivity remains. Potentially useful designs and settings outside the screened library are uncharacterized.

## What worked together

| Culture | Exact eight-cell patterns, fine | Eight cells, coarse | One request for all 24, full / extra | 24-cell mixed requests, fine |
|---|---:|---:|---:|---:|
| A | 256/256 | 32/32 | 22 / 8 | 3/30 |
| B | 32/32 | 32/32 | 24 / 0 | 23/30 |
| C | 32/32 | 32/32 | 22 / 3 | 15/30 |

The group of eight uses the first selected neuron from each support. The standard test uses 30 sampled nontrivial binary masks plus silence and all-on. A also received the remaining 224 masks. The exploratory 24-cell challenge uses three per support and 30 new random nontrivial masks, shared across cultures. We added it after observing B pass the all-on request. Forty-one of 90 mixed requests passed. Exhaustive eight-cell success establishes deterministic subset control for one selected group under one model condition. It provides no estimate of trial-to-trial statistical independence or the number controllable in living tissue.

## Dense requests with unchanged target lists

We greedily packed verified settings with disjoint pad sets. Within each support we tried up to 100 combinations of settings from the original screen. The short disconnected model ranked candidates by misses plus extras, then fewer extras and lower total absolute current. The connected model evaluated both the original and newly frozen settings. Fitting never raised the total absolute drive on any shank for this comparison.

| Culture | Requested | Full before → after | Extras before → after | Extras with no soma event | Sum of absolute model currents in µA |
|---|---:|---:|---:|---:|---:|
| A | 55 | 44 → 49 | 45 → 19 | 4 → 1 | 39.50 → 34.65 |
| B | 63 | 49 → 57 | 82 → 26 | 11 → 2 | 42.10 → 37.15 |
| C | 65 | 49 → 54 | 106 → 37 | 8 → 2 | 43.85 → 39.75 |
| Pooled | 183 | 142 → 160 | 233 → 82 | 23 → 5 | — |

The full target rate rose from 77.6% to 87.4%. Extra responders fell 64.8%. None of the six dense commands was exact. On the coarse grid the hit count changed from 143 to 159 and extras fell from 245 to 86. Disconnecting synapses on the fine grid preserved each culture's dense counts. This is consistent with direct field overlap in these short, initially resting runs. A different ongoing network state could change that finding.

## Two ways an axon matters

1. **Unrequested cells.** A detector at the soma alone misses some responses. In A, neuron 1733 had no detected soma event in the original dense trial. Its shaft reached −20 mV at 0.69 ms, branch tips reached 0 mV at 0.82 and 1.76 ms, and the main tip reached 0 mV at 1.78 ms. The revised command had no recorded event there. Blanking and different thresholds prevent inference of the initiation site.
2. **The requested cell's own branches.** Both modeled collateral branches reached 0 mV somewhere in every one of the 260 isolated successes. Requiring both to remain below threshold leaves zero qualifying cases. We did not implement selective branch block. The active cable model and simple bifurcations limit this result.

The close-pair stress test used 30 distinct feasible same-shank pairs per culture. Rank by absolute separation of amplitude-weighted contact centers. This selects nearby drives even if somas are far apart. The baseline adds the two settings. Up to 48 alternatives, at no larger sum of absolute current, were ranked by missed targets, extras, peak off-target soma voltage and current. An exact baseline screen retained its settings. Across the 90 paired tests, exact responses rose from 8 to 33, hits from 86 to 128 of 180 and extras fell from 99 to 69. Extras without a soma detection rose from 1 to 4. The coarse grid gave 8 to 30 exact. These are selected stress cases with shared cells. No binomial independence assumption was used.

The close-up replays select the first pair per culture with extras before and an exact result after. The silent-soma replay selects one extra cell per culture whose soma stayed below threshold, prioritizing suppression after refitting and early detections in collateral branches. They illustrate mechanisms and do not estimate success rates.

## Model and scoring

- The 500 µm cube has randomly packed 16 µm somas. Eight 20 × 10 µm solid shanks taper from 400 to 450 µm depth. Each carries 32 finite 5 × 9 µm contact patches at 10 µm pitch. A uniform 20 µm shell has conductivity 1/6 S/m versus 1/3 S/m in the bulk. Only soma overlaps are excluded. A separate simulated loss mask was generated but never used for these outcomes. Colliding neurites are regenerated. These are stylized geometries with substantial rerouting, without insertion dynamics or patient-specific scar measurements.
- The 3D finite-volume field has an insulating top and solid, with five ideal grounded boundary faces. The 32 canonical unit solutions per grid are mapped by exact geometric symmetries to 256 contacts, then sampled by fluid-renormalized trilinear interpolation. Across 64 solves the largest relative residual was below 2.01 × 10⁻⁸. This measures solver error, excluding model and spatial discretization error.
- Each cell has 123 compartments and one of 15 active membrane variants. A single dendritic cable represents load. The axon has an initial segment, main shaft and two collaterals. Each soma takes up to 100 nearest incoming terminal sources before dropping connections incident to omitted cells. Twenty percent of original cells are inhibitory. The geometry varies by culture while intrinsic variants and excitatory/inhibitory assignments by ID are shared.
- Local screening uses single pads, like or opposite pairs and symmetric tripoles. Both signs and nine amplitude levels from 0.10 to 0.50 model µA are evaluated where the modeled field range is ≤115 mV. Thirty-two high-field cells per setting are screened for 3.5 ms without synapses. Dense candidate fitting uses up to 64 screened cells and forces inclusion of targets. The screen proposes settings only.
- For each verified command all available cells receive the same time course from rest, with electrode-specific weights. The numerical waveform is negative for 0.20 ms, zero for 0.10 ms, then positive for 0.20 ms. A pad cannot exceed 0.5 model µA in magnitude. This model omits electrode chemistry, impedance dynamics and hardware constraints. Values are computational inputs only.
- Post-pulse readings span steps 51 through 1500 inclusive at 0.01 ms. Full requires soma ≥0 mV, shaft ≥−20 mV and main tip ≥0 mV after the shaft. Any unrequested cell with any compartment ≥0 mV is an extra. Exact requires every target full and zero extras. Requested collateral events are reported separately. The movies retain first detections and accelerate the last 12.2 ms. Markers are enlarged for visibility. No threshold is interpreted as a biological ground truth.
- The accelerated verifier defers cells below a no-input voltage envelope and catches them up before incoming events. Three full-time-step reference runs in A reproduced every exported timing and transmission count. The next validation priority is repeated commands under varying initial states and anatomy, with held-out cultures, spontaneous activity, measured tissue parameters and reconstructed axonal branching.

## Reproduction and data dictionary

From the repository root with a fresh work directory, Linux, g++ with OpenMP, Python 3, NumPy and SciPy, run the following. The reference run used NumPy 2.3.5 and SciPy 1.17.0. Allow 12 GB of working storage. A scalar fallback is slower than the AVX-512 path. Small numerical differences can shift threshold decisions.

```sh
bash scripts/active-culture/reach/run.sh /tmp/reach
python scripts/active-culture/reach/export.py /tmp/reach Neuron-Reach-Data.zip
python scripts/active-culture/reach/offline.py Neuron-Reach-Lab.html
node --test tests/palace-reach-culture.mjs
```

With @napi-rs/canvas, Python fontTools and FFmpeg installed, run `node scripts/active-culture/reach/movie.cjs . Neuron-Reach` and repeat with `Axon-Selectivity` for the second film.

Start with trials.csv in the archive. Each row is a replay, including control repeats. Never sum all rows as unique commands. Each seed folder has points.bin, little-endian float32 positions shaped (10000, 123, 3) in µm, and status.bin, one byte per neuron, 1 if unavailable. The node order is dendrite 0–9, soma 10, initial segment 11–24, trunk 25–86, A 87–102 from 38 and B 103–122 from 59. Cell IDs are one-based. Pads and compartments are zero-based. Grid JSON files contain field diagnostics. Candidate menus, short-screen jobs and rankings accompany the selected plans.

| Folder | Contents |
|---|---|
| fine, coarse | Frozen individual commands at 2.5 and 5 µm |
| pairs, coarsepairs, offpairs | Sum and fit for each close pair, including grid and disconnected checks |
| pop, remaining | Packed groups, size steps and eight-cell masks. The remaining masks only apply to A |
| protected, widecheck, wideoff | Refitted dense pattern and its matched sensitivity checks |
| stretch, grid8 | 24-cell mixed masks and the 32 coarse eight-cell checks |
| reference | Three full-step comparisons in A |

Each plan.json gives targets and weights keyed by command. Each event CSV records responding neurons only. The first seven fields after cell ID are soma, shaft, main tip, side A, side B, soma count and full flag. Missing probe events are −1. Fields n0 through n122 are first post-pulse times at or above 0 mV, with 0 meaning absent. Multiply integer steps by 0.01 for ms. A command's TXT metadata lists edges, inhibitory edges, transmissions, full responses and cells with soma or terminal detections.
