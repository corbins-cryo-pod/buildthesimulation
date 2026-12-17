# Electric fields in the implant comparison

[Designs](../spec.json) · [Finite-volume solver](__init__.py) · [Numerical checks](verification.json) · [Conductivity tests](profiles.csv) · [Interface charging](charging.csv) · [Uniform illumination](periodic.csv) · [Grating transfer](bloch.csv) · [Finalist comparison](contest.csv)

The first question is how far a single pixel's current reaches. The second is whether hundreds of nearby pixels change that answer. The website uses the isolated-pair solution for speed. These tests quantify the error that approximation can introduce.

![Four cross sections show equal-current potentials, directions and transfer versus contact separation. The P40 and S28 pillar tips bring current closer to the inner nuclear layer than flat contacts.](fields.png)

**Current normalization matters.** At a 47 µm gap, raising the F40 disk 35 µm while retaining the same electrode radii changes the central vertical voltage drop from 3.22 to 89.45 mV per µA. For the smaller S28 geometry, that transfer ranges from 548.54 at a gap of 37 µm to 14.35 mV per µA at 70 µm. A photovoltaic pixel supplies a changing current subject to its own light collection and electrical load. The unit-current maps cannot establish which device would deliver better vision.

## Reading one result

Start Python in the directory containing [spec.json](../spec.json).

```python
from pathlib import Path
import json
import numpy as np
from conductor import Kernel

d = next(r for r in json.loads(Path("spec.json").read_text())["designs"] if r["id"]=="S28")
K = Kernel(d,47)
r = np.arange(0.,101.)
v,er,ez = K.grid(r,[47.,117.,203.5])
drop = v[0]-v[1]
print(K.access,drop[0],v[2,0])
```

The results are approximately 605 kΩ across the disk and its return, 85.28 mV/µA of on-axis vertical drop, and 0.080 mV/µA at a probe in the nerve fiber layer. The last value uses the distant electrical reference. Axon excitation requires spatial variation along an actual axon and membrane dynamics. A single potential cannot supply that information.

- All positions are in µm. Height $z$ increases from the chip toward the vitreous. Gap $D$ is measured from the base plane to the inner nuclear layer (INL). The remaining separation from an elevated tip is $D-h$. The local cell model has the opposite axis, so $z=D+162.1-z_{cell}$.
- `K.potential(r,z)` returns mV per µA. `K.field(r,z)` returns signed radial and axial components in V/m per µA. Both broadcast arrays. `K.grid(r,z)` has one row per height. Rotate every radial vector into Cartesian coordinates before summing over contacts. Signed currents scale each contribution.
- The study measures $\Delta V=\phi(r,D)-\phi(r,D+70)$ across a vertical span that covers the INL and reaches into the inner plexiform layer (IPL). It samples the nerve fiber layer (NFL) at $D+156.5$. The vertical drop is an extracellular proxy. A membrane model and the cell's orientation are needed for polarization.
- A solid shaft excludes electrolyte at $r<a$ and $z<h$. The table fills its interior only to allow rectangular interpolation. Hide these samples in a section and discard them in tissue calculations. At a material boundary the plotted normal field uses conductivity on the side facing the vitreous.

## Model and evidence

The conductive domain is locally planar, isotropic within each stratum and independent of frequency. The model uses the neural thicknesses of the Vision Laboratory segment. In order from the chip toward the vitreous the layers are as follows.

| Layer | Thickness (µm) | Main conductivity (S/m) | Alternative (S/m) |
| --- | ---: | ---: | ---: |
| Debris | 37, 47, 57, 70 | 0.1 | 0.1 |
| INL | 59.1 | 0.02500 | 0.0147 |
| IPL | 35.2 | 0.09091 | 0.0571 |
| Ganglion cell | 56.7 | 0.02941 | 0.0126 |
| NFL | 11.1 | 0.02941 | 0.0126 |
| Vitreous | Distant boundary | 1.5 | 1.5 |

The main neural profile converts the reported 4, 1.1 and 3.4 kΩ·cm resistivities in [degenerating rat retina, preprint](https://doi.org/10.64898/2026.10.13.756866). Cross-species transfer and remodeling introduce large uncertainty. The alternative changes only neural conductivities using [Table 1 of an epiretinal simulation](https://doi.org/10.3390/biomimetics11050307). A uniform-retina sensitivity test sets all neural layers to 0.1 S/m. The debris and vitreous values are assumptions informed by [a scaffold study](https://pmc.ncbi.nlm.nih.gov/articles/PMC13692178/) and [published volume-conductor modeling](https://doi.org/10.1038/s41598-023-49580-6).

The 35 µm elevation and three primary gaps follow the range studied by [Jensen et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC13273364/). The 70 µm case stresses loss of proximity. Our independent annular returns, pixel shapes, layers, photodiode parameters and objective differ from the published implant simulations. The additive calculation draws on the elementary-field approach described in [RPSim](https://pmc.ncbi.nlm.nih.gov/articles/PMC10752425/).

At 47 µm the S28 on-axis transfer is 85.28 mV/µA with the main profile, 93.34 with the alternative and 52.01 with a uniform neural medium. Replacing the solid column with a current sheet immersed on both sides gives 63.89. These changes exceed the numerical differences between discretizations.

## Isolated-pair calculation

The [primary implementation](__init__.py) solves the three-dimensional conduction equation in axisymmetric coordinates. The contact emits +1 µA through a uniform disk at height $h$. The annular sink draws the same current at $z=0$. The remaining base and cylindrical wall are insulating. Distant radial and axial faces are at zero potential 7.4 mm from the axis and base respectively. Inside homogeneous material,

$$
\nabla\cdot(\sigma\nabla\phi)=0,\qquad \mathbf J=-\sigma\nabla\phi .
$$

Each control volume spans a full circle. The radial conductance across a face is $2\pi r\,\sigma\,\Delta z/\Delta r$. The axial conductance is $\pi(r_+^2-r_-^2)\sigma/\Delta z$. The mesh resolves every material interface and electrode boundary explicitly. Neighboring material contributions on a shared face add in parallel. Prescribed flux weights use the exact annular area clipped to each contact. The field is piecewise interpolated from nodal gradients, with normal current interpolated through material boundaries.

For disk and ring with normalized area weights $w_a,w_r$, the discrete source is $w=w_a-w_r$. The access resistance is the signed mean voltage difference divided by unit current. The power check equates $I^2R$ to the sum of conductance times squared potential difference over all edges. The Python method `K.mutual(s)` samples the same field through another identical pair at lateral separation $s$, using radial Gaussian quadrature in squared radius and angular midpoint integration. It returns a voltage-per-current transfer in kΩ. This projection does not account for obstruction by the receiving pillar.

### Accuracy of the numerical solution

[Verification](verify.py) covers all 28 combinations of design and spacing, with 92,126 to 153,180 active nodes at full resolution. The field comparison uses 22 radii from 0 to 450 µm at the three probe heights. Each error below is the largest ratio of the root mean square discrepancy to the root mean square reference over tested cases, expressed as a percentage. Access uses scalar relative error.

| Comparison | Cases | Access | Vertical drop | NFL potential | Field vector |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main mesh against 1.35× finer spacing factor | 28 | 0.146% | 0.087% | 0.028% | 0.112% |
| Fast geometry screen against full mesh | 28 | 1.436% | 0.869% | 0.288% | 1.238% |
| Double the outer boundary distance | 28 | <0.001% | 0.001% | 0.0014% | 0.0012% |
| Independent triangular finite elements | 9 | 0.364% | 0.236% | 0.106% | — |
| Layered Fourier–Bessel integral | 13 | — | 0.023% | 0.014% | 0.075% |

The [independent checks](reference.py) compare the field with other solutions.

1. A flat electrode on a uniform half-space admits an on-axis expression. For disk radius $a$ and ring radii $b,c$, integrate each surface source against the half-space point solution. With positive height and µm/µA units the result in volts per µA is

$$
\frac{1}{\pi\sigma}
\left[\frac{\sqrt{a^2+z^2}-z}{a^2}-
\frac{\sqrt{c^2+z^2}-\sqrt{b^2+z^2}}{c^2-b^2}\right].
$$

2. The analytic checks for the two flat geometries yield at most 0.070% potential error and 0.059% axial field error. A separate layered Fourier–Bessel integral treats the flat electrodes and elevated, permeable disks. The elevated comparison deliberately removes the solid pillar from both solvers for this test.
3. A triangular, continuous piecewise-linear Galerkin calculation uses an independently generated, perturbed mesh, a larger far boundary and exact line loading weighted by radius. It retains the solid pillar. The nine checks include every nominal design, P20 at 37 µm and F100 at 70 µm.
4. Discrete current and energy checks on the main solutions give a worst relative system residual of $1.90\times10^{-13}$ and energy discrepancy of $2.74\times10^{-14}$. Net injected current differs from zero by at most $2.23\times10^{-16}$ µA.

These numerical comparisons apply at the stated probes and to area averages. Sharp metal edges can produce steep gradients. A maximum field at a corner depends on edge radius, interfacial impedance and discretization. Treating the displayed maximum as a physical damage threshold would be unjustified.

## Does the current leave the disk uniformly?

The web solver prescribes uniform flux over each pole and a single capacitor for each metal surface. An ideally conducting metal is equipotential. The electrolyte potential at the electrode can vary laterally as the interfacial capacitance charges. [charging.py](charging.py) tests this difference for one isolated pair with the same nonlinear [photodiode](../pixel/__init__.py) and the same nominal areal capacitance of 6 mF/cm². It starts from zero charge and simulates the first 9.8 ms of full illumination at 2 mW/mm² followed by 30.2 ms of recovery. This is a numerical sensitivity case.

Each contact node has its own capacitor, weighted by the integral of its boundary shape function. Let $A$ map currents at the electrode nodes to electrolyte potentials, $L$ indicate membership in a pole, $s=(1,-1)^T$ and $x$ collect interfacial voltages. For $H=A^{-1}$ and $P=(L^T H L)^{-1}$,

$$
w=HLPs,\qquad Q=H-HLPL^T H,
$$

$$
U=(s^TPs)I+w^Tx,\qquad i=wI-Qx,\qquad C\dot x=i .
$$

Here $U$ is the terminal voltage, $I$ is total pixel current and $i$ contains all nodal currents. At each step the pixel circuit uses the instantaneous effective resistance $s^TPs$ and stored voltage $w^Tx$. The calculation retains the tip, annulus and insulating wall of the same mesh in both tests.

[Results](charging.csv) show why a single time sample can mislead. At 47 µm the S28 model on the finer triangular mesh gives a 10.08 mV on-axis drop at onset with uniform current and 9.38 mV after allowing redistribution. The averages over the flash are 6.45 and 6.43 mV. At 37 µm gap, onset changes from 62.24 to 42.34 mV. The average changes from 40.45 to 39.93 mV. The edge current is more concentrated initially. The active normalized second radial moment is about 0.50 under uniform current, rising to 0.81 at onset for S28 at 37 µm. Charge integrated over the flash gives a moment of 0.51. Nodes at an ideal edge have mesh-dependent extrema.

The CSV uses kΩ for resistance, µA for currents, nC for integrated charge, mV for voltage drops and mC/cm² for charge densities. The recovery fraction is residual active charge at the next frame divided by active charge at the end of illumination. These estimates omit Faradaic branches, coating nonuniformity, nonlinear interface capacitance and time-dependent changes to tissue.

## What changes when surrounding pillars are present?

An isolated-pixel field can be translated and summed exactly when all sources share an identical conductive domain. The sum neglects the additional insulating volumes introduced by the other pillars. Two separate tests place all pillars in a periodic hexagonal array to measure this discrepancy.

### Uniform illumination

[periodic.py](periodic.py) uses mirror symmetry to reduce a hexagonal cell to a 30° wedge with zero normal current on the vertical walls. A triangular mesh resolves the full upper section and the lower annular section that excludes the shaft. Vertical propagation is analytic for each lateral finite-element mode. The insulating wall produces a natural boundary condition on the inner edge of the lower mesh. The mean potential is arbitrary and is set to zero at the tip plane.

For a lateral stiffness matrix $K$ and mass matrix $M$, solve $K U=M U\,\mathrm{diag}(k^2)$ with $U^T M U=I$. For a layer of thickness $t$ and conductivity $\sigma$ with normalized load admittance $y$ at its far edge, define

$$
\rho=\frac{\sigma-y}{\sigma+y},\qquad
y_{in}=\sigma\frac{1-\rho e^{-2kt}}{1+\rho e^{-2kt}}.
$$

The vitreous half-space terminates the recurrence. The upper admittance of each lateral mode is $k y_{in}$. The lower annulus above an insulating plane contributes $k\sigma\tanh(kh)$. Its prescribed return current reaches the seam with factor $\mathrm{sech}(kh)$. Both fluxes are assembled at the shared height, maintaining potential continuity and applying the tip source. Electrode voltages are evaluated by integrating over the disk and annulus.

[Uniform-current results](periodic.csv) compare three loads at a gap of 47 µm. The second includes projected mutual terms from 5,815 sites within 40 pitches. The third uses the entire periodic array with all shafts. Each value is the terminal voltage per µA when every pair carries the same current.

| Design | Isolated pair (kΩ) | Additive pair fields (kΩ) | All pillars (kΩ) |
| --- | ---: | ---: | ---: |
| F100 | 190 | 198 | 198 |
| F40 | 368 | 382 | 383 |
| P60 | 282 | 338 | 347 |
| P40 | 411 | 556 | 580 |
| P30 | 537 | 822 | 874 |
| P20 | 779 | 1,505 | 1,655 |
| S28 | 605 | 921 | 979 |

The additional S28 load is 61.8% relative to an isolated pair and 6.2% relative to the projected sum. The P20 load more than doubles relative to an isolated pair. This changes both photocurrent and the spatial response. It does not imply an equivalent percentage change in neuronal activity.

The ripple columns measure the central vertical drop minus the same drop halfway to the next pixel, in mV/µA. For patterns that are nearly uniform, the ripple approaches zero. In that regime even the sign can change because of finite truncation, cancellation and interpolation. The final CSV column normalizes the difference by the isolated on-axis drop to avoid dividing by a near-zero ripple. At the nominal gap, increasing the upper wedge mesh from 424 to 885 nodes changes load and ripple by at most 0.12% across the seven designs.

### Patterned illumination

[bloch.py](bloch.py) models the full hexagonal cell using a Bloch boundary condition. For a translation $R$ and grating vector $q$, the voltage satisfies $\phi(x+R,z)=e^{i q\cdot R}\phi(x,z)$. Opposing nodes of the hexagon share degrees of freedom through this phase factor. The real and imaginary parts represent cosine and sine modulation of current. Multiplying every nodal basis vector at the boundary by its phase and using a Hermitian transpose yields the complex stiffness and mass matrices. Vertical propagation uses the same layer physics as above. Only the decaying solutions in the vitreous survive.

[Grating data](bloch.csv) compare direct 3D periodic solutions against sums of radial fields. The sums include lattice sites within 830 µm and 289 evaluation points in a fundamental parallelogram. The periodic mesh integrates the complex target wave against the voltage over a hexagon. Each row represents a grating **current** of unit modulation amplitude. The comparison isolates conductor physics from optical collection and photodiode response.

| Column | Meaning |
| --- | --- |
| `sum_*` | Superposition of individual fields |
| `bloch_*` | Three-dimensional periodic conductor including neighboring shafts |
| `load` | Real part of the circuit transfer impedance in kΩ |
| `gain` and `phase` | In-phase and quadrature parts of the projected vertical drop in mV/µA. The quadrature column gives a voltage coefficient. |
| `rms` | Square root of the spatial mean of the squared magnitude of the complex vertical drop in mV/µA |
| `nfl` | In-phase component projected at the NFL probe plane in mV/µA |
| `bloch_nodes` | Independent horizontal unknowns in the upper section. Vertical propagation is continuous. |

At 47 µm, over the 12 S28 period–orientation combinations, the normalized RMS discrepancy of the summed approach is 1.57% in projected gain and 3.76% in electrical load, relative to the 630-node periodic solution. The flat F40 gain discrepancy is 0.71%. These comparisons also contain numerical differences from mesh resolution, the integration rule and the finite radius of the sum. Increasing the S28 mesh from 630 to 1,080 nodes changed projected gain by at most 0.22% for the two endpoint gratings tested at each of the four gaps.

The NFL signal can be extremely small for fine gratings. At 96 µm period, nominal spacing and 0°, S28 gives 0.00122 mV/µA by summation and 0.00104 mV/µA by the periodic model. Small absolute errors can therefore be large fractional errors in off-target estimates. These values cannot bound axon recruitment.

### Repeating the comparison of S28 and P30

[contest.py](contest.py) uses the periodic geometry for the two closest scores. Its independent calculation includes all neighboring shafts and circuit coupling. Each horizontal mode supplies a different load to the [phase-dependent circuit calculation](../pixel/grating.py). The uniform mode uses the high-resolution wedge. The other modes use a full hexagonal Bloch mesh. An exact reciprocal-lattice spatial harmonic that gives all pixels the same phase uses the uniform circuit load.

The code solves all four vertical separations on the same horizontal basis. The upper-mode amplitudes give the area-integrated squared voltage through orthogonality in the finite-element mass matrix. The fundamental voltage is integrated against the target spatial sinusoid by degree-five triangular quadrature. As in the primary test, the score penalizes residual spatial ripple under uniform current. It includes a model voltage floor of 1 mV. The 70 µm case remains outside the ranking.

| Fully coupled periodic result | S28 | P30 |
| --- | ---: | ---: |
| Score with 37 µm gap | 0.4453 | 0.4067 |
| Score with 47 µm gap | 0.8534 | 0.8981 |
| Score with 57 µm gap | 0.7280 | 0.8177 |
| Mean of the three | 0.6756 | 0.7075 |
| Half mean plus half minimum | **0.5604** | **0.5571** |
| Separate 70 µm stress test | 0.5307 | 0.6357 |

**The answer depends on the objective.** S28 leads by 0.0033 when the lowest score receives extra weight. P30 leads on mean performance, at the nominal spacing, and under the 70 µm stress. An experiment that excludes very close approaches should revisit the shortlist. The exercise gives a reason to fabricate paired test coupons. It provides no clinical efficacy estimate.

For [the 630-node calculation](contest.csv), the 40 equally spaced translations of each sinusoid sample the optical pattern's phase, separate from the video frame rate. A Fourier expansion of the nonlinear mean current retains nine spatial harmonics in the score. Reducing to 12 phases and five harmonics changed either robust score by less than one millionth in this experiment. The [300-node calculation](contest-coarse.csv) changes either score by less than 0.00011 at 12 phases. A further [1,080-node check](contest-fine.csv) gives 0.56034 for S28 and 0.55702 for P30, changing each robust score by less than 0.00009 relative to the 630-node result. Agreement across these tests constrains numerical error within the model. The anatomical and material uncertainties are larger.

### Boundaries of interpretation

- The periodic calculations model a repeating array interior. Edges, missing pixels, curvature, nonuniform spacing, nonuniform debris and floating conductive structures break this symmetry.
- The distributed-electrode check is separate from the array calculation. The latter retains uniform imposed flux on each individual pole and the lumped interfacial capacitance. The electrode mesh approximates circular rims by polygon segments.
- Neither solver captures anisotropic fibers, tissue compression, glial seals, subretinal fluid pockets, edge rounding or chronic drift. The underlying response of cells in human degeneration is uncertain.
- For physical testing, map thickness and local impedance, measure terminal currents in darkness and structured light, image electrode geometry and compare immersed-probe potentials away from edges. Distinguish a match to the terminal current from a match to the local field. Validate neural activity against separate recordings before interpreting a map as spatial vision.

## Reproduction

Run in the parent directory with Python, NumPy and SciPy. The optional figure uses Matplotlib. The [machine-readable record](verification.json) includes the tested versions, geometry, probe radii and unrounded case diagnostics. Allow several minutes for the larger checks. Restrict BLAS threads to avoid oversubscription.

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
python -m unittest conductor.test_solver -v
python -m conductor.verify
python -m conductor.charging
python -m conductor.bloch
python -m conductor.contest --refine .66 --phases 12 --harmonics 5 --prefix contest-coarse
python -m conductor.contest
python -m conductor.contest --refine 1.25 --phases 12 --harmonics 5 --prefix contest-fine
python -m conductor.figure
```
