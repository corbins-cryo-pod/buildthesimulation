# Can the wires fit?

**Simulation Laboratory · 06 M · 14 December 2026**

Open Connected network → Route a polymer array. The viewer connects the drawn metal, the polymer stack and the contact map to trials in three simulated cultures. Process and switch settings update engineering estimates. The neural trials are frozen.

## Design decision

I would put the **64-site and 128-site designs on the same process-development run**, with 32 sites as a coarser control. I would reserve the 256-site geometry for a resolution test until the process demonstrates sufficient width, spacing, registration and continuity through release. Every design here uses four double-sided ribbons. A count of 128 means 32 sites on each ribbon, 16 per face.

The strongest reason to pursue 128 sites is the gain over 64. In these three synthetic populations, doubling from 64 to 128 sites added 107 individually isolated cells. Doubling again to 256 added 64. With a 10% imposed reduction in every command, the corresponding increments were 51 and 16. The 128-site design retained 103 of the 119 cells found at reduced drive with 256 sites, using half the leads. All these comparisons reuse the same cell IDs and preserve accepted commands. Other searches and cultures could change the result.

No fabrication, mechanical loading or biological experiment was performed. These results measure a finite computational search. They leave the maximum specificity and statistical independence in living tissue open.

## Layout and process limits

| Sites | Pitch µm | Leads per face | Straight line µm | Minimum path µm | Gap µm | Tail width mm | Worst trace Ω |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 32 | 80 | 4 | 1.880 | 1.879 | 2.120 | 0.21 | 176 |
| 64 | 40 | 8 | 0.940 | 0.936 | 1.058 | 0.41 | 265 |
| 128 | 20 | 16 | 0.470 | 0.461 | 0.522 | 0.81 | 412 |
| 256 | 10 | 32 | 0.235 | 0.216 | 0.246 | 1.61 | 686 |

The 25 µm ribbon has a 6.5 µm central pad column and two 8 µm banks of traces. Each side reserves 1.25 µm at the straight edge. Shallow sites take inner lanes and successive contacts alternate sides. There is one isolated metal layer per face, with no through-film vias. The same XY pattern is repeated on both faces. Each lead widens to 4 µm over the 1.8 mm fan-out and reaches a 34 × 60 µm terminal with a 26 × 50 µm opening on 50 µm centers. A sloping lead is narrower perpendicular to its centerline than its horizontal dimension suggests.

The previous 5 × 9 µm opening would require 10.5 µm of pad length with a 0.75 µm border on both ends, overlapping the next pad by 0.5 µm at 10 µm pitch. For a common comparison I changed **all four designs** to 5 × 7 µm windows on 6.5 × 8.5 µm pads. At fixed current this increases mean geometric current density by 28.6%. Interface polarization and charge limits remain untested. A wider-pitch revision could reclaim the longer opening and would need new field solutions.

**What the software checks.** GEOS tests polygon validity, containment, every pair of nets on one face, opening enclosure and clearance to the outline. Eroding each connected metal polygon until the two pads disconnect estimates its narrowest path. The value is an approximate width screen. Sharp corners, optical proximity, mask bias, metal step coverage and tool-specific design rules require foundry review.

The default 0.40 µm minimum line and space each include an additional 0.05 µm process allowance. The 128-site width margin is just 0.011 µm. For a 0.80 µm rule and the same allowance the 64-site margin is 0.086 µm. The 256-site geometry misses even a 0.20 µm line requirement with 0.05 µm allowance. None of these values is a measured capability for a particular contact aligner, stepper or film.

For the opening, subtract overlay, half the full-width error and a 0.05 µm edge allowance from the drawn enclosure and require at least 0.15 µm left. At the ribbon edge, require 1 µm remaining after 0.10 µm outline error and half the full-width error. These are assumptions for comparison. A 99.9% independent success probability per lead would yield all leads on roughly 88% of 128-site arrays and 77% of 256-site arrays. Spatial correlations, bond defects and failed windows would change this illustrative calculation.

## Where to put the switches

At the default rules, 256 sites need at least 37.8 µm of straight width with one routing layer per face in this lane scheme. Two routing layers per face reduce that estimate to 23.4 µm before vias, registration and extra dielectric. Doubling the layer count may erase some of the mechanical advantage. The multilayer alternative is a packing calculation only.

An alternative is to keep the 128 physical leads and put a programmable switch matrix on each of the eight external face connections. For the selected groups, each simultaneous nonzero contact gets its own independent current output during the full command.

| 128-site array | A | B | C |
|---|---:|---:|---:|
| Distinct contacts used by all individual winners | 85 | 80 | 92 |
| Active contacts for eight targets | 12 | 11 | 10 |
| Maximum on one face for eight targets | 3 | 2 | 2 |
| Active contacts for 16 targets | 26 | 26 | 24 |
| Maximum on one face for 16 targets | 5 | 4 | 4 |

Three outputs per face give 24 drivers and 384 possible switch connections, sufficient for the observed eight-target commands. Five per face give 40 drivers and 640 switch positions, sufficient for the observed 16-target contact demand. This does not guarantee correct recruitment. The switches reduce the external driver requirement while leaving 128 traces on the ribbons. To save shank conductors the switches must precede the bottleneck, introducing power, control, encapsulation, heat and yield issues within the narrow region.

Each lead reaches a distinct terminal. Four 0.81 mm tails laid side by side already span 3.24 mm before clearance. The 0.5 mm culture cannot accommodate four such breakouts in parallel within its footprint. A mechanical assembly must route tails into separate sectors or use an interposer, account for both faces and provide strain relief. The four repeated CAD parts have no assembled connector, return path or fixture.

## Conductors change flexibility

The assumed symmetric 5 µm stack comprises a 3.10 µm polymer core, two 0.20 µm patterned metal layers with polymer fill, and two 0.75 µm overcoats. At the neck, metal occupies 7.52 µm of width on each plane for every density, or 30.08% of the 25 µm section. Reducing channel count here makes the traces wider. It leaves the nominal metal fraction unchanged.

With illustrative moduli of 2.5 GPa for the polymer and 78 GPa for gold, the transformed section gives EI = 1.270 × 10⁻¹² N·m², 1.95 times the bare polymer value. The estimate sums each material's modulus times its second moment about the midplane. At a 1 mm bend radius the nominal strain at the outer metal surface is 0.175%. True strain around openings and fan-out corners is unknown. Euler estimates for an ideal uniform 450 µm column vary from 15.5 to 126 µN for effective length factors 2 and 0.7. This is boundary-condition sensitivity. The tapered, released, possibly curved ribbon and its carrier would need separate measurements.

The lead estimate assumes 0.20 Ω per square, with centerline length and projected width through the fan-out. On the 128-site design, a 0.5 µA ideal current through the worst lead drops about 0.206 mV. This excludes the interface, bonds, return, switch resistance and parasitics. The separate 10% delivered-current reduction is a stress test. Regulated current can remain unchanged while the driver has enough compliance.

## Recorded simulation outcomes

| Sites | A | B | C | Isolated / 30,000 | Reach | At least 100 µm deep | Retained at 90% drive |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 32 | 12 | 12 | 15 | 39 | 0.130% | 39 | 22 |
| 64 | 26 | 30 | 29 | 85 | 0.283% | 84 | 52 |
| 128 | 65 | 60 | 67 | 192 | 0.640% | 184 | 103 |
| 256 | 80 | 87 | 89 | 256 | 0.853% | 234 | 119 |

Each success is one cell isolated by at least one command. At 256 sites the pooled count of 256 cells happens to match the site count. The three independent starting geometries each contain 10,000 cells. Excluded somas remain in the denominator.

| Sites | Exact random subsets of eight | Exact groups of 16 | 16-target hits / 48 | Extras | 32-target hits / 96 | Extras | Of those, no soma event |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 64 | 90/90 | 0/3 | 44 | 3 | — | — | — |
| 128 | 90/90 | 1/3 | 44 | 3 | 70 | 41 | 5 |
| 256 | 90/90 | 1/3 | 45 | 6 | 75 | 54 | 10 |

The extra contacts helped individual access. In the single 32-target challenge per culture the 256-site layout produced five more hits and 13 more unintended responses than the 128-site layout in aggregate. The target lists can differ, so this comparison cannot isolate a causal effect of density. The extra events without a soma crossing illustrate what a soma-only readout can miss. No 32-site groups were tested.

## Model, controls and interpretation

1. Starting positions use seeds 386721, 410317 and 527119 in a 500 µm cube. Each 25 × 5 µm ribbon extends 450 µm with a final 50 µm taper. The centers and axes match the prior [four-shank study](PALACE_ARCHITECTURE.md). The four supports occupy 212,500 µm³. Depth centers for the 256-site array run from 85 to 395 µm at 10 µm intervals. Lower densities use every second, fourth or eighth location, ending at 395 µm. Reduced density also changes the shallowest site.
2. The older 20 × 10 µm geometry excluded 392 somas and caused 13,027 surviving cells to have their trees regenerated. Here 113, 120 and 131 somas overlap a support, totaling 364. Redraws are 4,401, 4,324 and 4,265, totaling 12,990. The change in cross section is −37.5%, in overlapping somas −7.1%, and in redrawn trees −0.28%. These are geometric proxies with regenerated paths. They cannot quantify damage, scar dynamics or cell survival. The comparison with the older device also changes width, window area, commands and individual paths.
3. Finite volumes use a 2.5 µm grid, bulk conductivity 1/3 S/m and a 20 µm sheath at 1/6 S/m. The top is insulating and five exterior faces form the grounded return. Exact rectangle-to-face overlap sets the source flux. Other contacts have no applied flux. Thirty-two distinct unit fields plus symmetry supply 256 locations. Maximum relative residual was below 1.3 × 10⁻⁸ and maximum relative return error below 1.2 × 10⁻⁹. Numerical current balance leaves spatial discretization error unresolved. Only two grid cells span the ribbon thickness. There is no convergence study for this version.
4. The search uses 196 spatial profiles per face, including signed singles, pairs and triplets. A disconnected 3.5 ms screen of the 32 highest potential spans proposes candidates. It can miss useful settings. Lower channel budgets are preferred, then wider calibration intervals. The connected model replays the first candidate and tests remaining screened options for failures. One winner per cell is frozen. Lowering current to 90% uses the same winner with no refit. The gain test is deterministic.
5. All connected trials start from rest. The [active network model](PALACE_REACH.md) uses 123 compartments per neuron at 0.01 ms steps. There were 977,634, 976,055 and 973,810 retained synapses. A full target requires a soma event and a shaft event followed by a trunk-tip event. Any other cell reaching 0 mV in any compartment after the pulse from 0.51 to 15 ms disqualifies the trial. Events confined to the pulse or after 15 ms are outside this score. Branch activity of the intended neuron is allowed.
6. We greedily selected disjoint pad sets, cycled through face rows and tested the first eight winners on 30 distinct proper subsets per culture, with masks shared across conditions, plus off and all-on controls. Larger groups received one summed command per eligible size without joint optimization. All empty and all-eight controls passed. The full-step and accelerated all-eight runs for A at 256 sites matched in all recorded events and transmission counts. These trials provide no estimate of stochastic independence. The [previous biological checks](PALACE_FIELDS.md) remain incomplete.

## First verification run

Use the included 1.90 × 1.60 mm monitor to compare four-terminal resistance, adjacent comb isolation and opening alignment across the process field. The deliberately offset windows distinguish systematic offset from loss of enclosure. Include separate witnesses for both faces and inspect the matching ribbons at the outer fan-out, turns and pad exits. Sample continuity and inter-line leakage before and after release, bending and soak. Compare measured resistance to an independent sheet measurement. Record the actual thickness, residual curvature, edge-seal failures and fixture load.

Use measured line and gap distributions, overlay, lead loss, electrode impedance and compliance to replace the illustrative inputs. Repeat the coupled field and network study with measured failures and a finer mesh before interpreting small changes in coverage. A later biological comparison needs registered 3D morphology, direct checks of axonal propagation, sham commands, repeated held-out patterns, clearly measured blind spots and independent cultures.

## Prior engineering evidence

- [An integrated brain–machine interface platform with thousands of channels](https://www.jmir.org/2019/10/e16194/) describes 32 independent electrodes per polyimide thread, 4–6 µm nominal thickness, up to two conductor layers and submicron stepper lithography.
- [Nanofabricated ultraflexible electrode arrays for high-density intracortical recording](https://pmc.ncbi.nlm.nih.gov/articles/PMC6010728/) provides precedent for nanofabricated interconnects in flexible recording devices.
- [Neural microprobe modelling and microfabrication for improved implantation and mechanical failure mitigation](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168446/) gives polymer property examples and discusses geometry-dependent mechanical failure.

These publications support individual engineering concepts. They do not validate the proposed dual-face process, the small stimulation windows or independent recruitment.

## Reproduction and files

Run from the repository root with a fresh work directory. The solver needs a C++17 compiler with OpenMP, Python 3.10+, NumPy, SciPy and GEOS. Allow several GB of memory and disk space. CAD export also uses CadQuery and ezdxf. The renderer uses Node, @napi-rs/canvas, Python fontTools and FFmpeg.

```bash
F=scripts/active-culture/fabrication
bash "$F/run.sh" /tmp/film-study
python "$F/cad.py" /tmp/film-study/drawings
python "$F/coupon.py" /tmp/film-study/drawings Thin-Film-Designs.zip
python "$F/export.py" /tmp/film-study Thin-Film-Data.zip
python "$F/offline.py" Thin-Film-Lab.html
node "$F/movie.cjs" . Thin-Film-Routing
node --test tests/palace-*culture.mjs
```

An optional second argument to the offline builder embeds the previous Four-Shank-Lab.html. The website route ends in /validation/culture/active/steering/network/fabrication/. The data archive includes summary.csv, commands.csv, per-command first-event tables, plans, profile screens, geometry, omitted and rerouted flags, field diagnostics and machine-readable views. Channel indices start at zero. Cell IDs start at one. Each points.bin holds 10,000 × 123 × 3 little-endian float32 values in µm. Flags use one unsigned byte per cell. Each command metadata file lists synapses, inhibitory synapses, transmissions, full responses and the solver's coarse event count. Use compartment columns n0 through n122 for the strict extra-cell score. Zero there indicates no detected post-pulse event. Rebuild unit fields from source. The archive omits large intermediate potential volumes.

STEP models for one repeated ribbon were reimported to check solid count, dimensions and volume. DXF polygons were re-read and GDSII records checked against the generating coordinates. A separate foundry verification, assembled package and experimentally qualified fabrication flow remain outstanding.
