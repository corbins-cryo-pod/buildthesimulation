# From one image to a population of axons

## What stays linked

The same modeled cell identifier follows a receptor through the microscope, circuit diagram, voltage traces and connections to ganglion cells. Each new trial recomputes the entire local circuit. The image at the receptor surface, plots of ganglion spikes and labels on the nerve section read one solution. Changing a viewpoint does not simulate a different eye.

The sample covers **270 × 160 µm** of a left receptor mosaic about 1 mm temporal to the fovea, roughly 0.95° × 0.56°. It contains 8,701 modeled neurons, 1,238 support cells and 34,502 directed connection records. Of the neurons, **641 are cones and 1,448 are ganglion cells**. The projected crop, rendered mesh and generated wiring graph have different resolutions. One input pixel is a sample of illumination. Each receptor averages a blurred neighborhood, and its influence can reach many outputs.

### Follow a feature

In daylight, present the upright F and select cone 366. Compare ON ganglion 5233 with OFF ganglion 5235 through the onset, steady presentation and offset. In this model each cone has a designated ON and OFF midget pair. Each parasol surrogate pools 23 cone bipolar partners. A listed input share measures its excitatory connection weight within that class. Feedback, inhibition and adaptation can make a weak input influential and a strong input momentarily silent.

One can test influence by taking out the contrast of a small region before blurring, or holding a single receptor at its input background. The paired run preserves every anatomical link. Lost or gained spikes compare the two whole trials. A timing change requires equal counts and at least one corresponding event shifted by 1 ms or more. A change away from the selected route can come through the circuit. No change under one stimulus proves little about a connection under other stimuli.

The object runs right and down on the screen. The source column increases with temporal receptor x, the row with superior receptor y. Display the retinal image at offsets (−x, −y) and the ON/OFF maps in the upright visual field. In a left eye this reverses both image axes once. The older sectional camera and this view differ by one horizontal reflection. A pathway label uses the weighted centroid of the **direct excitatory entrance coordinates**, which can lie far from the receiving soma. A rod label shows one representative path through a rod bipolar and an AII cell.

The local axon section retains the ganglion ID. Transit time to this cut equals local length divided by an assumed 0.56 m/s for midget and 0.68 m/s for parasol surrogates. The order at the cut cannot establish the order deeper in the optic nerve. Beyond the cut, an anatomical schematic and a group retinotopic map suggest where a signal could travel. The V1 overlay displays **retinal** activity at estimated field positions. Individual relay identities, cortical responses and perceived appearance remain unknown.

## Optics and time

The default calculation uses 128 equal-weight offsets from a diffraction calculation and 24 equally weighted points on each circular receptor entrance. The latter occupy three equal-area rings. This gives 3,072 samples per opening. Contrast outside a photo or its mask is zero. Aperture averaging can be disabled. Dense sampling uses 1,024 optical offsets and 48 receptor points when selected. The blur is locally stationary. The eye illustration explains ray geometry, while exposure begins at the modeled receptor plane. It does not track the fate of individual photons.

An independent 1.2 s trial starts adapted. The stimulus occupies **120 ms up to, but excluding, 880 ms**. A reversing spot switches at 500 ms. Nineteen frames at 25 frames/s fill the 760 ms exposure. Every frame is held for 40 ms. An image preview may hold the first or last picture outside the exposure. The recorded light trace shows the actual input. Each receptor step samples contrast at its midpoint. Retinal state evolves throughout, including between changes in the source image. Continuous adjacent windows can preserve the end state of photochemistry, voltages, junction partners, spike recovery and field references. Replaying an independent trial starts from the adapted background again.

The integration step is normally 1 ms. There are 301 display samples spaced 4 ms apart, with independent event times between samples. Changes in chemistry or voltage can lag the image. A single frozen count map cannot identify which frame caused an event. A static association score compares the ON-minus-OFF midget count with incident contrast at each cone center. The score is unavailable for movies, contrast reversal, moving sources, three-primary input and implant pulses.

### Color and catch rate

For a photograph or video, the default stimulus uses [linearized sRGB luminance](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum). Y = 0.2126R + 0.7152G + 0.0722B. The signed contrast is (2Y − 1) times opacity. Half **linear** luminance is neutral. The instrument scales this contrast, then applies a class sensitivity to the selected band. White uses equal class contrasts with 543 nm blur.

The optional three-primary experiment treats linear R, G and B as three ideal sources of equal peak radiant power. Each gets its own diffraction pattern and a first-order correction for chromatic displacement and magnification relative to 543 nm. The single ray drawing and blur reference use the green band. For a receptor class k and source j, divide its sensitivity at that wavelength by the sum of the three sensitivities for that class. Combine the three **blurred contrasts** with these weights before the nonlinear chemistry. Each class therefore adapts to its own equal-primary gray.

| Class | 632.8 nm | 543 nm | 458 nm |
|---|---:|---:|---:|
| L | 0.27060 | 0.68396 | 0.04544 |
| M | 0.04452 | 0.86249 | 0.09299 |
| S | 0 | 0.00470 | 0.99530 |
| Rod | 0.00232 | 0.52193 | 0.47575 |

The weights sample the [CIE 2° energy cone fundamentals](https://doi.org/10.25039/CIE.DS.tijidesg) and [scotopic efficiency](https://doi.org/10.25039/CIE.DS.gr6w4b5g). Red is interpolated between 632 and 633 nm. The S response in that band is taken as zero. With a 3 mm pupil, distant focus and default sampling, the 80% radii are approximately 6.7, 6.9 and 25.2 µm respectively. These numbers describe the chosen instrument. RGB values alone cannot recover a scene spectrum or calibrate lens transmission, pupil-dependent irradiance, camera exposure, pigment densities, color constancy or perceived color.

The expected isomerization rate equals background times one plus weighted contrast. The daylight and dim backgrounds are 10,000 and 7.4 expected isomerizations per cone per second, with the rod background divided by 0.37 relative to those values. [Chen et al.](https://doi.org/10.7554/eLife.93795) supply a primate phototransduction model. Light raises active pigment and phosphodiesterase activity. Falling cGMP closes channels, inward current decreases and the receptor hyperpolarizes. The ON and OFF branches respond with opposite signs. These kinetics transfer from macaque preparations to this parafoveal example. S cones share the L/M kinetics. The model averages photon and synaptic noise.

## Three distinct voltage readings

| Readout | What generates it |
|---|---|
| Optical trial field, µV and V/m | Changes in receptor currents relative to their adapted baseline. Outer and inner segments form a source and return pair per receptor in a homogeneous medium. This omits currents from other cell classes. |
| Applied field, mV and V/m | The stimulation calculation solves the extracellular potential and its spatial gradient in the chosen conductive layers. A constant shift in extracellular potential alone cannot polarize a cell. |
| Polarization and membrane voltage, mV | The interface estimates a passive voltage **change** at a bipolar presynaptic pole or ganglion soma. The circuit uses this change as a perturbation to its own membrane variables. Ganglion voltage includes synaptic drive, recovery and resets. |

The probe for the optical experiment will read zero during the implant-only trial because there is no change in modeled receptor current. The stimulation view is where the external field remains visible. A strong field at one point does not on its own indicate a spike.

## One pulse through the circuit

**This is a sensitivity experiment.** It asks what the existing modeled circuit would do if the estimated small passive change were imposed on selected cells. The optical input is silenced and the remaining synapses are kept. Receptors still visible in the intact reference volume sit at their adapted values. This convention does not reproduce [remodeling in human retinal degeneration](https://doi.org/10.1016/j.exer.2016.03.018). In particular the photovoltaic example acts through remaining inner cells. It does not require functioning photoreceptors under the array.

1. At 120 ms apply one pulse. Sample the passive response at each phase boundary, with additional samples as close as 0.0125 ms around transitions. Include all sampled times in the circuit grid and linearly interpolate between them. After the supplied decay interval, taper the residual to zero over 4 ms. The high-resolution interface plot is preferable for short phases because a 4 ms display interval can miss the peak entirely.
2. Choose **ganglion only** to impose the change at ganglion somas, **bipolar only** to impose it at bipolar terminals, or **both** to impose both changes. The ganglion response to the second condition must pass through the network. The controls do not suppress synapses. Experimental assignments of direct and network-mediated responses have used [synaptic blockers](https://doi.org/10.1088/1741-2560/11/2/026008). A short latency alone cannot identify an initiation site.
3. Clamp the imposed change to ±12 mV, one unit of the model's graded voltage scale. The result records how many selected cells crossed this numerical bound. Saturated trials lose information about stronger inputs. **This bound has no safety meaning.** The interface plot retains its original passive response.

### How a passive shift enters once

Let δ denote the imposed perturbation in mV. For a bipolar state u with time constant τ and step h, first advance the ordinary relaxation toward its synaptic target. Then add

```text
Δu = [δ(t + h) − exp(−h / τ) δ(t)] / 12
```

Subtracting the decayed old contribution prevents adding the whole passive displacement on every step. For this fast input only, a finite release filter R and postsynaptic filter Q follow the bounded bipolar state. Use time in ms.

```text
1.5 dR/dt = clip(u, −1, 1) − R
1.0 dQ/dt = R − Q
```

Each interval uses a linear ramp between the clipped endpoints. The solver evaluates the two first-order equations analytically and delivers the mean Q over the interval to receiving cells. The output release trace shows R. The chosen times illustrate [rapid exocytosis at bipolar ribbons](https://www.ncbi.nlm.nih.gov/books/NBK11521/) and [rapid AMPA currents in rat AII cells](https://pubmed.ncbi.nlm.nih.gov/12702738/). Using the same effective times across bipolar types is an assumption. In ordinary optical trials, the original slower graded dynamics already supply the effective bipolar output.

At a ganglion soma, hold conductances fixed over the step and evolve from the current voltage V₀ at time t₀.

```text
V(t) = Veq + (V₀ − δ(t₀) − Veq) exp[−(t − t₀) / τ] + δ(t)
```

The threshold calculation checks the endpoints and any interior maximum of the combined exponential and linear perturbation. The first crossing of −52 mV records an event. The reset is −63 mV for 2 ms with an afterhyperpolarizing conductance. The resting solution is already about −54.19 mV. A small imposed change can cross the threshold extremely early, even within 0.1 ms. Such a time is a numerical crossing, with no fitted delay for sodium channels or spike propagation to a recording site.

### What the checks establish

- The default F produced 45,837 ganglion events across this patch and trial. The original Pathways F, reversal, asymmetric photo, displaced ring and dim spot tests reproduced their stored arrays and events exactly when rerun with the same graph and settings.
- A 49-frame rotating edge simulated as two adjacent windows reproduced all 5,973,339 membrane entries of an uninterrupted 2.4 s run. All 74,858 event times matched to better than 0.000001 ms. One probe also matched. These are checks of state continuity.
- Direct numerical averaging over 16 receptor positions and 19 times agreed with the accelerated video and grating calculations within 10⁻¹¹ contrast units. Linear interpolation of the moving bar table, sampled every 0.125 µm, differed by less than 0.0001 in those tests.
- In an illustrative centered, single-pixel photovoltaic run with the layered medium, passive cable table and a 40 µm gap, a 9.8 ms input of 3 mW/mm² produced 393 events in 333 ganglion cells. The bipolar-only intervention gave 402 events and the ganglion-only intervention gave zero. The combined result need not equal the sum. One imposed change exceeded the numerical bound. Halving the 1 ms base step gave 394 events. These figures describe the specified simulation alone.
- A separate check sampled the passive solver at every interval midpoint before the final taper. The peak error of linear interpolation across the five preset stimuli reached 0.260 mV. Inserting the midpoint samples changed the count of three individual axons in the photovoltaic trial and four in the suprachoroidal trial. Equal total counts can also hide small shifts in event times. Comparisons close to the ganglion threshold require finer sampling.

## What would improve the model

The strongest test would combine matched anatomy, morphology, synapse locations, impedance measurements and simultaneous spike recordings in the same tissue. Priorities include active [bipolar membrane channels](https://doi.org/10.1088/1741-2552/ac3dd8), [axon initiation and passing fibers](https://doi.org/10.1109/TNSRE.2020.3027560), cell-specific release kinetics, heterogeneous survival and rewiring, repeated pulses, spontaneous activity, eye movements and an independently validated downstream decoder. The axonal field-curvature diagnostic in the stimulation view does not initiate events here. The model cannot establish clinical benefit, a safe operating regime, acuity, recognition of objects, or what a person would see.
