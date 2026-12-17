# What current reaches the retina?

A camera frame changes the photocurrent in each pixel. A shunt, silicon diode and two charged electrode surfaces determine how much of that current travels through the modeled tissue. The applied field depends on flash history, each contact geometry and the current in surrounding pixels.

**The leading two geometries are close.** S28 leads P30 on the original grating objective by 0.00479. Recomputing the nonlinear pulse train with neighboring loads leaves a margin of 0.00258. A 5° tilt of illumination reverses their order in a separate geometric shadow test. Testing the optical aperture and registration deserves as much attention as measuring impedance.

[Source](./__init__.py) · [Standalone ngspice circuit for S28](S28.cir) · [Pulse trains](pulse.csv) · [Independent circuit comparison](spice.csv) · [Parameter sweeps](sensitivity.csv) · [Optical stress tests](stress.csv) · [Numerical checks](verification.json)

The results describe a proposal for device research. This study includes no tests on physical samples, retinal preparations or patients. Charge and voltage figures alone cannot establish electrochemical, thermal, optical or clinical safety. The analysis has no patient-calibrated perceptual threshold.

## A pixel under repeated illumination

All designs use a single silicon diode, an individually isolated annular return and a local shunt. The flat 100 µm control has a different circuit and return geometry from clinical PRIMA. Equal irradiance on the chip produces unequal photocurrent because light-collecting area varies.

At 47 µm chip-to-INL separation, 2 mW/mm² during the 9.8 ms flash and 25 frames per second, the following values apply to one fully illuminated pixel with independent electrical loading.

| Geometry | Aperture µm² | Photocurrent nA | First phase mean nA | Repeating mean nA | Mean during first nominally black flash after train, nA |
| --- | ---: | ---: | ---: | ---: | ---: |
| F100 | 5375.3 | 5482.8 | 1421.8 | 1098.9 | −134.0 |
| F40 | 603.2 | 615.2 | 231.5 | 229.2 | −2.3 |
| P60 | 1743.6 | 1778.5 | 545.4 | 535.4 | −8.1 |
| P40 | 603.2 | 615.2 | 228.0 | 225.4 | −2.6 |
| P30 | 247.4 | 252.3 | 114.6 | 112.4 | −2.2 |
| P20 | 34.6 | 35.2 | 18.3 | 17.8 | −0.5 |
| S28 | 141.4 | 144.2 | 75.6 | 73.2 | −2.4 |

For S28, the initial current starts at +118.23 nA. The first flash transfers 0.7410 nC to the tissue model. At light offset, current reverses to −73.43 nA. Voltage remaining across the electrode interfaces at the next flash is 12.39 mV. The model carries this state forward at every aperture. Resetting the electrode after every frame would systematically overstate the response of the large flat control.

Once the S28 waveforms repeat, each bright flash adds 0.7174 nC and each dark interval removes 0.7174 nC. The 277.48 mV maximum diode voltage includes the electrolyte drop. The modeled active and return polarization extrema are +160.29 mV and −91.07 mV relative to their assumed equilibrium. These potentials lack a reference-electrode calibration. A physical test would need separate measurements against a known reference, including local current crowding, leakage and irreversible reactions.

For that repeating frame, 2,771 pJ crosses the open optical aperture and the ideal source supplies 276.07 pJ to the equivalent circuit. The shunt dissipates 224.55 pJ, the tissue resistance 51.30 pJ and the diode branch 0.22 pJ. The energy change of the ideal electrode capacitors vanishes over a period. Reflected light, absorption in inactive areas and heat conduction require separate optical and thermal models.

## Equations, units and empirical inputs

Lengths are in µm, time in ms, voltages in mV, resistance in kΩ, current in µA and capacitance in nF. Positive current flows into the medium through the center disk and leaves through its own annulus. The [volume conductor](../conductor/) gives the drive-point resistance $R_e$ from the current-weighted voltage difference for a unit source.

For active radius $a$, return radii $b,c$, optical guard $g$, and aperture-averaged irradiance $E$ in mW/mm²,

$$
A = \pi[(b-g)^2-(a+g)^2], \qquad J = 10^{-3} A E S .
$$

Nominal responsivity $S=0.51$ A/W, ideality factor $n=1.5$ and saturation current $I_s=0.3$ pA come from [Huang et al., sections 3.1–3.2](https://pmc.ncbi.nlm.nih.gov/articles/PMC8364924/). Transferring that fitted diode to every aperture, holding $I_s$ constant with area and using an assumed 310 K leave process and temperature uncertainty. The same work found substantial size dependence of measured SIROF capacitance.

A fixed specific capacitance of 6 mF/cm² gives $C_a=0.06\pi a^2$ and $C_r=0.06\pi(c^2-b^2)$. Their series capacitance is $C=C_a C_r/(C_a+C_r)$. [Chen et al., RPSim](https://doi.org/10.1088/1741-2552/ac8ed8) use this areal approximation for sputtered iridium oxide and describe the importance of inter-electrode resistance. Its use here ignores voltage, impedance dispersion, electrode roughness, electrolyte changes and pseudocapacitive chemistry.

[Shin et al., figure 6 and associated design targets](https://web.stanford.edu/~palanker/publications/Shunt_resistors_JNE_2025.pdf#page=6) motivate shunts of 3900, 1800 and 900 kΩ at 20, 30 and 40 µm. P60 borrows the 500 kΩ target for 55 µm. F100 borrows the 720 kΩ shunt described by Chen et al. S28 uses the selected 2755 kΩ design value. Fitting that shunt and its contacts inside an isolated optical pixel still needs a foundry layout review.

Write $U$ for the voltage across the diode, $V$ for stored polarization across both interfaces, $R_s$ for the shunt and $A_T=n k_B T/e$ in mV. The instantaneous current satisfies

$$
I=\frac{U-V}{R_e}, \qquad
J=I+\frac{U}{R_s}+I_s[\exp(U/A_T)-1], \qquad
\frac{dV}{dt}=\frac{1000 I}{C}.
$$

With $G=R_e^{-1}+R_s^{-1}$, $u_0=(J+V/R_e)/G$ and $z=I_s/(G A_T)$, the monotone algebraic equation has one root,

$$
U=u_0+A_T[z-\Omega(\log z+z+u_0/A_T)],
$$

where the Wright omega function satisfies $w+\log w=x$. This form avoids clipping the terminal voltage to an arbitrary compliance. The independent-pixel calculation integrates $V$ using DOP853, restarting at each light edge. Phase charge in nC is $0.001 C[V(t_1)-V(t_0)]$. A sufficiently dim frame after a bright one can have negative net flash current. A nominally black pixel has zero light input.

## Independent verification

1. **Circuit solver.** [spice.py](spice.py) exports two adjacent flashes to ngspice with a physical capacitor at each electrode, a Shockley diode, its parallel shunt and a separate resistor for tissue. Optical area, current and both capacitances are recomputed in SI units. The two solvers share only the stated circuit model and the calculated resistance, read from [pulse.csv](pulse.csv). ngspice 44.2 used a 1 µs maximum step and 1 ns light transitions. The comparison checks eleven quantities per run, including two flash integrals, two recovery integrals and the voltage remaining after each frame. Across 84 runs and 924 comparisons the largest relative discrepancy was 0.000502% or less. Text output precision and the transition times contribute to that discrepancy.
2. **Independent numerical path.** [verify.py](verify.py) solves the instantaneous voltage by bracketing with Brent's method and integrates the stored voltage in SI units by fixed-step fourth-order Runge–Kutta at ≤25 µs. The maximum discrepancy was below 0.00000004 mV for stored voltage. A separate exponential test disables the diode branch. Split 64-point Gauss–Legendre integration checks charge, energy and Kirchhoff residuals across the two phases.
3. **Video sampling.** The browser uses 129 irradiances from 0 to 3 mW/mm² and 33 initial voltages from zero through a design-specific carry bound. The latter is the ceiling in mV of open-circuit voltage at the maximum drive times the shunt-only dark decay. Forward diode conduction increases discharge. Bilinear interpolation on the two float32 arrays gives signed phase mean and the next state. Each of 28 cases used 4,096 off-grid pairs and 75 successive frames on 32 inputs including reversal, black and alternating bright frames. The largest mean-current error normalized to that pixel's first bright 3 mW/mm² response was below 0.0223%. This normalization avoids singular percentages near a sign change.
4. **Omitted junction dynamics.** [Butt et al., section 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10884765/) used a 30 pF diode capacitance in an implant model. A second-state Radau integration with this value in parallel with the diode shifted peak time to 0.010–0.135 ms and reduced first-phase charge by at most 0.70% in the 28 cases. [Junction results](junction.csv) use 2 mW/mm² and a discharged initial state. This sensitivity does not establish the actual capacitance of any candidate.

These checks test numerical implementation. The physical parameter transfer still needs measured dark and illuminated I–V curves, impedance spectra, time-resolved current from released devices and a spatially resolved electrolyte measurement.

## Does loading from the other pixels change the result?

The interactive video computes one circuit per pixel, then sums their fields. A separate sensitivity calculation lets the neighboring field feed back into each circuit.

For $M_{ii}=R_e$, estimate $M_{ij}$ by averaging the potential from source pair $j$ over the active surface of $i$ and subtracting the corresponding mean over its return. Then solve $U=V+MI$ simultaneously with the nonlinear current balance and each polarization state. The symmetric projection includes isolated-pair geometry and the supporting medium. An individual axisymmetric source solution omits scattering by the neighboring insulating shafts.

**Finite groups.** [coupling.py](coupling.py) solves the nonlinear terminal voltages by Newton iterations at each derivative evaluation. The [cluster data](coupled.csv) use one initially discharged 19-pixel island, with four separate patterns applied at 2 mW/mm². The edge illuminates the center and sites with positive x. The all-bright center test also expands to 61, 127 and 217 sites at a 47 µm gap. For S28 a single bright center gives 75.63 nA, but surrounding a dark center with bright neighbors produces −3.68 nA. With every pixel bright, the center response falls to 71.62 nA for 217 sites, 5.28% below the independent value. The 127-to-217 change was 0.016 nA.

**Repeated gratings.** [grating.py](grating.py) solves the coupled circuit on a periodic interior. A site offset by $r_j$ experiences a shifted grating phase $k\cdot r_j$. In the Fourier basis of the phase coordinate, the mutual resistance for harmonic $m$ is

$$
\lambda_m=\sum_j M_{0j}\cos(m k\cdot r_j).
$$

Each tested eigenvalue is positive. Newton's method solves the nonlinear equations in the phase sample domain and DOP853 carries the state until successive frame-start voltages differ by at most 0.000002 mV. A second run sets every eigenvalue to the self resistance. This separates circuit coupling from the small lookup-table approximation used by [the main search](../search.py).

The objective below equally weights the mean and worst score across 37, 47 and 57 µm gaps. The [28-case data](gratings.csv) also include 70 µm. Model scores express spatial transfer of a grating under a fixed assumed 1 mV floor.

| Design | Search | Independent direct solve | Coupled |
| --- | ---: | ---: | ---: |
| F100 | 0.10813 | 0.10811 | 0.10788 |
| F40 | 0.10395 | 0.10395 | 0.10332 |
| P60 | 0.24447 | 0.24447 | 0.24887 |
| P40 | 0.43753 | 0.43753 | 0.44284 |
| P30 | 0.56394 | 0.56394 | 0.56850 |
| P20 | 0.49627 | 0.49627 | 0.47193 |
| S28 | 0.56874 | 0.56874 | 0.57108 |

The [refinement run](refined.csv) raised phase samples from 40 to 56, integration points per spatial axis from 17 to 31, retained harmonics from 9 to 13, lattice radius from 830 to 1100 µm and mesh refinement from 1 to 1.45. Coupled scores changed to 0.56829 for P30 and 0.57084 for S28. These are small numerical differences in an idealized conductor.

## Ways the ordering can reverse

[stress.py](stress.py) uses the independent circuit with the original search settings and perturbs one assumption at a time for the two finalists. [Full perturbation results](stress.csv).

| Assumption | S28 | P30 |
| --- | ---: | ---: |
| Normal incidence | 0.56874 | 0.56394 |
| 5° ray inside the medium | 0.55376 | 0.55793 |
| 10° ray inside the medium | 0.53668 | 0.54527 |
| Uniform slope pupil, 7° half-angle | 0.55510 | 0.55832 |
| Optical guard increased from 1 to 1.25 µm | 0.54817 | 0.55551 |
| 20% smaller shunt | 0.55676 | 0.55428 |

For a collimated ray at angle $\theta$, the shadow of an opaque cylinder sweeps a disk through a distance $h\tan\theta$. At fixed y the occluded interval extends from the inner aperture edge to the lesser of the outer edge and the projected far edge of the cylinder. Integration of the complex grating over the remaining aperture retains the phase bias of an off-axis shadow. The tested rays point along +x. The pupil test averages uniform area in the slope disk using 16 azimuths and piecewise Gaussian quadrature in squared radius. Irradiance per unit plane area is fixed. The angles are hypothetical. The model omits refraction, diffraction, scattering, optical waveguides, retinal curvature and redistribution by the packaging optics. The separate Gaussian blur in the search stays fixed.

The [single-flash sensitivity table](sensitivity.csv) includes two rough sidewall extremes. [Shautsova et al., preprint](https://pmc.ncbi.nlm.nih.gov/articles/PMC13596176/) report 25 µF/cm² and 240 µF/cm² for TiO₂ and Pt coatings respectively. Their cylindrical capacitances are added to the active tip in parallel while the spatial field and resistance stay fixed. This estimates a change in total current only. Real sidewall currents would redistribute activation with depth and require new field solutions. The main model assumes electrically insulated sides.

The optical sensitivity makes a concrete bench test useful. Compare paired S28 and P30 coupons under the same projected sinusoid while varying the entrance angle. Measure photosensitive widths, dark shunt current, optical modulation and electrolyte voltage in the same device. Retain the off-axis phase shift. A measured reversal would directly challenge a pitch-only design argument.

## A moving scene with every pair electrically loaded

The separate [video check](clip.py) replays the 75-frame *Approaching fish* clip, a three-second sequence at 25 Hz. The camera mapping, blur, aperture sampling and field display operator come directly from the web code via [clip.mjs](clip.mjs). Both simulations use a 47 µm gap, the original 2 mW/mm² full-white setting and a dark initial state. They carry electrode charge across every frame.

The offline solver keeps the physical outer edges of all 5,121 S28 or 4,437 P30 pixels. At every derivative evaluation it convolves the current with the off-diagonal projected resistance kernel, solves each nonlinear diode equation with the resulting additional voltage, and repeats until the change between successive current estimates is below 0.000000001 µA. It uses a zero-padded FFT in axial coordinates of the hexagonal lattice. Every pair contributes, with no wraparound. For each pixel the absolute voltage-to-current derivative is bounded by the inverse of its access resistance. Requiring the maximum absolute off-diagonal row sum divided by the access resistance to fall below one gives a contraction check. The separate cluster test compares this iteration against a direct Newton solve over two flashes.

For each frame the [results](video.csv) report the score and correlation over the interior of the image, along with the full-field and current norm of the change relative to the web output. The web result uses bilinear current lookup and independent electrical loads. The offline result solves simultaneous loading and integrates the transients directly. Both retain the same isolated-source field shapes. A separate [periodic conductor calculation](../conductor/) tests how including neighboring insulating shafts alters the grating analysis.

| Design | Web score | Coupled score | Coupled correlation | Current change | Field change |
| --- | ---: | ---: | ---: | ---: | ---: |
| P30 | 0.31974 | 0.30244 | 0.79555 | 6.60% | 6.01% |
| S28 | 0.22673 | 0.21241 | 0.80725 | 5.84% | 5.32% |

Each entry averages 75 frame-level values. Change is the Euclidean norm of the difference divided by the norm of the web output. P30 retains the higher amplitude-sensitive score on this scene. S28 has a slightly higher raw correlation. The score penalizes low-amplitude signals by adding 1 mV² to the output variance. Neither metric estimates recognition.

The matrix contraction bounds were 0.5295 for P30 and 0.5230 for S28. Four direct spatial sums per design on a deterministic random current vector agreed with the FFT to within 0.0000001 mV. Both designs used 40 ms between successive frames, including 30.2 ms of dark recovery. The web engine and directly coupled loop share the same camera samples and output interpolation, so this comparison cannot validate the camera optics or the biological target.

### Follow-up probes

After inspecting the first replay, additional experiments tested the sensitivity to encoding and geometry. Treat these as exploratory comparisons.

- [Binary camera](binary.csv) thresholds **linear** camera luminance at one third before the 7.5 µm optical blur and aperture integration. The original peak irradiance and duty cycle stay fixed. Averaged over every frame and site, P30 receives 0.7892 mW/mm² during illumination compared with 0.5704 for the original camera, S28 receives 0.7826 compared with 0.5678 and P40 receives 0.7890 compared with 0.5705. This increases mean input by roughly 38%. An effect therefore cannot be attributed to image contrast alone. The columns with `original` in their names compare the voltage map against the original grayscale scene. The other columns compare it with the binary input.
- [P40 comparator](video-P40.csv) keeps the original camera and increases the pitch to 40 µm. The diode model, gap, illumination and timing stay fixed. Aperture, electrode area, shunt and pixel count vary together with geometry. This comparison cannot isolate pitch alone.
- [Equal input](matched.csv) adjusts the binary peak independently on each frame, using just that frame. This matches total optical energy through all open apertures to the original camera **within each device**. The local exposure pattern and electrical energy can still differ.

Write $L_i$ and $B_i$ for the original and thresholded light levels at aperture $i$ after optical blur and spatial sampling, normalized to the same full white. The matched projector uses the following peak for a frame, in mW/mm².

$$
P=2\min\left(1, \frac{\sum_i L_i}{\sum_i B_i}\right).
$$

The common aperture area and pulse duration cancel. When the binary sum is zero the frame remains dark. The `clipped` column flags frames that would need a peak above 2 or have no binary light for a positive target. All 225 design and frame combinations met the target within the cap. Peak ranges were 1.3385–1.6111 for S28, 1.3331–1.6064 for P30 and 1.3321–1.6110 for P40. The matched encoder assumes the projector can change the shared brightness of its on pixels at 25 Hz.

The table compares every coupled electrical response with **the same original grayscale scene**. Each cell is a mean of 75 frame-level values. Binary uses 2 mW/mm² for on pixels. Matched uses the per-frame peak above.

| Design | Linear score | Binary score | Matched score | Linear correlation | Binary correlation | Matched correlation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| P40 | 0.30502 | 0.38053 | 0.36174 | 0.68157 | 0.63529 | 0.63502 |
| P30 | 0.30244 | 0.41244 | 0.37920 | 0.79555 | 0.67492 | 0.67486 |
| S28 | 0.21241 | 0.38514 | 0.33528 | 0.80725 | 0.67853 | 0.67851 |

At equal optical input, thresholding raises the amplitude-sensitive score for every device. In each case it also **lowers the correlation** with the original scene. A threshold can concentrate light into stronger signals while discarding intermediate luminances. A ranking based on the number of spikes would leave that loss unmeasured.

### Carrying that clip into the retinal patch

Use `python -m pixel.clip --waves pixel/work` after decoding the gallery. The optional flag writes scratch arrays for the [neural replay](../neural/). The reference 75-frame `work/approach.rgb` file has SHA-256 `e0106538172decf8f88ec79387d72878c55d7ca8078466b9b77f51bee3740c93`. Slight camera sample differences across FFmpeg builds can change subsequent spike timing.

| Suffix for each design | Shape | Quantity |
| --- | --- | --- |
| `-xy.npy` | sites × 2 | Center coordinates in µm, x to the right and y down in the camera image |
| `-irradiance.npy` | 75 × sites | Effective irradiance per aperture in mW/mm² |
| `-motion.npy` | 75 × 82 × sites | Signed current in µA at the active contacts, including recovery |

For each frame the first 21 samples span 0–9.8 ms in 20 equal intervals. The final 61 span 9.8–40 ms in 60 equal intervals. Keep both values at the 9.8 ms discontinuity. The solver differentiates DOP853's dense polarization polynomial on each smooth interval and scales by series capacitance. It checks the first phase integral against the polarization change before writing each array. For the original grayscale comparison, over all 75 frames the largest discrepancy in flash-mean current was 5.14 × 10⁻⁹ µA for P30 and 2.17 × 10⁻⁹ µA for S28. Across all nine replays the largest discrepancy was below 3.65 × 10⁻⁸ µA. The optional dense mode performs extra derivative evaluations, so its maximum inner-iteration residual can differ from that in the reference file. Coordinates are in the exact pixel order used by the web worker.

### Checking the current files in isolation

[replay_audit.py](replay_audit.py) reads only the signed current samples, illumination, array coordinates and device specifications. It recomputes the conductor and recovers the capacitor charge by composite Simpson quadrature separately over each illumination and recovery interval. Charge accumulates for three seconds without a reset. Every other sample is a quadrature endpoint. At those endpoints the script checks the diode current balance against the reconstructed polarization. At intermediate samples it integrates a quadratic interpolant over one interval.

Using the same signed currents for all contacts, the tissue power at an instant is $I^{\mathsf{T}}MI$. The off-diagonal terms include energy transfer between pixel circuits. Summing independent $R_e I_i^2$ terms would miss that interaction. Over the clip, the script integrates electrical input, shunt, diode and tissue power and compares the remaining work with energy stored in the capacitors. Optical power counts the modeled aperture only. The [heat comparison](../heat.py) assumes a uniform square source and a range of absorbed fractions. Its source power and this partial circuit balance overlap and should never be added. Packaging, scattering, inactive-area heating and biological heat transport lie outside this balance.

[Replay accounting](replay-audit.csv) reports average powers over all 3 seconds, including the dark intervals. The retained energy is the modeled value after the last dark interval. Maximum phase charge is the maximum absolute net charge change at one active disk over any single bright or dark phase. Maximum stored charge includes carry from previous phases. Residuals measure quadrature, output precision and solver consistency in this circuit.

| Device | Linear or matched aperture µW | Binary aperture µW | Linear tissue µW | Binary tissue µW | Matched tissue µW |
| --- | ---: | ---: | ---: | ---: | ---: |
| P40 | 207.82 | 287.42 | 2.553 | 9.558 | 5.074 |
| P30 | 153.41 | 212.25 | 1.507 | 5.735 | 3.011 |
| S28 | 100.72 | 138.81 | 0.792 | 3.021 | 1.596 |

At fixed frame energy, the matched thresholding **approximately doubles modeled electrical power dissipated in the tissue** on this scene. Total incident light scales with the sum of aperture irradiances. Resistive dissipation depends on products of currents, so concentrating that light into fewer pixels can change the power. This comparison says nothing about visual benefit or the maximum safe exposure.

Across the nine replays the largest current balance residual at a quadrature endpoint was below 1.34 pA. The largest energy imbalance divided by electrical input was below $5.70\times10^{-7}$. Those results are consistency checks on sampled waveforms and model equations. Electrode and tissue parameters still require experimental verification.

## Reproduction

Run the commands from the directory containing `spec.json`. Python needs NumPy and SciPy. The circuit comparison also needs the ngspice command-line program. The optional video check needs Node.js and the FFmpeg-decoded RGB scene from `clips.py`. The reference replay used Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, Node.js 24.24.0 and FFmpeg 7.1.6. The optional waveform exporter uses the SciPy DOP853 dense output coefficients directly and should be retested after SciPy changes.

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python -m unittest pixel.test_pixel -v
python -m pixel.verify --out pixel
python -m pixel.spice --out pixel/spice.csv
python -m pixel.grating --out pixel/gratings.csv
python -m pixel.grating --ids P30 S28 --gaps 37 47 57 --size 31 --phases 56 --harmonics 13 --radius 1100 --refine 1.45 --out pixel/refined.csv
python -m pixel.stress --out pixel/stress.csv
python clips.py
python -m pixel.clip --out pixel/video.csv --waves pixel/work
python -m pixel.clip --binary --ids P40 P30 S28 --out pixel/binary.csv --waves pixel/work/binary
python -m pixel.clip --ids P40 --out pixel/video-P40.csv --waves pixel/work
python -m pixel.clip --matched --ids P40 P30 S28 --out pixel/matched.csv --waves pixel/work/matched
python -m pixel.replay_audit
```

Run `ngspice -n -b pixel/S28.cir` for a single two-frame simulation. Passing `--decks directory` to the Python SPICE comparison also exports the other design, gap and irradiance combinations. The main model accepts arbitrary arrays of irradiance and initial polarization.

```python
import json
from pathlib import Path
import numpy as np
from conductor import Kernel
from pixel import Pixel

spec = json.loads(Path('spec.json').read_text())
d = next(d for d in spec['designs'] if d['id'] == 'S28')
k = Kernel(d, 47)
p = Pixel(d, k.access)
table = p.lut()
starts = np.zeros(3)
for light in ([0, 1, 2], [2, 1, 0]):
    out = p.lookup(table, light, starts)
    print(out['mean'])  # signed current over each flash, µA
    starts = out['next']  # mV stored at the following frame boundary

t = np.array([0., np.nextafter(9.8, 0.), 9.8, 40.])
print(p.trace(2., 0., t))  # first flash, then recovery
```

`step` returns signed current at light onset, the flash mean, the value immediately before offset, recovery onset, phase charge, peak diode voltage, electrode voltage at offset and the next frame's starting voltage. `trace` follows one flash and its uninterrupted dark tail. The first index denotes time. A sample exactly at light offset reports recovery.
