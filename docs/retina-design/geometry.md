# Geometry and alignment checks

The [interactive chip](https://buildthesimulation.com/simulations/retinal-implant/design/#device) supports a full die, a 19-site sample, an orthographic plan, a cut pixel and the interface with inner retina. **Drawing** exports a dimensioned SVG. **Measure** gives Euclidean distance between the two picked 3D points. Measuring automatically closes a separated stack. **Keep scale** preserves the projection scale through a design change. **Fit** restores the framing.

## Dimensions

Micrometres are the world unit in every view. Layout coordinates map to Three.js as (x, z, −y). The photosensitive region extends from disk radius + 1 µm to return inner radius − 1 µm. The contact faces are at z = h and z = 0. The inner nuclear layer begins at z = D. The 30 µm silicon body excludes the mirror, buried oxide and front films. Front-film and dopant shapes illustrate a proposed stack. Lead routing, isolation integrity, shunt shadow, individual cell morphology and package mechanics need independent evidence.

The specimen reconstructs the same lattice positions and order as the video sampler. Full-die rendering changes circular tessellation as the user zooms. The numerical model and the exported SVG use mathematical circles. Display colors separate materials and layer envelopes. They do not predict reflectance or tissue response.

## A separate geometric stress test

Open **What if the two surfaces tilt?** to vary three hypothetical errors. D stays fixed at the origin. The angle θ is the relative inclination of two otherwise rigid planes. The azimuth φ points uphill. Height error b is common to the pillars. The flat designs have b = 0. All three values are design perturbations. No patient distribution is fitted.

For each site center, define u = x cos φ + y sin φ. The local spacing is D + u tan θ. The lowest disk-rim clearance is D + (u − r) tan θ − h − b. The lowest ring-rim clearance is D + (u − rₒ) tan θ for outer radius rₒ. Each clearance is measured along the column axis. A nonpositive value means the assumed planes already intersect the corresponding contact. The angle of first intersection follows by setting either expression to zero at the smallest u.

A center spacing below 37 µm or above 70 µm is separately outside the simulated envelope. Sites can meet both conditions. **Site CSV** exports one row per photodiode including both flags. Changing the tilt controls leaves every field solution and ranking unchanged. Intermediate center spacings are geometric estimates only.

For S28 with nominal height, azimuth 45° and relative tilt 0.5° the results are as follows.

| Central spacing (µm) | Minimum axial clearance (µm) | Sites with an intersecting contact | Center spacings outside 37–70 µm | First intersection (degrees) |
|---:|---:|---:|---:|---:|
| 37 | −9.43 | 1,763 | 2,560 | 0.0875 |
| 47 | 0.57 | 0 | 44 | 0.5249 |
| 57 | 10.57 | 0 | 0 | 0.9622 |
| 70 | 23.57 | 0 | 2,560 | 1.5305 |

This test deliberately omits contact at the inactive edge, tissue motion, elasticity, pressure and curvature. The contact angles are mathematical intersections under the imposed assumptions. They cannot establish surgical tolerances. A [longitudinal human PRIMA study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9684097/) reported a mean separation of 45 ± 5 µm at three months without a significant inner–outer sector difference. Spatially registered OCT and measured three-dimensional surfaces would be needed to estimate actual separation.

## Reproduction

After installing the locked project dependencies, run `node docs/retina-design/check-cad.mjs`. The script checks every coordinate and its order against the camera sampler, validates 91 geometry states, measures the area of rendered contact and aperture triangles, and evaluates 3,080 inclination cases. It compares the support calculation with independent angular samples of the disk and return rims. The numerical checks test implementation consistency only.
