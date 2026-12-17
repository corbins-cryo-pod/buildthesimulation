# Retinal photovoltaic layouts

**Engineering study for the [Vision Laboratory](https://buildthesimulation.com/simulations/retinal-implant/design/#fab).** Each design has one GDSII stream, a site-address table and an annotated SVG plate. All seven streams use the same dimensions as the simulation. The two additional streams are proposed test structures.

These are geometry studies. The results describe numerical readback and projected overlap. No wafer, tissue or clinical measurements were made for this study. A foundry must still integrate process rules, routing, doping, test access and process control.

## How to inspect a design

1. Open `S28.svg` for a labeled view. Its left panel marks all site centers. Its right panel enlarges one nominal pixel. The two panels have separate scale bars.
2. Open `S28.gds` in a layout editor. The top cell is `DIE_S28`. Each AREF is one horizontal row of instances of `U_S28`. Use `layers.lyp` as an optional KLayout color scheme.
3. Inspect the site table. The center is row index 2560 in `S28-sites.csv`. Indices start at zero. Array coordinates can be read against the 240 × 240 input at fractional column and row positions 240 × (0.5 + coordinate / 2,000) − 0.5 using x and y respectively. The GDS plot shows y increasing upward and the camera raster indexes rows downward. The CSV index identifies an array site, distinct from the neural IDs in the Vision Laboratory.
4. Check `dimensions.csv` for analytical geometry, `checks.csv` for stream readback, and `registration.csv` for the directional error study. `layers.csv` lists all purposes, including guides.
5. Open `COUPON.svg` and `STRIP.svg` with their respective GDS streams. These process witnesses remain separate from the die layouts.

## Nominal results

| ID | Pitch µm | Sites | Active diameter µm | Height µm | Light collection on die | Ring to trench µm | Shifted margin µm |
|---|---:|---:|---:|---:|---:|---:|---:|
| F100 | 100 | 389 | 28 | 0 | 52.27% | 0.15 | −0.20 |
| F40 | 40 | 2,465 | 14 | 0 | 37.17% | 0.15 | −0.20 |
| P60 | 60 | 1,067 | 20 | 35 | 46.51% | 0.15 | −0.20 |
| P40 | 40 | 2,465 | 14 | 35 | 37.17% | 0.15 | −0.20 |
| P30 | 30 | 4,437 | 11 | 35 | 27.44% | 0.15 | −0.20 |
| P20 | 20 | 10,301 | 8 | 35 | 8.90% | 0.15 | −0.20 |
| S28 | 28 | 5,121 | 10 | 35 | 18.10% | 1.15 | +0.80 |

The additional 1 µm of setback in S28 trades optical collection for tolerance to misregistration. At a 28 µm pitch, moving the same 2 µm wide return band from radii 11–13 µm to 10–12 µm reduces the annular light window from 64π to 45π µm². The reduction is 29.7%. The website slider explores this trade. Changing the slider leaves the stored designs, video and electrical model unchanged.

F100 uses one diode and its own local annulus. Its geometry is a flat control and does not reproduce a particular clinical implant.

### Coordinate system and mask intent

Distances are in micrometers. GDS uses a 1 nm database grid. The 2,000 µm square die is centered at the origin. Horizontal x increases to the right. Vertical y increases upward. The planar electrode surface is at z = 0 and positive height points toward the retina. The 30 µm substrate thickness and the pillar height are specification parameters. GDS represents projections onto the wafer plane only.

For pitch p, site (i, j) has x = p × [i + 0.5 × (j mod 2)] and y = j × p × √3 / 2. The remainder is 0 or 1. Include a complete hexagon when |x| + p/2 ≤ 950 and |y| + p/√3 ≤ 950. The CSV records the placement rounded to the database grid. Rows progress from minimum to maximum y, then by increasing x. The 50 µm setback applies to tile vertices. The physical trench extends beyond the last tile by up to 1.7/√3 µm at a corner. The measured minimum physical reserve is 49.15 µm on F100 and P20.

Each pixel has an active disk of radius r and its own return from radius a to b. The modeled optical annulus runs from r + 1 to a − 1. The full-die light fraction is Nπ[(a − 1)² − (r + 1)²] / 2,000². The reference tile area is p²√3/2. Shadows from real routing and optical-stack interference remain unknown.

- **Layers 1–8** represent intended interfaces or projected openings with datatype 0. Fill polarity and enclosure rules belong in a foundry-specific conversion. Shared trench outlines intentionally overlap. Apply a Boolean union to layer 1 before measuring or fracturing the opening. The top width is 1.7 µm. The nominal 1.2 µm bottom opening in the fabrication study is a depth-dependent target.
- **Layers 40–45** are coupon-only features. **Layers 50–54** are experimental shunt and landing footprints on the separate S28 strip witness.
- **Layers 90 and higher** are nonprinting guides. Hide them for inspection of process layers alone. The 20 µm backside release band outside the die is illustrative.
- The active disk has 192 vertices. Each circle in an annulus uses 768 azimuthal samples, split into eight simple sectors to avoid keyholes. Repeated row instances use the same physical electrode geometry.

## Independent numerical checks

The generator uses gdstk. A separate KLayout reader checks every row transform and every site address against a parity-based lattice enumeration. It merges the full isolation pattern and counts the enclosed regions. It compares active, return, trench, optical and tile areas with their analytical values. KLayout also checks intended reveals, 1 µm optical guards, layer intersections, die extents and the release outline. The nearest-edge check includes both possible integer roundings of the adjacent-row step.

The largest relative area difference in these streams was below 0.022%. A separation interval in `checks.csv` brackets the measured edge distance at 1 nm resolution. The integrated browser verification also reads the downloaded die stream headers and row arrays. It checks their digests against the accompanying archive manifest. Digest agreement can detect a corrupted download. It provides no external signature or independent certification.

### Direction and magnitude of mask registration error

Assume a common return-mask translation of 0.25 µm and a 0.10 µm growth normal to its edges. These are illustrative geometry perturbations with no assumed likelihood. The face-normal worst margin is p/2 − 0.85 − b − 0.25 − 0.10 µm. A negative result indicates projected overlap with the top trench. A dielectric can still isolate the conductors. Common translation leaves the ring-to-ring spacing unchanged before edge growth.

`registration.csv` contains 72 directions at 5° increments for every design. Each translation component is rounded to 1 nm. KLayout sizes and translates the drawn return, then intersects it with one isolated cell’s trench. An independent continuous-circle calculation estimates the intersection using the circular segment area R² arccos(d/R) − d√(R² − d²) for d < R and zero otherwise. Here d is the signed inward distance to a trench face after translation. Sum all six face contributions for the outer circle and subtract those for the inner circle. The selected dimensions keep the segments disjoint and inside the width of the trench. The separate +x case in `checks.csv` uses adjacent trench copies too, so its result can differ slightly after database-grid rounding.

All six controls overlapped the trench in 72 of 72 directions. S28 had zero overlaps under this particular sweep. The largest absolute difference in overlap area between the two calculations was below 0.017 µm². These results concern overlay alone. No probability of shorts, production yield or biological performance follows from them.

## Separate process witnesses

**COUPON.gds** contains the following features. The origins and rotations are in `coupon-index.csv`. The named items use a common 2,490 × 1,630 µm envelope.

- X and Y verniers use 5.00 µm and 4.95 µm pitches with ten marks on either side. Their nominal alignment increment is 50 nm. Actual metrology resolution must be demonstrated.
- Five two-net combs have 13 slots each, with projected slot widths from 1.3 to 2.1 µm. Each conductor has a 0.15 µm nominal gap to the slot on straight facing sections. Determine whether dielectric defects or etch bias create leakage between the two nets.
- The sheet witness has a 400 µm centerline between the pad edges and a 4 µm width. This gives 100 geometric squares. Contact and bend corrections are needed to infer sheet resistance. Use a separate four-terminal monitor to resolve contact contributions.
- Each 19-site block includes one center and two neighboring hexagonal rings. These are intended for sectioning, film coverage, adhesion and morphology checks.

**STRIP.gds** explores one candidate S28 shunt. This is an isolated footprint exercise with two landing levels, separate from the unrouted die. `strip.csv` reports KLayout measurements. The 1 µm wide film crosses 9.183 µm between landing edges and extends a further 1.25 µm under each landing. At an assumed 300 kΩ per square, this corresponds to 2.7549 MΩ before contact and bend corrections. Varying both length and width independently by ±0.20 µm gives 2.246–3.519 MΩ at fixed sheet resistance. The simulation uses the nominal 2.755 MΩ only.

The two metal islands remain disjoint in projection. Adding the film bridges them. Each metal island contains a proposed 0.60 µm square lower contact and a 0.60 µm square upper reveal. Their nominal enclosure in the island is at least 0.40 µm. The main fabrication tolerance example separately explores a 1 µm via. The strip witness does not establish process feasibility for either size. Measure contact resistivity and registration before adopting any routing.

The landing metal does not intersect the optical window in projection. The film crosses 3.002 µm² of it, equivalent to 2.124% direct area loss if the film were entirely opaque. This geometric counterfactual excludes reflection and scattering. No transmission spectrum is assigned to the witness.

## Reproduce this study

Use Python 3.12. The supplied archive includes the input and all builder sources. From its extracted directory, run the following commands.

```sh
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python verify.py .
.venv/bin/python challenge.py .
.venv/bin/python generate.py --out build --zip rebuilt.zip
.venv/bin/python verify.py build
```

The challenge script makes temporary copies and tests whether the checker rejects a 10 nm row shift, a missing isolation trench, an oversized optical opening, a metal bridge across the shunt and a shorted comb. It leaves all original streams unchanged.

The Windows interpreter in a virtual environment is `.venv/Scripts/python.exe`. To check the member digests on Linux, run `sha256sum -c SHA256SUMS` in the extracted directory. The generator fixes metadata dates for reproducibility. Compression and numerical libraries may differ across platforms. Compare member digests before attributing a change to the geometry.

## Inputs and unresolved engineering

[Huang et al. (2021)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8364924/) inform the junction geometry and tapered trench dimensions. [Shin et al. (2025)](https://doi.org/10.1088/1741-2552/ae0522) inform the resistive film assumption. [Butt et al. (2024)](https://doi.org/10.1088/1741-2552/ad2a37) describe electrodeposited three-dimensional interfaces. The independent local rings, layout error budget and S28 routing exercise are assumptions of this study. The papers do not validate their integration.

The die drawings omit buried junction masks, isolation-liner coverage, film stacks and routing, ohmic windows, contact chains, full interconnect, sacrificial seed removal, film undercut, depth profiles, passivation overlap, process bias, packaging and foundry rules. A confirmed electrical netlist, optical transmission, wafer measurements, stress testing, lifetime data and independent biological validation would be required before inferring device performance.
