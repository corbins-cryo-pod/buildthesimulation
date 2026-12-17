# Retinal stimulation | Methods and checks

**What can a given contact reach?** This model maps light or applied current to extracellular potential, its spatial gradient and the passive polarization of individual neurons in a generated human retinal segment. The same contact can depolarize one part of a cell and hyperpolarize another. The model distinguishes electrical drive at a ganglion soma from drive at a bipolar cell’s synaptic outputs. The main laboratory can pass the resulting perturbations to its separate network and spike model.

The numbers below describe one computational experiment. The model has no patient-specific measurements, efficacy calibration or safety envelope. It cannot select an implant, predict a person’s percept or set clinical parameters.

[Solver](fields.js) · [Interface and units](API.md) · [Cable reduction](reduce.py) · [Field checks](verification-field.json) · [Cable checks](verification-cable.json)

## 1 | Scope and image sampling

The original 9,939-cell graph represents one generated retinal patch, centered about 1 mm temporal to the fovea. The receptor mosaic spans 270 × 160 µm. Lateral displacement of the inner retina matters. The input for this experiment is a retinally oriented image projected over the **inner** patch, centered at (310, 0) µm, with x from 175 to 445 and y from −80 to 80 µm. It is independent of the normal phototransduction calculation. A movie frame supplies an image to a single-pulse experiment.

The lesion is explicit. The model removes photoreceptor drive, omits rods, cones, Müller and pigment epithelial cells as electrical observations, and cuts neuronal arbors at the outer edge of the inner nuclear layer. Field samples remain at **4,933 neuronal somas**. Passive electrical responses are calculated for **1,718 bipolar cells and 1,448 ganglion cells**. The remaining 1,767 samples are horizontal and amacrine cells with extracellular values only. The lesion does not reproduce the rewiring, glial remodeling, spontaneous activity or progressive cell loss of a particular disease.

**Why a detailed photograph can lose its structure.** With a centered, entirely white input, this patch drives one camera-controlled epiretinal contact, one suprachoroidal contact, or 11 photovoltaic pixels including partially illuminated edges. Those 11 pixels collect the equivalent of 5.09 fully illuminated apertures. A dark image drives none. An image split into opposite bright and dark halves moves the photovoltaic drive centroid from −68.55 to +68.55 µm relative to center. Enlarging the displayed heat map adds no independent samples. An optical image can vary at individual expressing somas within this model, subject to the assumed illumination profile.

| Comparison | Device evidence | Representation here |
| --- | --- | --- |
| Epiretinal | [Argus II geometry, Fig. 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC3926652/) and [pulse description](https://pmc.ncbi.nlm.nih.gov/articles/PMC3763895/) | 200 µm diameter disk, 575 µm pitch. Center or five-site square cross. Remote return at infinity. |
| Subretinal | [PRIMA pixel structure](https://www.nature.com/articles/s41467-022-28125-x), [circuit](https://pmc.ncbi.nlm.nih.gov/articles/PMC10752425/) and [modeled disk size](https://pulse2percept.readthedocs.io/en/stable/reference/_api/pulse2percept.implants.retina.PRIMAPivotal.html) | 100 µm hexagonal pitch, 28 µm active diameter. The shared hexagonal return mesh is approximated by a per-pixel annulus with assumed inner and outer radii 46 and 50 µm. |
| Suprachoroidal | [44-channel prosthesis](https://pmc.ncbi.nlm.nih.gov/articles/PMC10043502/) | 1 mm diameter disk, nominal 1.4 mm pitch. The local seven-site comparison uses a regular triangular lattice. Paired physical returns are approximated by a remote return. |
| Optogenetic | [Human case with amber projection](https://doi.org/10.1038/s41591-021-01351-4) | 595 nm projected light, optically sensitive ganglion cells or a hypothetical bipolar target. No applied electrical field. |
| Hybrid | [Experimental evidence for combined drive](https://doi.org/10.1016/j.brs.2025.103012) | Simultaneous epiretinal pulse and 8 ms amber flash. An exploratory linear sum, with no fit to the experimental apparatus. |

For camera-controlled disks the image gain is mean linear luminance in the intersection of the disk and projected frame. For photovoltaic pixels we approximate the photosensitive region by a ring between the active and return boundaries. The denominator includes its entire area. Unilluminated area is dark. Each 1 × 1 µm image sample is uniform within its square. At aperture boundaries the solver integrates the exact overlap of each square with each circular pole. The idealized camera mapping omits proprietary preprocessing, electrode-specific thresholds and perceptual remapping. The cluster option stimulates the nearest ring around the center simultaneously, independent of the image. No mode simulates a whole prosthesis.

**PRIMA targets the surviving inner retina.** Near-infrared illumination generates electronic current at the chip. Ionic current through the tissue can polarize bipolar cells whose terminals transmit to ganglion cells through the surviving network. It can also reach other cells. The calculation does not require a working rod or cone beneath the electrode. See [experimental and computational discussion of bipolar coupling](https://pmc.ncbi.nlm.nih.gov/articles/PMC10884765/).

## 2 | Geometry and conductivities

Coordinates increase in depth from the vitreous-facing neural surface at z = 0. Layer thicknesses follow the supplied segment at its modeled eccentricity. A planar stack is laterally infinite. Each layer has scalar, purely resistive conductivity.

| Neural layer | Depth in µm | Layered A, S/m | Layered B, S/m | Uniform, S/m |
| --- | ---: | ---: | ---: | ---: |
| Nerve fiber | 0–11.1 | 0.02941 | 0.0126 | 0.100 |
| Ganglion cell | 11.1–67.8 | 0.02941 | 0.0126 | 0.100 |
| Inner plexiform | 67.8–103 | 0.09091 | 0.0571 | 0.100 |
| Inner nuclear | 103–162.1 | 0.02500 | 0.0147 | 0.100 |

- **Layered A** converts experimental resistivities of 3.4, 1.1 and 4 kΩ cm from a [2026 preprint on ex vivo degenerated rat retina](https://doi.org/10.64898/2026.10.13.756866). The values are uncertain cross-species estimates.
- **Layered B** uses the corresponding values from [a modeling study, Table 1](https://doi.org/10.3390/biomimetics11050307), which also informs the pigment barrier and choroid parameters. **Uniform** uses an inner-retina approximation from [RPSim](https://pmc.ncbi.nlm.nih.gov/articles/PMC10752425/). The conductivity multiplier applies to neural tissue and modeled debris.
- The epiretinal electrode is separated from the nerve fiber surface by a vitreous gap, normally 20 µm at 1.5 S/m. A 20 µm effective pigment epithelium and Bruch’s membrane barrier at 0.001 S/m follows the inner nuclear layer. Choroid at 0.2779 S/m forms the distal half-space.
- In the photovoltaic case, debris at an assumed 0.1 S/m fills the gap between z = 162.1 µm and the chip. Its default thickness is 40 µm, informed by [Jensen and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC13273364/). The chip backs the problem on the outer side. Vitreous is the distal half-space.
- For suprachoroidal stimulation the electrode lies beyond the same pigment barrier and an adjustable thickness of choroid, initially 300 µm. Vitreous is again the distal half-space.

## 3 | From contact to field

Let $d$ measure distance into the medium from the active plane, $r$ lateral distance from a contact, $k$ radial spatial frequency and $\sigma$ conductivity. The solver imposes contact current density on an otherwise insulating backing. It solves $\nabla\cdot(\sigma\nabla\phi)=0$ inside each layer, with continuous potential and normal current at each boundary and decay at infinity.

The normalized current spectrum of a disk of radius $a$ is $D_a(k)=2J_1(ka)/(ka)$. For a local return spanning radii $b$ to $c$, subtract $(c^2D_c-b^2D_b)/(c^2-b^2)$ from $D_a$. Thus the net source at $k=0$ is zero for a bipolar pixel. Multiply this spectrum by $\exp[-(k\epsilon)^2/2]$ to obtain $F(k)$. Assumed Gaussian edge widths $\epsilon$ are 2 µm for the epiretinal contact, 1 µm for a pixel and 8 µm for the suprachoroidal contact. Smoothing preserves integrated current while reducing edge singularities. Real electrode current density can differ from this profile.

For the normal admittance $Y=-\sigma (\partial_d \phi)/(k\phi)$ of one spatial mode, start with $Y=\sigma$ in the terminal half-space. Traverse each layer of thickness $h$ toward the source with reflection coefficient $a_r=(\sigma-Y)/(\sigma+Y)$. The updated admittance is

$$
Y_{\rm in}=\sigma\frac{1-a_r e^{-2kh}}{1+a_r e^{-2kh}}.
$$

For transfer $T(k,d)$ from the surface to a probe, multiply the normalized decaying and reflected mode factors through intervening layers. With $T(k,0)=1$, the solution for signed current $I$ is

$$
\phi(r,d)=\frac{I}{2\pi}\int_0^\infty
    \frac{F(k)T(k,d)}{Y_{\rm in}(k)}J_0(kr)\,dk,
\qquad \mathbf E=-\nabla\phi .
$$

Current is positive from the active contact into tissue. With distances in µm and current in µA, the integral yields volts. The API converts potential to mV and field to V/m. Superpose the signed potential and Cartesian vector components of the driven contacts **before** taking the field magnitude. The volume calculation ignores current produced by the cells themselves.

Composite 12-point Gauss–Legendre integration resolves each radial band through $k=6.4/\epsilon$. Deep samples drop terms above $kd=23$. The solver tabulates potential, radial derivative, normal current and its radial derivative. Bicubic Hermite interpolation gives both potential and its analytic gradient. At conductivity boundaries the field can jump. The one-sided value is taken into the next layer in the direction away from the contact. A half-space extends beyond the plotted region. The finite lookup limits are listed in [API.md](API.md).

## 4 | Current generation

Epiretinal and suprachoroidal contacts are ideal current sources. They generate a cathodic rectangular phase followed immediately by an anodic phase with equal duration and magnitude. The single-contact examples start at −6 µA for 0.45 ms and −65 µA for 0.5 ms, respectively. Their first-phase charges are −2.7 and −32.5 nC. These amplitudes were selected for legible small-signal responses in this particular model. The calculation omits voltage compliance, interface impedance and any safety logic.

### A light-driven pixel

The 880 nm example uses a 9.8 ms pulse at a nominal projected 3 mW/mm², drawing on [reported PRIMA stimulation](https://pmc.ncbi.nlm.nih.gov/articles/PMC13273364/). It starts from zero stored charge and applies the [anodic phase first](https://pmc.ncbi.nlm.nih.gov/articles/PMC10411866/). It does not include periodic buildup over a pulse train.

1. Two series photodiodes are represented by a photocurrent source with an assumed illuminated area of 1,800 µm² per diode, responsivity [0.5 A/W](https://pmc.ncbi.nlm.nih.gov/articles/PMC10884765/) and an idealized joint forward-voltage clamp of 800 mV. Equal illumination is assumed. In series the generated currents do not add. The nominal source current is 2.70 µA.
2. The source, clamp and 720 kΩ shunt resistance $R_s$ are in parallel with a series path through active electrode capacitance $C_a$, tissue resistance $R_e$ and return capacitance $C_r$. Electrode capacitance uses 6 mF/cm² times geometric area, following [RPSim](https://pmc.ncbi.nlm.nih.gov/articles/PMC10752425/). The series capacitance $C=C_a C_r/(C_a+C_r)$ is 24.46 nF.
3. The model calculates spreading resistance from current-weighted surface potential. With distances here converted to meters, $R_e=(2\pi)^{-1}\int F(k)^2/Y_{\rm in}(k)\,dk$ in ohms. This incorporates the layer stack and both poles of one pixel. The electrical field from other pixels adds in tissue. The circuit omits inter-pixel impedances and current redistribution through the actual mesh.
4. Before clamping, electrode current starts at $I_{\rm ph}R_s/(R_s+R_e)$ and decays with $\tau=(R_s+R_e)C$. Once terminal voltage $I R_e+Q/C$ reaches the clamp, current decays with $\tau_f=R_e C$. Immediate clamping limits the initial current to $V_{\rm clamp}/R_e$. At light offset, discharge starts at $-Q/\tau$ and decays with $\tau$. The limiting integrated current over the entire pulse and tail is zero.

For the nominal medium, $R_e=186.13$ kΩ, $\tau=22.16$ ms and $\tau_f=4.55$ ms. Active current starts at +2.145 µA. The clamp engages at 6.656 ms, with +15.94 nC delivered by the end of illumination. The 143 ms display window includes just over six recovery time constants. Less than 0.25% of the first-phase charge remains. A restored zero net charge does not establish electrode safety.

For a spatial image the nominal waveform is solved once and multiplied by each aperture gain. This preserves the input pattern and local current balance. It approximates all pixels with the same relative clipping and discharge history. A more faithful array calculation would solve the measured current–voltage relations at each illumination level with the shared mesh, electrode capacitances, charge history and mutual coupling.

## 5 | From voltage outside a cell to voltage across its membrane

A uniform shift of extracellular potential drives no current inside a sealed passive tree. Spatial differences along conducting branches are what matter here. The browser evaluates a reduced representation of the following calculation.

**Anatomy.** The reduction starts with 542,805 tapered segments in the bipolar and ganglion populations. Node keys combine the original cell ID and packed 3-D coordinate, quantized at 0.01 µm. Radii have 0.001 µm resolution. Connections are checked against their parent endpoints. Segments crossing z = 162.1 µm are trimmed and more distal branches removed, leaving **503,498 segments plus 3,166 roots**. Sealed tips include the modeled axon cuts at x = −132 µm. The finite truncation can change a cell's response.

**Passive properties.** Each segment of length $\ell$ and radii $r_0,r_1$ has axial conductance $\pi r_0r_1/(\rho_i\ell)$ in consistent units. Half its lateral frustum area is assigned to each endpoint. An ellipsoid surface approximation with exponent 1.6075 adds soma area. Intracellular resistivity of 150 Ω cm and specific capacitance of 1 µF/cm² are assumptions informed by [compartmental electrical stimulation models](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948023/). Axial taper and position are resolved. Soma interiors, branch overlaps, fine boutons and area occupied by overlapping structures are approximated.

The local leak conductance is $G_i=C_i/\tau_m$. Time constants follow the parent network model and remain uniform across each tree. The values are 128/15 ms for midget ganglion, 100/15 ms for parasol, 9.5 ms for ON bipolar, 7 ms for OFF bipolar and 14 ms for rod bipolar.

**Forcing and readout.** Let $L$ be the symmetric graph Laplacian of axial conductances, $C$ and $G$ diagonal capacitance and leak, $\phi$ extracellular voltage at all nodes and $v$ the membrane perturbation. From conservation of current,

$$
C\dot v+(G+L)v=-L\phi,\quad v(0)=0,\quad y=w^T v .
$$

The observation vector $w$ selects a ganglion soma or averages the locations of all outgoing bipolar graph rows. The largest discrepancy between an output coordinate and its matched node was 0.0084 µm or less. An edge can stand for more than one biological contact. The bipolar result is an average terminal voltage, without a calcium or vesicle-release model. The field inspection panel also reports extracellular quantities at the **soma**.

**Reduction.** For real Laplace variable $s$, set $D=sC+G$. The vector multiplying extracellular voltage for observation $y$ is

$$
h(s) = D(D+L)^{-1}w-w .
$$

[reduce.py](reduce.py) eliminates branches from tips to roots and back-solves over the full trees for DC and 15 logarithmically spaced values of $s$ from 0.055 to 750 ms⁻¹. Before compression, the largest absolute residual for a spatially constant input was $3.2\times10^{-15}$ or less. A common time basis of 16 stable real poles spans 0.0018 to 14 ms. A least-squares projection fits elementary decays over 0.005 to 100 ms while preserving DC before quantization. The first few microseconds of a step remain under-resolved.

For spatial compression the positive part $D(D+L)^{-1}w$ is pooled at DC-weighted centroids in each cell and voxel. For z < 25 µm and z > 126 µm, lateral voxels are 5 µm with respective depth steps of 4 and 3 µm. The middle region uses 13 × 13 × 6.5 µm. The subtractive bipolar output terms are stored separately. Soma terms vanish after referencing each field sample to its own soma. A total of **110,922 spatial samples** carry 16 signed square-root-encoded coefficients each. At run time, electrode potentials at these samples are projected onto the 16 poles per cell. Each pole is convolved analytically with each constant or exponential pulse segment. Responses can be evaluated in any time order.

If the table is unavailable, the application identifies a fallback. It uses a soma and an arbor pole with axial coupling determined by center distance and assumed radii 0.53 µm for ganglion and 0.39 µm for bipolar cells. Total leaks are 15 and 1 nS. The observed pole receives 49% of leak for midget, 18% for parasol and 44% for bipolar cells. This separate approximation has substantially less anatomical information. The reported cable checks below use the full installed table.

**Axonal diagnostic.** Sample the supplied ganglion axon paths at 12 µm arc-length spacing and calculate $[\phi(s+h)-2\phi(s)+\phi(s-h)]/h^2$. Report the signed value of largest magnitude in µV/µm² and its arc position. A bent trajectory contributes to the second difference. This activating-function proxy does not establish the site of spike initiation, and it is never added a second time to the cable response.

## 6 | Light-sensitive cells

For a single amber spot of 1/e² radius $a$, irradiance is multiplied by $\exp[-2r^2/a^2]$ and by an assumed depth factor $\exp[-0.002\max(z,0)]$ with lengths in µm. A cluster adds two spots at ±1.6 radii and caps the sum at the specified peak. Image mode uses projected linear luminance. There is no wavelength-dependent scattering or correction for the patient’s ocular media.

The 595 nm photon flux per cm² per second is $F=0.1 I_{\rm opt}\lambda/(hc)$ for incident irradiance in mW/mm². An effective two-state gate has

$$
k_{\rm off}=1/(15.8\ \mathrm{ms}),\quad
k_{\rm on}=k_{\rm off}\left(F/(2.2\times10^{16})\right)^{0.78},\quad
\dot p=k_{\rm on}(1-p)-k_{\rm off}p.
$$

The closing time is informed by [ChrimsonR characterization](https://pmc.ncbi.nlm.nih.gov/articles/PMC3943671/). The half-response and exponent are illustrative. The steady-state inward current scale matches **143.6 pA at 3 × 10¹⁷ photons cm⁻² s⁻¹**, one experimental anchor from [macaque ganglion cells, Fig. 1D](https://pmc.ncbi.nlm.nih.gov/articles/PMC8671818/). That study reports substantial variation across 12 cells. The model does not estimate a human dose response.

The inward-negative current proxy scales with open fraction and the expression setting, which multiplies amplitude equally across target cells. The optional bipolar comparison uses 10% of the ganglion current scale as an assumption. The light-induced voltage follows $\tau_m\dot v+v=-I_{\rm photo}/G$, with effective leaks of 15 nS for ganglion cells and 1 nS for bipolar cells. This whole-cell approximation omits local channel distribution, varying driving force, desensitization, heterogeneous transduction and feedback into the extracellular field. Hybrid mode adds this voltage to the passive electrical perturbation. Any spike threshold or network nonlinearity belongs to the subsequent laboratory simulation.

## 7 | Numerical checks and sensitivity

Two different questions matter. First, does the code solve the stated equations? Second, do those equations predict responses of a particular retina? These checks address the first question. The three conductivity scenarios illustrate why the second remains open.

### Field and waveform

[verify.cjs](verify.cjs) checks Bessel functions against independent reference values, analytic axis potentials of disks and rings in a homogeneous half-space, a two-layer image series, continuity of potential and normal current, spatial derivatives, net surface current, temporal charge, optical gating, image symmetry, population masks and hybrid superposition.

| Check | Result for bundled data |
| --- | ---: |
| Maximum relative axial field discrepancy against ideal sharp-edged disks | 0.0372% |
| Corresponding discrepancy for a disk with an annular return | 0.479% |
| Largest absolute net current error on source plane, as a fraction of one pole | 0.00000425 |
| Largest field RMS difference relative to a 1.55× refined discretization | 0.00130% |
| Largest absolute field difference at those probes | 0.0393 V/m |
| Maximum discrepancy in optical polarization versus separate forward integration | 0.000028 mV |

The ideal-axis references omit the edge blur used numerically. The refined comparison samples 2,997 radius–depth locations in the neural slab per electrical geometry at default gaps. Refinement increases the resolution of both the spatial lookup and frequency quadrature. Neither the convergence figures nor the axis checks bound the error of the biological assumptions.

### Independent volume-conductor check

The optional `--volume` check solves the same axisymmetric problem by a second method in [verify_cable.py](verify_cable.py). A finite-volume mesh uses annular cells, with faces on each layer boundary and conductances based on the series resistance of adjacent half-cells. A remote zero-voltage wall at 1,000,000 µm approximates decay at infinity. Gaussian-blurred contact flux is integrated in real space using a noncentral chi-square cumulative distribution. This calculation uses no Bessel kernels or spectral layer transfer. It shares the source geometry, drive current and material assumptions with the browser.

Each comparison samples 572 points in the neural slab. The table gives the RMS difference in the two-component electric field divided by the RMS browser field. Smaller cells improve agreement in all three cases.

| Geometry | Coarse grid cells | Coarse difference | Fine grid cells | Fine difference |
| --- | ---: | ---: | ---: | ---: |
| Epiretinal | 33,768 | 0.0862% | 129,626 | 0.0236% |
| Photovoltaic | 38,280 | 0.205% | 146,971 | 0.0572% |
| Suprachoroidal | 42,670 | 0.109% | 164,996 | 0.0289% |

### Cable reduction

[verify_cable.py](verify_cable.py) independently assembles the full axial matrix for 25 fixed trees and diagonalizes $C^{-1/2}(L+G)C^{-1/2}$. The reference receives the browser’s field evaluated at **every original retained node**. Each eigenmode is integrated analytically against the waveform. Compared with the reduced browser calculation this tests the combined spatial pooling, temporal projection and coefficient quantization. It does not independently test the field or cell geometries.

| Single centered pulse | Cell–time samples | Relative RMS difference | Largest absolute difference |
| --- | ---: | ---: | ---: |
| Epiretinal, 20 µm | 575 | 0.334% | 0.0751 mV |
| Photovoltaic, 40 µm | 625 | 0.158% | 0.0171 mV |
| Suprachoroidal, 300 µm | 600 | 0.162% | 0.0273 mV |

Relative RMS is the Euclidean norm of the error divided by that of the full response over all sampled trees and times. Two displaced 5 µm gap experiments and two multi-contact patterns appear in [the full comparison](verification-cable.json). The largest pointwise discrepancy in those tests was 0.406 mV or less. A near-contact case reached about 93 mV in the passive equations, well outside a defensible small-signal regime. The comparison remains a mathematical stress test.

### Sensitivity to uncertain tissue assumptions

For each of 1,448 ganglion somas and 1,718 bipolar outputs, compute the largest sampled absolute polarization over a pulse and recovery. The table gives the **95th percentile across cells** for this quantity in mV, before network processing and its numerical guard. Each pair gives **ganglion / bipolar**. Apart from conductivity, each device uses the same settings across columns.

| Default pulse | Layered A | Layered B | Uniform |
| --- | ---: | ---: | ---: |
| Epiretinal | 5.99 / 4.90 | 7.78 / 5.70 | 4.21 / 4.62 |
| Photovoltaic | 0.374 / 6.00 | 0.492 / 6.70 | 0.276 / 3.55 |
| Suprachoroidal | 4.78 / 9.65 | 9.28 / 14.33 | 2.15 / 4.11 |

At fixed Layered A conductivity, increasing the photovoltaic gap from 10 to 80 µm lowers the bipolar value from 22.69 to 1.76 mV. Increasing the epiretinal gap from 5 to 100 µm lowers the ganglion value from 17.69 to 1.19 mV. The highest values should be treated cautiously because channels, active currents and nonlinear feedback are absent. The examples use different source powers, areas and durations. They do not rank devices or estimate how many cells fire.

At the default settings one photovoltaic target exceeds the downstream model’s ±12 mV perturbation guard. The other four default cases have no such excursion at the checked times. At extreme slider combinations the linear equations can even produce shifts above 1,000 mV. These are clear model failures outside the small-signal regime. A spike count after the guard should always be interpreted alongside the unclipped trace. See [raw field, residual and sensitivity values](verification-field.json).

## 8 | What would improve the model?

| Current source of uncertainty | Most informative next measurement or test |
| --- | --- |
| Flat layers, uncertain resistivity, no fiber anisotropy | Registered OCT and implant localization, a measured impedance spectrum and a 3-D anisotropic volume-conductor comparison. |
| Uniform contact current and simplified returns | Electrode-specific current density, encapsulation and edge geometry, actual returns and neighboring contact impedances. |
| Approximate photoelectric circuit | Measured I–V curves across light levels, double-layer impedance, pulse history and shared return currents. |
| Geometric lesion and reused trees | Disease-stage histology, cell-type counts and independently traced neurites and axon initial segments from the modeled retinal location. |
| Linear passive cables and sealed ends | Extended axon trajectories, active membrane channels, presynaptic calcium and release dynamics, recording-based thresholds and latency distributions. |
| Optical gate and hybrid sum | Measured local light fields, heterogeneous expression, dark recovery and paired optical–electrical recordings across relative timing. |
| Small image patch, single-pulse presentation | Larger tessellated target regions with calibrated camera and projector optics, eye movement, repeated stimulation and adaptation. |
| Downstream percept and cortex | Independently measured ganglion output, pathway-specific transmission, cortical responses and held-out behavioral data. A retinotopic display alone cannot validate a percept. |

## 9 | Provenance and reproduction

The input graph uses seed 171224 and 34,502 directed connection rows. Generated instances reuse transformed and reconnected tracing templates. Ganglion branches derive from digitized projections in [Dacey 1993](https://doi.org/10.1523/JNEUROSCI.13-12-05334.1993), including six midget examples and one rescaled parasol example. Cone bipolar terminal branching uses human recoverin-positive cells NMO_53302–53306. Their OFF morphology also serves as an ON proxy. The wider retinal graph incorporates AII templates NMO_53277–53281. These Kántor archive data are from [NeuroMorpho.Org](https://neuromorpho.org/) (RRID SCR_002145), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Kántor et al. 2017](https://doi.org/10.1007/s00429-016-1360-4), [Kántor et al. 2016](https://doi.org/10.1007/s00441-016-2376-z) and [Tecuatl et al. 2024](https://doi.org/10.1096/fba.2024-00048). The reduction trims supplied trees, adds assumed electrical parameters and produces new transfer coefficients. The source reconstructions remain unchanged.

Run these commands in the directory containing `fields.js`. Set `DATA` to the directory containing the deployed `manifest.json` and its numbered data chunks. The original Vision Pathways Kit `vision/models` directory works too when its adjacent `vision/relay/axons.json` file is present. Both input routes produced identical coefficients in this build.

```sh
DATA=../data
export OPENBLAS_NUM_THREADS=1

# Recreate the cable reduction in a separate file.
python reduce.py "$DATA" --out reconstructed.bin
sha256sum reconstructed.bin

# Exercise the browser implementation and compare against full passive trees.
node verify.cjs "$DATA" --refine --volume --sensitivity --out field-check.json
python verify_cable.py "$DATA" --json cable-check.json
```

The verification scripts read `table.bin`, or automatically join the deployed `table.bin.0` through `table.bin.4` byte ranges if the unsplit file is absent. If starting from the kit without a published table, generate it directly with `python reduce.py "$DATA" --out table.bin`. The tested environment used Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, zlib 1.4 and Node 24.24.0. Compression and last-bit rounding can vary by platform.

The downloadable object is a single 2,965,248-byte gzip member. Its SHA-256 is `3ff50636e0b46ed572d66ff50276bfeb8caa09dc70e0d0ed60b0c7c4690e808a`. After decompression, each of 20 unsigned 16-bit fields is stored as a low-byte plane followed by a high-byte plane over 110,922 sites. The fields contain graph ID, three coordinates and 16 signed coefficients. Coordinates are stored in 0.01 µm increments after adding (152, 240, 42) µm. For signed integer $q$ a coefficient decodes to $q|q|/16383^2$. The reconstructed **row-major little-endian** uint16 table has SHA-256 `9c09c500c29fa0ebd90ec8412406d104f3b1a38dde1fd50b56588d28c42ff903`.
