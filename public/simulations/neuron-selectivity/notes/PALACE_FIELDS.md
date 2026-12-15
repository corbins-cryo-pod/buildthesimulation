# Electrode layouts and fields without implants

**Simulation Laboratory · Field Studies · 14 December 2026**

Open Connected network → Compare electrodes and fields at `/simulations/crystal-palace/validation/culture/active/steering/network/fields/`. The interactive viewer has layout projections, time-resolved focus examples, and final response maps for external fields. The built-in experimental CSV reader scores independently labeled future trials locally.

## What we measured

We asked which single neuron could be requested while the entire rest of the modeled population stayed below the event threshold. The unit is a distinct cell with at least one successful individual command. The original population is 10,000 per culture. A, B and C have different spatial and synaptic realizations with shared membrane parameter families. Every command begins at rest. There is no biological replication or estimate of statistical independence.

| Layout | Original A / B / C | Passed both grids | Additional settings replayed | Best screened A / B / C | Screened total / 30,000 |
|---|---|---:|---:|---|---:|
| Surface | 76 / 77 / 77 | 215 | 77 | 77 / 82 / 82 | 241 |
| Implanted shanks | 78 / 87 / 95 | 240 | 171 | 82 / 91 / 98 | 271 |
| Floating rows | 98 / 93 / 102 | 207 | 43 | 98 / 95 / 103 | 296 |
| Floating 3D lattice | 62 / 58 / 50 | 62 | 0 | 62 / 58 / 50 | 170 |

The first choice is frozen before the connected simulation. “Both grids” requires this exact choice on both 2.5 and 5 µm grids. For each failed ID we then tested all remaining settings accepted for that ID by the short screen. “Best screened” counts unique successes after those retests at 2.5 µm. It is an exact count within that two-stage search. It excludes candidates missed by the short screen, other drive patterns, and continuous parameter choices. It gives no upper bound for electrodes in general. No row demonstrates simultaneous arbitrary control over the listed cells.

The most informative practical difference was depth. Of 230 first-choice surface successes only four had a soma center at least 100 µm below the top face. Of 260 first-choice shank successes, 243 did. Median soma depths were 18.9 and 237.5 µm, respectively. The nearest electrode can act on a neurite far from its cell body. Soma depth does not locate spike initiation. Depth and patch distances in the viewer use the original commands.

## Controlled geometry comparisons

- The cube measures 500 µm on each edge. A, B and C use seeds 386721, 410317 and 527119. All arrays have 256 rectangular 5 × 9 µm patches.
- The surface layout has eight rows spaced by 60 µm with centers every 10 µm along each row. The upper boundary is insulating outside these contacts. All sources deliver into the volume. This is a surface adjacent to a 3D culture.
- The shank comparison uses the previous eight-shank benchmark, detailed in [PALACE_REACH.md](PALACE_REACH.md). A fixed sheath 20 µm thick has half the bulk conductivity. There are 256, 263 and 268 overlapping somas and 6,718, 6,734 and 6,688 regenerated paths. Overlap is a geometric exclusion. Rerouting is a modeling choice. Neither models actual tissue injury or chronic survival.
- Virtual patches use those same positions, both faces conducting, no solid, no shell, intact geometry. In A the shanks isolated 78 cells, removal of just the solids and shell with the prior anatomy retained gave 16, and restoring original cells and paths gave 98. Fitting was repeated in each condition. These differences include current distribution, available cells, proximity and network changes. They cannot be interpreted as measured damage. The separate fixed-anatomy run is only in A.
- The floating lattice has 8 × 8 × 4 sites at 62.5 µm lateral and 125 µm vertical pitch. For the same library size, each constant-x plane is indexed in a serpentine path. Template spacing therefore changes. This compares complete layouts, without proving that distribution alone caused the difference.
- Virtual sites are internal mathematical current sources. The shortest center-to-rectangle distance below the 8 µm soma radius flags a soma intersection. Of 293 first-choice successes at the original floating locations, 187 involved such a patch. This check ignores dendrites and axons and does not imply that all other successes are fabricable.
- The homogeneous 1/3 S/m box uses a direct spectral inverse of the cell-centered finite-volume operator with five grounded faces and an insulating upper face. A patch uses exact tangential voxel overlap and linear placement along its normal. All unit runs check total flux and nonnegative potential. The virtual layout in A also received a 1.25 µm refinement. Of 101 frozen commands, 65, 98 and 85 succeeded at 5, 2.5 and 1.25 µm. Only 62 passed all three. The finest grid is a single-layout sensitivity check.
- The same narrow command library uses single sites, signed pairs and tripoles. Magnitudes are 0.10 to 0.50 model µA in 0.05 increments and both signs, subject to the inherited field-range screen. A 3.5 ms disconnected 32-cell shortlist proposes candidates. The connected 15 ms replay evaluates every available cell with the original 123-compartment active solver, up to 100 nearest terminal inputs, and 20% inhibitory cell identities. Each step is 10 µs. All numerical drives are synthetic, without a validated physical safety model.

## Two different meanings of a field without an implant

**A freely prescribed focus.** We assumed knowledge of the target’s axon initial segment and placed the center at compartment 18. The imposed extracellular potential at distance r is proportional to exp(−r²/(2σ²)), cut at 8σ. A target-only screen searches both signs in 5 mV increments to 100 mV, selecting the lowest passing magnitude. Each width is recalibrated. A random 10 µm translation tests the original 6 µm setting without refitting. These are Gaussian standard deviations of a scalar potential, not diameters of stimulated tissue or peaks of electric-field magnitude. A Gaussian potential generally requires distributed internal sources and sinks. It cannot be freely prescribed within a homogeneous, source-free conductor by boundary electrodes.

| Width | Center offset | Full requested cells | Exact responses | Extra cell events |
|---|---:|---:|---:|---:|
| 60 µm | 0 | 96 | 6 | 996 |
| 30 µm | 0 | 96 | 21 | 166 |
| 15 µm | 0 | 96 | 64 | 33 |
| 6 µm | 0 | 96 | 94 | 2 |
| 6 µm | 10 µm | 5 | 5 | 7 |

The same 32 random cells per culture receive separate commands. The shown example in each culture favors a lost response after the shift and a total pattern close to the median extra counts. Replays retain first detections and accelerate the final 12 ms. The zoomed view shows soma positions inside a 116 µm neighborhood, plus part of the requested axon. Counts cover the full volume. Marker sizes are illustrative.

**Applied electric and magnetic fields.** In culture A we tested three axes, two signs and three levels for each of two field families. One field is uniform. The other is the circulating primary electric field from an ideal spatially uniform magnetic ramp in a large homogeneous conductor. For unit axis e and position r relative to the cube center, the induction field is proportional to e × r, normalized at 250 µm. We integrate minus the electric field along every straight cable edge to obtain a path-dependent quasipotential. The values are local field references in V/m, never a coil design, output specification or proposed exposure. Real return paths, boundary charges and coil limits are absent.

None of the 36 broad tests isolated one cell. The 75 V/m cases produced no detected responses. At 200 V/m, 4,571–5,675 cells met at least one detector under uniform drive, compared with 631–724 under induction. At 400 V/m those ranges were 9,989–9,998 and 9,840–9,903. We separately bisected the first full response for positive x electric and positive z induction with 12 short disconnected steps, then used the full connected replay at 99%, 100% and 101% of the resulting estimate. Uniform drive retained only 7760 at onset and +1%. Induction retained only 9080 at onset and +1%. Both gave silence at −1%. No cell was specified in advance. The bisection is a heuristic and does not establish a globally minimal threshold or uniqueness across possible orientations.

## What the biological checks allow us to claim

None of these selectivity rates was measured in a living culture. We performed three checks with distinct purposes.

1. **Current clamp.** We replayed eight measured stimulus steps with holding bias from Allen specimen 571654895. The raw trace carries the recorded series’ −14 mV offset. Upward −25 mV crossings are counted with a 2 ms refractory period through 10 ms after the step. Each original and revised variant matched four of eight counts, missing the recorded 3, 2 and 12 spikes on sweeps 51, 54 and 58 and predicting one on silent sweep 14. These sweeps are one human cell, not a culture. The model family is not validated for sustained firing.
2. **Propagation.** Human cerebral organoid measurements reported 0.41 ± 0.15 m/s from 339 units in 14 slices. We measured a related, different quantity by regressing intracellular peak time against path length along 112.5 µm of main trunk after a somatic test input. The original peak moved at 0.255 m/s but failed to cross 0 mV at every distal node. Among eight tested distal sodium conductance multipliers from 1 to 6, 2.5 was closest to the published average while preserving all distal crossings across the 15 variants and R² above 0.8. Its mean was 0.403 m/s. This is a sensitivity fit, without independent verification of the inferred conductance. In A the shank count changed from 78 to 80 and the intact virtual count from 98 to 100. Two full-step reference checks matched accelerated results. The ideal 6 µm success count stayed at 32/32, falling to 1/32 after translation in the revised model.
3. **Human anatomy.** Three separate active cable models used traced human axons with 73, 3 and 75 terminals. The simulation used a nominal 10 µm mesh, 100 ms conditioning and 5 µs steps. Four Gaussian widths and two peak magnitudes per cell produced no detected post-pulse somatic event in 24 field trials. Three trials reached one or more axon terminals. Somatic positive controls crossed in all three cells. Fitted mechanisms placed on incomplete reconstructed axons have significant uncertainties. The narrow focus is particularly sensitive to discretization. These are stress tests of isolated model cells, not a reconstruction of the whole 10,000-cell culture.

## Proposed experimental comparison

A meaningful validation would measure the same outcomes on held-out, repeatedly observed targets in multiple independently characterized 3D cultures. Record coordinates, culture age and composition, contact locations, impedance, readout sensitivity, artifact windows and baseline activity. Separate command fitting from testing. Compare surface and implanted layouts with matched controls for spontaneous events and insertion injury. Evaluate soma and axon detections independently. Log cells missing from either readout. Report the fraction monitored, detection failures and variation across cultures. A silent unobserved cell is not evidence of selectivity. The first comparison should test the firing and propagation predictions before treating the coverage counts as biological predictions.

The HTML tool accepts scored CSV rows with the header in experimental-template.csv. Use de-identified fixed-coverage cohorts and independent event verification. IDs within each set are pipe-separated. Use a dash for an observed empty set and the command sham for a no-drive control. Full means a soma response and verified propagation. Missing soma or axon measurements should be tracked separately. The tool cannot classify raw voltage traces or infer the response of invisible neurons.

## Sources and reproducibility

- [Human organoid high-density MEA measurements](https://doi.org/10.1557/s43577-022-00282-w)
- [Allen cell recording](https://celltypes.brain-map.org/experiment/electrophysiology/571654895) and [human model provenance](https://github.com/AllenInstitute/Human_all_active_models_EAP)
- [Experimental single-cell electrical stimulation with close planar contacts](https://doi.org/10.3389/fnins.2019.00208)
- [How conductivity boundaries change magnetic induction in vitro](https://pmc.ncbi.nlm.nih.gov/articles/PMC11586064/)

From the project root, run the prior benchmark in a fresh work directory. The field study expects its shank files, the standard contact driver and network executables. Allow roughly 20 GB of free working space. Use g++ with OpenMP, Python with NumPy and SciPy, and Node. The video renderer requires FFmpeg, fontTools and @napi-rs/canvas. Floating-point and library differences can affect threshold cases.

```sh
bash scripts/active-culture/reach/run.sh /tmp/shank-study
bash scripts/active-culture/fields/run.sh /tmp/field-study /tmp/shank-study
python scripts/active-culture/fields/export.py /tmp/field-study /tmp/shank-study Electrode-Field-Data.zip
python scripts/active-culture/fields/offline.py Electrode-Field-Lab.html
node scripts/active-culture/fields/movie.cjs . The-Ideal-Focus
node scripts/active-culture/fields/movie.cjs . Electrodes-and-Fields
node --test tests/palace-*culture.mjs
```

In the archive, commands.csv lists all trials including repeated controls. Do not count rows as distinct targets. The plan files contain one-based cell IDs and zero-based patch IDs. Geometry is little-endian float32 in µm, shaped (10000, 123, 3). The shank geometry is used for shank and fixed cases. The intact geometry under virtual applies to plane, lattice, focus and external cases. The menu and faster folders use their corresponding geometry. Status byte 1 means excluded. The fields called w are electrode amplitudes only for contact cases. For the focus use mv, center, sigma and offset. For remote and near use kind, axis and level.

Per-command CSV rows include responders only. Soma, shaft, terminal and side-tip fields use −1 for no event. Columns n0 through n122 use zero for no event. Multiply positive steps by 0.01 ms. The soma must reach 0 mV, the shaft probe −20 mV and the main tip 0 mV after the shaft. Every non-target compartment is checked for 0 mV. The target’s own branches are allowed. This definition cannot rule out subthreshold changes or an event entirely inside the first 0.5 ms. A full response is a detector result and cannot prove uninterrupted propagation at every intervening node.
