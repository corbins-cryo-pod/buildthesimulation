# Where should 256 contacts go?

**Simulation Laboratory · 06 L · 14 December 2026**

Open the architecture page from Connected network → Design a four-shank array. Use the offline viewer to compare layouts, filter by cell depth, change connected rows, export positions, inspect contact spacing, replay detected events and estimate the wiring burden.

## Design decision

For a depth-focused interface I would keep the four double-sided shanks as the next design candidate and use the eight-shank device as a reference. The former retained 241 of the reference count of 271 individually reachable cells across the three cultures (88.9% by count). The identities differ. The four-support geometry halved the number of overlapping somas and required twice as many leads per shank. For mixed access to the surface and depth with a tighter lead budget, the hybrid reached 240 cells, including 114 at least 100 µm deep. The two-sided device reached 219 cells at those depths.

The small differences in pooled totals are not evidence of a biological advantage. Both designs stayed below 1% individual coverage in each synthetic population. The most important decision is which cells must remain reachable at depth and how much routing the support can accommodate.

This is a computational comparison. The biological validation checks in [Field Studies](PALACE_FIELDS.md) remain unresolved. The reduced membrane models only reproduced four of eight spike counts from one human cell. No physical culture was stimulated. None of these numbers estimates safe operation, clinical selectivity or a limit on all electrode architectures.

## Individual access

We compared the same 10,000 starting cell positions within each synthetic culture. Each success represents an individual command that elicited a full response from the requested cell with no other detected cell event from 0.51 through 15 ms. A cell counts once. Its own branches may fire. Unavailable cells remain in the denominator.

| Design | A | B | C | Total | Both grids | ≥100 µm | Middle slice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Top surface | 77 | 82 | 82 | 241 | 215 | 4 | 1 |
| Eight single-sided shanks | 82 | 91 | 98 | 271 | 240 | 254 | 81 |
| Hybrid | 79 | 80 | 81 | 240 | 227 | 114 | 38 |
| Four double-sided shanks | 76 | 86 | 79 | 241 | 229 | 219 | 72 |

A, B and C show the fine-grid results after retesting alternative screened commands. The “both grids” column keeps the first command selected before connected testing and requires success on both 2.5 and 5 µm grids. These metrics answer different questions. A different search, a different mesh, or a different cell model can change them. The two-grid test measures numerical sensitivity and cannot establish convergence. Depth uses soma centers and does not identify the point of activation. The middle slice includes 200 ≤ z < 300 µm.

## A controlled change in geometry

- We preserved the earlier top array and eight-shank benchmarks. [The eight-shank methods](PALACE_REACH.md) describe the reference solver and scoring.
- The two new designs use supports centered at (125, 250), (375, 250), (250, 125) and (250, 375) µm. The first two faces point toward decreasing y and the last two toward decreasing x. Each 20 × 10 µm shank extends to 450 µm and tapers over the final 50 µm. A 20 µm sheath has half the bulk conductivity. The sum of the analytic solid volumes is 340,000 µm³ for four supports, 0.272% of a 500 µm cube. Eight supports occupy twice this volume.
- The common front rows have 32 sites per support. All depth sites are 5 × 9 µm with centers at 85, 95, …, 395 µm depth. The hybrid has another 128 contacts on the top perimeter. The double-sided concept moves those 128 contacts to the back faces. The solid blocks current through the support. Current can flow around the edges.
- The four-support placements use paired anatomy including identical omitted cells, rerouted trees, synapses and tissue conductance. The comparison with eight supports changes both number and location. Excluded soma counts were 128, 128 and 136 versus 256, 263 and 268. A collision anywhere in the modeled neurites of a surviving cell triggers redrawing its entire tree, including the dendrite. The count of redrawn cells fell from 20,140 to 13,027. These are geometry proxies. They do not model inflammation, insertion dynamics, vascular effects, long-term survival, migration or scarring over time.
- We solved 48 distinct unit fields on each grid and used the reflection and axis-exchange symmetries of the four-shank conductor. Contact flux enters adjacent fluid cells over its exact rectangular footprint. The top face otherwise insulates. Five exterior faces serve as grounded returns. The solver checks residual, total flux balance, nonnegative potential and symmetry. Across 96 unit solves the maximum relative residual was below 2.0 × 10⁻⁸ and the maximum relative return current error was below 4.2 × 10⁻⁹. Each field is interpolated in the fluid onto 123 compartments per cell.

## Can row selection transfer?

We fixed the four supports and evaluated every way to choose 8 of 12 rows. These 495 allocations combine separately verified commands because each uses sites on only one row and disconnected sites are insulating. The conductor and cells are unchanged when rows are disconnected. This analysis gives no simultaneous patterns for arbitrary row selections.

For the row comparison we retained one initial command per row and target. We counted the union of the cell IDs successful on both grids, accepting either row if two rows could isolate the same cell. The whole-device comparison above freezes one command per target across rows. These definitions can differ. The maximum observed on the fine grid includes retests of remaining commands in the finite library for failed row-target pairs. The results omit settings discarded by screening.

We chose the rows that maximized two-grid coverage summed over two cultures. Ties favor the higher worst-culture count, then fewer double-sided supports, then increasing row indices. Each held-out culture received individual electrical calibration. The holdout tests transfer of geometry only. A second analysis capped each support at 32 separate leads, leaving 16 options.

| Rule | Layouts | Test A | Test B | Test C | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Unrestricted | 495 | 78 | 82 | 78 | 238 |
| All supports used | 321 | 73 | 79 | 78 | 230 |
| One face per shank | 16 | 70 | 75 | 72 | 217 |

The unrestricted winners left one support idle in folds A and B. An exploratory repeat required at least one row on each shank. Its total was 230, close to 229 for a fixed double-sided array and 227 for the fixed hybrid. An idle support is still an insulator that displaces tissue. Removing it requires a new field solution and new anatomy. We did not test a three-shank device.

Every label is one 32-contact row. F and B mark the front and back. S marks surface rows. The selector starts from four supports even when a support has no selected sites. The set is too small to infer generalization beyond these synthetic realizations.

## Simultaneous commands

We ranked isolated cells by the span of successful calibration levels and the distance from the end of that span, followed by net current magnitude, total absolute current and ID. We greedily removed conflicts over contacts. We cycled across the rows to select a group and tested the same 30 distinct random nonempty proper subsets of the first eight positions as in the reference study. The target IDs can differ by device. The random masks use seed 753. The same commands were applied from rest on both grids and with an alternate distal sodium conductance of 2.5 times baseline on the fine grid. The membrane stress test was fitted to a related propagation measurement in the previous study. It is not independent validation. These are deterministic replays of selected targets. The tests did not sample arbitrary groups of eight across all 10,000 cells.

| Design | Fine / 90 | Coarse / 90 | Axon change / 90 | All three / 90 |
| --- | ---: | ---: | ---: | ---: |
| Eight single-sided shanks | 90 | 90 | 90 | 90 |
| Hybrid | 90 | 84 | 90 | 84 |
| Four double-sided shanks | 90 | 90 | 90 | 90 |

The table excludes separate empty and all-eight controls. “All three” requires success of the same mask under each condition. The accelerated and full-step runs of the all-eight command matched for both new devices in culture A, including the per-compartment first crossings and transmission totals.

We also applied a single command to each of several nested target groups per culture. These are stress tests of direct superposition, without joint retuning. Count a full target only after matching its ID. Extras include any unintended cell crossing the event threshold, even if the event was confined to a neurite.

| Design | Requested per trial | Trials | Hits | Misses | Extras | No soma | Exact trials |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Eight single-sided shanks | 16 | 3 | 46 | 2 | 0 | 0 | 1 |
| Eight single-sided shanks | 24 | 3 | 68 | 4 | 11 | 0 | 1 |
| Eight single-sided shanks | 32 | 3 | 88 | 8 | 22 | 2 | 0 |
| Eight single-sided shanks | 40 | 3 | 103 | 17 | 43 | 3 | 0 |
| Eight single-sided shanks | 48 | 3 | 113 | 31 | 99 | 10 | 0 |
| Hybrid | 16 | 3 | 47 | 1 | 1 | 0 | 1 |
| Hybrid | 24 | 3 | 66 | 6 | 2 | 0 | 0 |
| Hybrid | 32 | 3 | 77 | 19 | 12 | 1 | 0 |
| Hybrid | 40 | 3 | 89 | 31 | 42 | 4 | 0 |
| Hybrid | 48 | 3 | 98 | 46 | 66 | 9 | 0 |
| Four double-sided shanks | 16 | 3 | 46 | 2 | 1 | 0 | 2 |
| Four double-sided shanks | 24 | 3 | 65 | 7 | 7 | 0 | 0 |
| Four double-sided shanks | 32 | 3 | 77 | 19 | 32 | 3 | 0 |
| Four double-sided shanks | 40 | 3 | 88 | 32 | 72 | 14 | 0 |
| Four double-sided shanks | 48 | 3 | 102 | 42 | 135 | 25 | 0 |

For instance, in A the double-sided device produced 15 full responses to the 16-target command. Fourteen belonged to the requested IDs, two requested cells missed and one extra fired. Evaluating only the total response count would have hidden that error.

## Fabrication implications

For a width W, edge margin e, line width w and gap g, the straight-section capacity is floor((W − 2e + g)/(w + g)). At W = 20 µm and e = w = g = 1 µm this gives nine leads per layer. The hybrid needs at least four layers per support, compared with eight for the two-sided concept under direct wiring. The nominal 1 µm gap between neighboring contact windows is a separate constraint. This lower bound omits vias, dielectric thickness, local routing around pads, encapsulation, electrode interface limits, resistance, compliance, heating, and space for any active circuitry.

[Zhao and colleagues](https://doi.org/10.3390/s16060880) fabricated dual-sided shafts with 100 µm diameter stimulation sites. [Shell microelectrode arrays](https://pmc.ncbi.nlm.nih.gov/articles/PMC9385157/) provide a precedent for three-dimensional organoid recording. Neither demonstration validates these contact dimensions or individual stimulation predictions. The next design review should compare feasible wiring cross sections and electrical return paths before treating these outlines as candidate masks. A subsequent validation should report repeated, independently monitored soma and axon responses, the observed fraction of cells, sham responses, tissue displacement and survival in held-out cultures.

## Reproduce and audit

Use the reference shank and field results specified in [Field Studies](PALACE_FIELDS.md). Allow about 9 GB of additional working disk. The archive writer uses ezdxf. The optional animation uses Node, @napi-rs/canvas, Python fontTools and FFmpeg. Hardware and compiler differences may change marginal threshold crossings.

```sh
bash scripts/active-culture/architecture/run.sh /tmp/device-study /tmp/shank-study /tmp/field-study
python scripts/active-culture/architecture/report.py /tmp/device-study /tmp/shank-study /tmp/field-study Four-Shank-Data.zip
python scripts/active-culture/architecture/offline.py Four-Shank-Lab.html
node scripts/active-culture/architecture/movie.cjs . Where-the-Contacts-Go
node --test tests/palace-*culture.mjs
```

The data archive contains a summary in commands.csv, per-command event files, calibration logs, the four-shank anatomy, a table of the 495 combinations, held-out choices, and contact drawings. The original eight-shank and intact surface anatomy are in the preceding field dataset. In the two new layouts rows 0–3 are identical and their individual events are stored once under twin. Hybrid rows 4–7 correspond to row indices 8–11 in the 12-row selector. The archive uses zero-based pad IDs and one-based cell IDs. Entries in the gain folders replace only the membrane parameters. For mixed commands the three final counts are requested hits, misses and extras. The commands are synthetic model inputs, without a hardware output path.

Each points.bin is a little-endian float32 array shaped (10000, 123, 3) in µm. Soma index is 10. Status byte 1 marks a geometric exclusion. Rerouted byte 1 indicates a regenerated tree. In event files, negative probe times and zero compartment times mean no event. Positive times are 0.01 ms steps. Rows are sparse. Mask 0 is the empty control and 255 is the all-eight control. Grid summaries give residual and return flux for each distinct field. The concept drawings use micrometres. The back view is through the substrate, without a reticle flip.
