# Fiber microscope and impulse propagation

The selected parent supplies the fiber ID, functional class, caliber, internodal distance, recording-plane spike times, any neighbors in its Remak bundle and the modeled DRG soma radius. Three different experiments can appear side by side. They have separate clocks and different interpretations.

| Display | Input | Output | Time base |
| --- | --- | --- | --- |
| Axon, cell body and end organ | Selected anatomical record and spike crossings in the current plane | A local reconstruction, current event number and, on the shaft only, a brief mark confined to the selected core | Main hand trial |
| Receptor potential | An adjustable local deformation ramp | Graded voltages and a candidate threshold crossing | Independent 300 ms example |
| Impulse propagation | One rectangular intracellular current pulse | Membrane voltage, ionic currents and conduction on a pair of cables | Independent 2.4 or 11 ms example |

**The two local experiments never add, delete or retime a population event.** An unknown response has no assigned spike train. A local pulse experiment can still be run on a specified physical caliber. A highlighted profile denotes passage at the selected recording plane. It does not report a measured dye signal or the arrival time at the soma or ending.

## Inspecting a selected fiber

1. Choose **Axon**. Drag to rotate, shift-drag to pan or use the corresponding sliders. Zoom with the wheel or the plus and minus buttons. With keyboard focus on the specimen, use the arrows to rotate, plus or minus to magnify and Home to reset. The **Dissect** slider varies the depth and slope of a local cut.
2. Switch between node and **Mid-internode**, or use **Axon only** to remove adjacent glia and show the shaft in isolation. Use **Transverse** to expose a complete end face. Select a turn of myelin, then **Locate** to inspect it. In TEM mode, vary plane depth to follow the local microanatomy. The 70 nm value is section thickness along the viewing axis.
3. Select a visible organelle directly or choose its type from **Structure**. Previous and next cycle through the visible instances. The boundary menu lists regions sharing edges in this projection, ordered by interface length in pixels. This is a navigation aid. A shared edge in an image does not prove physical contact or connectivity. **Follow** on a neighboring axon selects that parent in the larger laboratory.
4. Compare **Cell body** and **End organ**. If the parent has several terminal fields, **Ending** selects its branch by the population's E-identifier. Each depicted terminal is a local reconstruction at that field. The sensory soma attaches by a stem to the axonal T-junction. No synapse interrupts the peripheral to central path. Motor and sympathetic somata are shown separately in their respective ventral horn and ganglionic contexts.
5. **Source plate** places a published figure beside the model. The figure has its own provenance, preparation, scale and native-pixel control. There is no registration across donors. A regional or pathological comparator may show a different nerve, level or condition. Read the figure caption before comparing. All source images use the existing local plate manifest and credits in [references.md](references.md).
6. **Measure** reports the projected separation of two picks on the model. It cannot recover out-of-plane distance. **PNG** exports the modeled anatomy, callouts and scale, omitting transient event color. **Traces CSV** exports both local cables at the integration time step. Missing periaxonal and persistent-sodium values on a bare cable are empty cells.

The microscope serializes its camera, anatomical site, specimen preparation, active selection, plate, experimental settings and sample time in the laboratory's `mi` link field. Restoration checks the parent and version and bounds numerical inputs. The renderer uses deterministic geometry. It does not draw a random new nerve when zoom or preparation changes. The selected parent is an actual population identifier. Local organelle identifiers are scoped to the modeled specimen, compartment and view region. Unresolved subpixel structures can be absent from the visible selection list.

## Structure and imaging

The renderer in `public/nerv/micro.mjs` uses an orthographic projection. It intersects viewing rays with a tapered shaft and membrane, myelin surfaces, oriented ellipsoids and swept segments. Each hit has an object index, depth and contrast. A second pass computes surface shading, cut-face texture, simulated stain response and shadows. During manipulation, a lower-resolution pass gives feedback before the inspection buffer is redrawn. This CPU renderer requires no GPU extension or remote server.

| Preparation | Assumption |
| --- | --- |
| Dissection | Oblique clipping with separate glial and axonal cuts. Surface relief, neutral ground and functional colors aid dissection. |
| Brightfield | H&E-like color classes, a 0.1 to 2.5 µm focal slab and nominal 0.29 µm lateral full width at half maximum. |
| Fluorescence | Composite class colors or one inferred label class. Slab thickness is capped at 0.7 µm. Nominal lateral full width at half maximum is 0.21 µm. |
| TEM | A 70 nm slab, grayscale contrast, membrane edges, fine grain and nominal 7 nm lateral blur. |

The nominal blur and the defocus setting combine in quadrature. A Gaussian point spread is applied to the image independently of the geometry and picking buffer. The slab displays the frontmost surviving intersection. It approximates section appearance without solving stain absorption, excitation chemistry, scattering or electron transport. Contrast and color are unsuitable for concentration measurements.

The sheath estimate rounds radial thickness divided by an assumed 17 nm repeat. Preparation and hydration affect spacing. See the [teased-fiber methods study](https://digital.library.adelaide.edu.au/server/api/core/bitstreams/d38e9b7b-e767-401d-8551-3472c8df1965/content#page=17) and [SAXS tomography of nervous tissue](https://www.nature.com/articles/s41467-021-22719-7). The assumed repeat is a modeling choice. Individual turns are indexed from the axon outward on the appropriate side of a node. A continuous taper maps each turn to a separate modeled paranodal loop. Its inferred contact position is illustrative. At low magnification the renderer filters their contrast into broader bands to avoid aliasing. Counting visible bands in an overview gives an incorrect turn count. The local cortical scaffold uses a nominal 190 nm repeat based on [human peripheral nodal super-resolution imaging](https://pubmed.ncbi.nlm.nih.gov/37146836/).

Axoplasmic microtubules and neurofilaments follow the taper. Typical modeled diameters are 25 and 10 nm respectively. Fine filaments can receive a minimum screen stroke in dissection. The numbers of organelles, their locations and their textures are illustrative, including mitochondria, vesicles, ER stacks and lipofuscin. The same applies to local glial processes, the positions of incisures, reconstructed Remak pockets and detailed end-organ branching. Axon-only mode recenters a selected Remak core. The pocket layout is a reconstruction of known modeled membership and caliber. It is not registered to a donor EM series.

For sensory cells, the host supplies the radius of the same parent in its modeled ganglion. Without a spatial record the fallback uses the expected radius from the population diameter rule, clipped to 9–34 µm. The local motor and sympathetic examples assume radii of 34 and 17 µm. The glial envelope, nucleus, nucleolus, vascular wall and nearby cells are reconstructed. Section shrinkage and processing artifacts can create misleading apparent spaces around real somata. The display preserves that distinction in the plate notes.

### What the molecular map supports

- Human lower-limb [immunohistochemistry](https://pmc.ncbi.nlm.nih.gov/articles/PMC12707587/) supports Schwann, MPZ, matrix and related labels. Composite labeling matters. NGFR alone cannot resolve Remak glia.
- Human [peripheral nodal architecture](https://pubmed.ncbi.nlm.nih.gov/37146836/) and [control sural juxtaparanodal Kᵥ1.2 labeling](https://pmc.ncbi.nlm.nih.gov/articles/PMC4841771/) support distinct membrane domains. Transfer to a particular hand axon is inferred. The Kᵥ1 domains are anatomical context in this cable.
- Human [digital skin](https://pmc.ncbi.nlm.nih.gov/articles/PMC5696134/) supports PIEZO2 immunoreactivity in Merkel cells and Meissner endings. That study did not establish the same labeling in Pacinian or Ruffini corpuscles. [Ruffini-like anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC7754963/) is one hypothesis for SA-II physiology.
- [Human forearm skin TRP labeling](https://pubmed.ncbi.nlm.nih.gov/19482060/) supplies context for thermal and nociceptive candidates. [Terminal Schwann cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC8093923/) supply context for motor end plates. Generic marker labels describe plausible proteins. Presence, abundance and tuning in a particular reconstructed neuron remain unknown.
- The [human DRG transcript atlas](https://discover.pennsieve.io/datasets/480) describes RNA at a population level. No individual protein count, channel copy number or digit assignment is inferred from that atlas. The electrical models use aggregate conductance densities. They omit single-channel state transitions.

## Local mechanical probe

This optional teaching experiment applies to FA-I, SA-I, FA-II and SA-II afferents. The load x rises linearly at 30 ms and falls starting at 220 ms, with a controllable 2–55 ms ramp. A low-pass state obeys τ da/dt = x − a. Its time constants are 14, 22, 3 and 67 ms in the order above. The transient signal is q = |x − a|. It responds at onset and release.

The graded voltages solve τ dV/dt = E − V − gV. Conductance g is normalized to leak, with excitatory reversal at zero. Terminal τ is 4 ms and E is −70 mV. The SA-I Merkel cell has τ of 8 ms and E of −65 mV. Each update holds drive constant for 0.25 ms and uses the exact exponential solution over that step.

| Class | Relative conductance |
| --- | --- |
| FA-I | 1.53 q |
| SA-I | Merkel 1.32 q + 0.34 x. Terminal 1.53 q + 2.15 (Vcell + 65) / 65 |
| FA-II | 3.9 q |
| SA-II | 1.53 q + 0.51 x |

The gains, thresholds and time constants are illustrative assumptions. The display reports time above −54 mV and the first crossing. The Merkel response remains graded. The probe does not generate an additional spike train or model calcium stores, transmitter release or receptor-specific stochastic gating.


## Electrical model

The browser and Node tests use the same `public/nerv/cable.mjs` generator. Cooperative browser execution yields between batches without changing the numerical update. The copy changes only its selected temperature, fraction of available sodium conductance and, on a myelinated shaft, retained myelin. The reference stays at 37 °C. The population speed row is taken from the selected trial and can differ when that trial uses another temperature.

### Conventions and equations

Time is in ms, potential in mV, distance in µm, resistance in MΩ, conductance in µS, capacitance in nF and current in nA. Voltage is intracellular minus periaxonal potential. Ionic currents are outward positive. For a cylindrical compartment of length L and inner diameter d, the axial resistance is 4ρL/(πd²). Edges use the sum of adjacent half-compartment resistances. The extracellular bath is at zero. Both ends are sealed axially.

The discrete charge equations are

```text
V = Vi − Vp
Cm dV/dt + Σ gⱼ(V − Eⱼ) + Σ Gax(Vi − Vi,neighbor) = Iinj
Cg dVp/dt + Gg Vp + Σ Gp(Vp − Vp,neighbor) + Σ Gax(Vi − Vi,neighbor) = Iinj
```

The second equation accounts for the return path through periaxonal fluid and sheath. The nodal periaxonal compartment is effectively clamped to the bath by high admittance. For the unmyelinated shaft, the periaxonal path is absent and the external potential is fixed near zero. A backward Euler step solves the two voltages using symmetric two-by-two block elimination along the cable. A conductance uses the gates available at the start of the step. Each gate then advances from the updated membrane voltage by

```text
x(t + Δt) = x∞ + (x(t) − x∞) exp(−Δt / τ)
```

Rate functions and removable singularity handling are in `gateStepper`. There is no voltage clipping. The implementation detects nonpositive matrix determinants and voltages outside its numerical guard interval. When requested, the residual check evaluates both charge equations after every solve.

The displayed ionic concentrations and Nernst calculation illustrate the dependence on charge and gradient. Concentrations are illustrative assumptions. The cable fixes Eₙₐ at +50 mV and Eₖ at −90 mV. Chloride, calcium, receptors, myelin metabolism and active pumping remain contextual. Their concentrations and copy numbers are not fitted.

### Myelinated segment

The source model is [McIntyre, Richardson and Grill 2002](https://doi.org/10.1152/jn.00353.2001), [ModelDB 3810](https://modeldb.science/3810). The local implementation uses the repository's [axon-interface benchmark](../../src/lib/axon-interface/mrg.mjs) as a numerical comparison. The original motor-fiber table has discrete diameters between 5.7 and 16 µm. Applying its kinetics to sensory or smaller fibers, continuous selected morphometry and altered temperatures or insulation is exploratory.

- There are 17 active 1 µm nodes. Each interval contains two 3 µm MYSA attachments, two FLUT regions each as long as the smaller of 46 µm or 7.4% of pitch, and six STIN sections sharing the remaining length. The default divides each passive section in three, giving 497 compartments. The neck diameter is the smaller of the core diameter or 33% of the outer caliber.
- The periaxonal gap is 2 nm at nodes and attachments and 4 nm elsewhere. Axial and periaxonal resistivities are 70 Ω cm. The axolemma has 2 µF/cm². Sheath conductance and capacitance densities are 0.001 S/cm² and 0.1 µF/cm², each divided by twice the estimated wrap count. Retaining fewer turns reduces the effective outer diameter and changes both passive terms. The node geometry, exposed length and internodal pitch stay fixed.
- The active nodal conductance densities in S/cm² are 3 m³h + 0.01 p³ for sodium and 0.08 s for potassium. The availability multiplier applies to both sodium terms. Leak densities are 0.007 at nodes, 0.001 at MYSA and 0.0001 elsewhere, with reversal −90 mV at nodes and −80 mV elsewhere. Sodium activation uses Q₁₀ 2.2 referenced to 20 °C, sodium inactivation 2.9 referenced to 20 °C and potassium 3 referenced to 36 °C.
- The cable starts at −80 mV and equilibrates for 3 ms. The integration step is 1 µs. The reference pulse begins at 0.1 ms and lasts 0.05 ms at active node 1, using zero-based indices. The amplitude in nA is 0.8 times the core diameter in µm. The near and far probes are nodes 4 and 12.

### Unmyelinated segment

The separate peripheral-shaft approximation uses [Sundt, Gamper and Jaffe 2015](https://doi.org/10.1152/jn.00226.2015), [ModelDB 187473](https://modeldb.science/187473). Only the peripheral spike-generating currents are transferred. This omits the original DRG filtering experiment, branches, soma and other optional conductances. A uniform sensory shaft is an extrapolation for sympathetic axons. Neither method is calibrated to each class of human hand axon.

- There are 121 active compartments spaced 20 µm apart, with 2.4 mm from the first center to the last. The axial resistivity is 100 Ω cm. The capacitance is 1 µF/cm².
- The sodium current uses a shifted Traub–Miles form and the potassium current uses a delayed rectifier. Conductance densities are 0.04 m³h and 0.04 n³l S/cm². The temperature factor is Q₁₀ 3 relative to 30 °C. The leak density is 0.0001 S/cm². Its reversal balances the reference currents at −60 mV at the chosen temperature. Removing sodium then changes the current balance.
- The integration step is 4 µs. The pulse begins at 0.2 ms for 0.4 ms at compartment 10. Amplitude in nA is 0.36(d/0.8)¹·⁵ with d in µm. The probes are at compartments 30 and 90. Refinement preserves these physical sample positions relative to the first center.

The stimulus amplitudes are reproducible numerical probes. They do not represent clinical electrode settings. Each step receives the exact overlapping portion of the pulse. A success requires ordered upward zero-mV crossings at drive, near and far probes, interpolated between samples. Failure means that the criterion was unmet during the stated window. It cannot by itself distinguish failed initiation, conduction block and a late arrival. Speed is probe distance divided by near-to-far delay. The animated longitudinal color map samples every 5 µs for a myelinated shaft and every 20 µs for an unmyelinated one. The charts and exports retain each integration step. Playback expands one millisecond to one second for inspection.

## Verification

From the project root run

```sh
node --test tests/nerv-cable.mjs
NERV_STRATA=1 node --test tests/nerv-cable.mjs
```

The full repository includes the benchmark module. A standalone distribution can point `NERV_MRG` to the original module's absolute path. If it is absent, the comparison test identifies that skip. With the existing module present and the strata flag set, the 13 tests passed. They cover physical closure, positive coefficients, gating bounds, current sign and charge, zero input, sodium removal, cooling, sheath loss, step sensitivity, reproducibility, local graded responses, the repository comparison and a population sample.

### Numerical checks

| Reference case | Base speed, m/s | Half time step | Double spatial resolution | Both refinements | Peak far voltage, mV | Base near-to-far delay, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 µm outer, 6.9 µm core, 1,150 µm pitch | 46.04495 | 46.4257 | 44.9169 | 45.2982 | 25.2529 | 0.199805 |
| 0.8 µm unmyelinated | 0.437585 | 0.438645 | 0.440182 | 0.441292 | 15.4659 | 2.742326 |

Doubling spatial resolution changes the myelinated speed by about 2.45% and bare speed by 0.59%. Halving the time step changes them by 0.83% and 0.24%. These comparisons bound sensitivity at the two example geometries only. In the reference cases the maximum charge residual across both equations was below 10⁻⁸ nA. No-input far-voltage drift was under 0.006 mV. Both examples failed to propagate with zero available sodium. Cooling to 24 °C reduced their respective velocities to 29.785 and 0.327 m/s. Retaining 1% of the reference myelin prevented an ordered crossing under the same pulse.

At 10 µm, the repository motor model was run with 17 nodes, three passive subdivisions per section and matched sheath terms for 91 estimated wraps. Its table ordinarily uses 120. Comparing identical pulses and 3 ms of equilibration gave a maximum absolute far-trace difference below 10⁻⁶ mV over 2.4 ms. The interpolated far crossing was 0.395721 ms in both codes. This checks the implementation for matched equations. It does not independently validate the assumed lamellar count or a human sensory fiber.

### Statistical population versus local propagation

The optional stratified test uses the first three parents in storage order for each of 22 functional kinds in the default seed-42 population. It compares the original 37 °C pulse solution with the statistical velocity on each parent. All 66 had ordered crossings. The average absolute timing difference below is computed separately per parent as |100 / v₁ − 100 / v₂| in ms, then averaged. It normalizes both velocities to a hypothetical straight 100 mm segment.

| Shaft | Parents | Mean population speed, m/s | Mean cable speed, m/s | Mean absolute speed difference, m/s | Mean absolute timing difference, ms per 100 mm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Myelinated | 42 | 49.727 | 34.546 | 15.237 | 0.970 |
| Continuous | 24 | 1.105 | 0.456 | 0.649 | 124.427 |

**The two models disagree materially, especially for small fibers.** Population events use the population velocity. The local pulse solves a generic excitable cable with that parent's geometry. The comparison checks sensitivity to the modeling choice. It is neither an independent human validation nor a weighted estimate of whole-nerve error. The sample is stratified by class and includes unresolved targets with assumed physical geometry. It provides no information about measured spike timing, end-organ thresholds, branch failure or out-of-sample predictive accuracy.


### Browser checks

Standalone checks used the local module and shared styles in headless Chromium 158.0.8127.0. They exercised all 22 endpoint classes, shaft dissection, the soma, tissue and fluorescence views, thin sections, marker isolation, the distance tool, object selection, source loading, local playback and both file exports. A six-parent Remak example returned six distinct parent IDs from the visible-axon selector. Removing sodium prevented a far crossing in the test copy and resetting it reproduced both original traces. A restored link retained its ending ID, selected plate, native-pixel setting, deformation parameters and sample time. At a 395 CSS-pixel viewport the 379-pixel content width did not overflow.

Rendering costs vary with processor load, field of view and pixel count. In a timed shared-host browser run, the first 921 × 547 px myelinated rendering pass took 1.49 s. Two later full redraws during a tilt change took 0.75 and 0.95 s. Two 306 × 182 previews took 117 and 150 ms. These measurements include image generation and writing the model pixels. They exclude full-page startup, surrounding overlays, file loading, user input and the cable calculation. High-detail redraws can stall visible playback on a busy CPU. The event clock and numerical samples are independent of those redraws. These timings do not establish smooth real-time performance or characterize an RTX 4070.

