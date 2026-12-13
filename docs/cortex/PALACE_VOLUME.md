# What changes when an electrode enters a 3D culture?

Open **Simulation Laboratory → Neuron validation → Connected network → Map a 3D implant** or visit the research build at `/simulations/crystal-palace/validation/culture/active/steering/network/volume/`. Drag to turn the volume. Scan the horizontal section through the tip. Switch the slice layer to **Extracellular potential** for the fixed positive phase and use **Replay pulse** for the separate time-dependent response. **Edit geometry** changes the spatial masks immediately. It intentionally hides the voltage and neural results until a solved case is restored.

Follow the [eight-neuron control study](PALACE_ADDRESSABILITY.md) to replay every on/off combination for a selected set and compare fixed settings with recalibration after a sheath change.

## Finding

In this synthetic volume, one narrow blade leaves more cells available. Four narrow blades bring more available somas close to a pad. At the same center and insertion depth, widening the single blade puts more cell bodies in the path of the support. The central examples below use a 20 µm electrical sheath plus hypothetical loss around penetrating layouts.

| 32-contact layout | Overlapping somas | Additional unavailable | Available from 10,000 | Available in sheath | Available within 50 µm of a pad |
| --- | ---: | ---: | ---: | ---: | ---: |
| Surface control | 0 | 0 | 10,000 | 0 | 121 |
| 20 × 10 µm | 30 | 123 | 9,847 | 48 | 187 |
| 70 × 20 µm | 115 | 173 | 9,712 | 92 | 133 |
| Four 20 × 10 µm | 129 | 467 | 9,404 | 187 | 278 |

Compared with one narrow support, four give 91 more available cells close to any opening at the cost of 443 fewer modeled cells overall. A pad distance is the straight-line distance from the soma center to the nearest finite rectangle. It can cross insulating material. The field calculation separately enforces zero flux into the support. Neither overlap nor pad proximity estimates the probability of evoking a spike.

Across 25 lateral placements on the same soma map (each axis from −40 to +40 µm in steps of 20 µm), the narrow blade intersects 26–41 somas, the broad blade 104–121 and the four blades 116–145. These are geometry checks. Only the centered layouts have solved fields and responses.

## What was held fixed

- The new culture has a volume of 0.125 mm³ and 10,000 nonoverlapping spherical somas with 16 µm diameter, placed by random sequential packing. The nominal density of 80,000 somas/mm³ is a study choice. A fixed seed and the same soma IDs allow matched comparisons across layouts. IDs are local to this new culture. Cell 1 here is unrelated to cell 1 in the previous monolayer.
- X and Y run from 0 to 500 µm. Depth Z runs from the surface at 0 to 500 µm. The shanks extend 450 µm into the cube, with a linear taper in width over the last 50 µm. The exact solid volumes are 85,000, 595,000 and 340,000 µm³ for the narrow, broad and four-blade cases. The field grid approximates the sloped tip with steps. No mechanical tissue displacement or time course of wound healing is simulated.
- All four layouts have 32 openings of 5 × 9 µm, spaced 10 µm along a row. On the surface the row runs along X. On a single blade it extends from Z = 85 to 395 µm on the front face. The four blades are on a 170 µm square, with eight contacts each at Z = 210 to 280 µm. Four sites are active in each fixed test. The array geometry and the stimulated depths both differ between the single and four-blade layouts. These hypothetical arrays make no claim about achievable interconnect density or an existing device's stimulation capabilities.

## How the tissue map works

1. Compute the shortest three-dimensional distance from each soma center to any solid support, including the tapered end. An intersection at distance less than 8 µm makes the original 16 µm soma position unavailable. The intersection count describes geometric conflicts. Cell death remains unknown.
2. Wrap the solid in a region of equal outward distance. The 20 and 50 µm cases assign this region half the conductivity of the surrounding bulk. Exclusion is independent of electrical conductivity. Neurons can remain active inside the shell.
3. In the optional local-loss condition, a fixed random number for each initially non-overlapping soma within 50 µm of a support is compared with 0.30. These flagged cells are excluded and their incident connections removed. There is no replacement or renormalization. The random draw and at-risk radius stay fixed as electrical thickness changes.
4. Inspect the **no scar → 20 µm only** pair to isolate a conductivity change. Use **20 µm only → 20 µm + assumed loss** for the availability effect. Use **20 → 50 µm with loss** to compare thicknesses at fixed availability. The surface array is a control without an internal track. It does not model surface inflammation.

### Why these are scenarios

[Malaga et al. (2016)](https://doi.org/10.1088/1741-2560/13/1/016010) modeled recording interfaces with separate effects of encapsulation and electrode-interface resistivity. Their 300 and 600 Ω·cm reference resistivities motivate the illustrative bulk and shell conductivities here. [Goss-Varley et al. (2017)](https://doi.org/10.1038/s41598-017-15623-y) measured reduced neuron density in the first 50 µm from the implant tract in rat cortex. That motivates a separate distance-dependent sensitivity test. The 30% and 50 µm electrical case are assumptions. [Sridhar et al. (2019)](https://doi.org/10.1109/EMBC.2019.8857062) estimated frequency-dependent encapsulation properties in a different electrode and animal system. A single ohmic conductivity cannot describe those dynamics.

These observations concern implanted tissue. They do not establish that a particular engineered culture will form a scar. Use the no-scar baseline unless there is evidence of a tissue reaction. A stronger comparison would register a measured implant surface, a 3D soma segmentation and a glial reaction mask in the same coordinate frame. The electrical model would need separate impedance or field data. A glial stain alone does not determine a conductivity.

## Electrical and neuronal calculations

The field solve discretizes current conservation throughout a 3D isotropic conductor. Interior face conductances use the harmonic mean of adjacent conductivities multiplied by face area divided by center spacing. Solid and inactive support faces carry no normal current. On each driven face the finite rectangle contributes flux in proportion to its physical overlap with each adjacent fluid voxel. The free surface is insulating except for active plate pads. The two X boundaries, two Y boundaries and bottom form an ideal grounded return. This boundary choice matters, particularly close to the walls.

The ten distinct fields use a 200 × 200 × 200 cell-centered grid with 2.5 µm spacing. Preconditioned conjugate gradients use a homogeneous inverse based on discrete sine and cosine transforms. The largest relative residual was below 1.9 × 10⁻⁸ and the largest relative mismatch between the input current and the boundary return was below 6 × 10⁻⁹. No included node needed the emergency nearest-fluid fallback. These checks test algebraic accuracy and current conservation.

Each field is normalized to 1 model µA per driven pad. The replay scales this by one half. Each of the four active pads delivers the same modeled waveform with a negative 0.20 ms phase, a 0.10 ms gap and an opposite 0.20 ms phase. This electrical benchmark uses ideal sources and no measured charge injection or impedance limits. It supplies numerical inputs only.

The [earlier active tree](PALACE_NETWORK.md) retains 123 compartments and the same 15 initial-segment channel variants. The new paths start in three dimensions, bend stochastically and turn back from the culture walls. The reference dendrite is represented by ten long segments. Segment lengths and tree topology are preserved. Neurite paths are simplified. They do not avoid other cells. Any path that intersects the support expanded conservatively by process radius is resampled for an otherwise available soma. The number of cells requiring alternative trajectories was 1,343 for the narrow, 3,072 for the broad and 4,486 for the four shanks. This construction samples alternative paths. Injury and regrowth remain unmodeled.

For each soma, the closest terminal of each other cell is measured in XYZ. The nearest 100 distinct sources define candidate inputs. Excluded cells then lose incident edges. Rerouting changes some candidate links between layouts. Each grid solution samples the external potential at all compartment coordinates with fluid-renormalized trilinear interpolation. Equal and opposite branch currents couple this potential into the tree. Every replay calculates the activity of the recurrent network from rest through 15 ms at 0.01 ms resolution. At each launch all 15 templates pass a zero-drive control.

After the 0.50 ms opening pulse, the first eligible sample is 0.51 ms. Full response requires a soma crossing at 0 mV and a main axon tip crossing at 0 mV after a shaft signal at −20 mV. The broader count admits any soma or terminal crossing. Repeated signals from one cell count once. There are no command-specific targets here. The [previous 91.67% result](PALACE_CONNECTED_STEERING.md) is a different task on a monolayer with a different number of accessible sites, different fields and a fitted command bank. No independent stimulation percentage can be inferred from these four-pad counts.

## Resolution audit

All 13 trials also use a separate 100³ grid with 5 µm spacing. At this coarser grid the four equal face fractions on each pad underresolve the distinction between the intended 5 × 9 µm opening and a 10 × 10 µm opening. Differences matter at the 2.5 µm resolution too. The coarse-to-fine L2 difference over included compartment potentials ranged from 0.54% to 4.91%. With the replay amplitude the largest absolute change at a soma was 0.68 mV, and the largest change at an individual compartment was 53.76 mV. The two grids do not establish numerical convergence. Avoid ranking implants by one or two response differences.

| Layout | State | Full at 2.5 µm | Full at 5 µm | Cells changing full classification | Any soma or tip at 2.5 µm |
| --- | --- | ---: | ---: | ---: | ---: |
| Surface | No sheath | 2 | 2 | 0 | 3 |
| Narrow | No sheath | 0 | 1 | 1 | 0 |
| Narrow | 20 µm only | 2 | 2 | 0 | 2 |
| Narrow | 20 µm + assumed loss | 2 | 2 | 0 | 2 |
| Narrow | 50 µm + assumed loss | 2 | 2 | 0 | 2 |
| Broad | No sheath | 1 | 1 | 0 | 1 |
| Broad | 20 µm only | 3 | 2 | 1 | 3 |
| Broad | 20 µm + assumed loss | 3 | 2 | 1 | 3 |
| Broad | 50 µm + assumed loss | 6 | 7 | 1 | 6 |
| Four shanks | No sheath | 0 | 0 | 0 | 0 |
| Four shanks | 20 µm only | 1 | 1 | 0 | 1 |
| Four shanks | 20 µm + assumed loss | 0 | 0 | 0 | 0 |
| Four shanks | 50 µm + assumed loss | 0 | 0 | 0 | 0 |

Holding the broad shank and cell availability fixed, adding the 20 µm sheath changed the full count from one to three on the finer grid, and from one to two on the coarser grid. Holding the four-shank geometry and the same 20 µm conductivity layer fixed, enabling the assumed local loss changed the count from one to zero on both grids. These are paired observations from a single placement and pulse. A change of one response affected the grid comparison in four of the thirteen conditions.

## What would establish independent control in 3D?

The next comparison needs a separate calibration in each 3D layout, an equal contact budget and held-out target patterns. Report target hits and off-target spikes relative to the available population, plus the fraction of the original 10,000 that remains addressable. Repeat placements and cultures. Preserve the same target IDs across paired tests so that excluding a difficult cell cannot increase the apparent success rate without being counted.

## Files and reproduction

From the repository root, use Python 3.11 or newer with NumPy and SciPy, a C++17 compiler with OpenMP, and Node.js. The 3D study generates its own population. No monolayer work directory is required.

```sh
work=$(mktemp -d)
bash scripts/active-culture/volume/run.sh "$work"
node --test tests/palace-*culture.mjs
```

- The offline HTML contains the same packed fields, projected paths, soma coordinates, results and geometry editor as the website. The motion view uses a projection of XYZ coordinates and point markers. The horizontal section shows physical soma radii. The field colors stay fixed at the positive-phase potential while detector events accumulate over time.
- The data archive contains all 26 event tables, the contact coordinates, cell geometry and availability, the position sweep, solver diagnostics and image volumes in NRRD format. Original voxel center coordinates use µm. The 200³ label volumes use 0 for bulk, 1 for solid, 2 for the inner 20 µm and 3 for the outer 20–50 µm. The 100³ positive potential volumes store the same logarithmic colors used by the interactive view, averaged over the conducting part of 5 µm display voxels. The raw neural solve uses unquantized field inputs before conversion to single-precision per-compartment values.
- The static player loads only the requested field layer. Custom preview controls adjust cross-section, depth, placement and shell thickness. They recalculate distance masks and pad proximity only. A new electrical solve and a new network replay would be required to predict recruitment from an edited layout.
