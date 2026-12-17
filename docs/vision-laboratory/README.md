# Vision Laboratory

[Open the laboratory](https://buildthesimulation.com/simulations/retinal-implant/) · [Follow an image](https://buildthesimulation.com/simulations/retinal-implant/?view=Images#vision) · [Compare interfaces](https://buildthesimulation.com/simulations/retinal-implant/#fields) · [Implantation](https://buildthesimulation.com/simulations/retinal-implant/#surgery)

The connected model spans **270 × 160 µm** near the temporal parafovea of a left eye. It has 3,768 photoreceptors, 4,933 inner retinal neurons and 1,238 support cells. Its 34,502 directed connection records represent inferred relationships. A row may represent more than one contact. The connected cells, the 84 separate human reference tracings and the independent recordings come from different sources.

## From a picture to a particular axon

1. Select the F in daylight. In **Together** select **All nine charts**. Follow cone 366, ON bipolar 5232 and ganglion axon 5233 through the changing voltage, raster and local nerve fiber layer section.
2. Open **Mosaic → Image map**. The retinal image is inverted. The two output images are arranged by their source coordinates, so that ON and OFF responses can be compared with the original. The cut through the axons uses a different physical arrangement.
3. Use **Feature test** to mask an image region or hold one receptor at background. Inspect the changes across all axons. **Scan & decode** uses a separate bank of 1,120 precomputed spot trials for receptive field estimates and location decoding at two radii.
4. Open **Images & video** to try 36 photographs, 14 short films or a local file. Filling this patch compresses the selected scene into less than one degree. Zooming tests a smaller feature at a larger retinal scale.
5. In **Axons**, select an individual fiber. **LGN & V1** continues its visual-field address to a population map. The explicit axon ends inside the retina. Its location within the actual optic nerve is unknown. The retinal ganglion cell synapses in a relay nucleus and a distinct neuron projects to cortex.

### How much spatial contrast survives?

[Image results](image-study.csv) · [Reproduce the image study](image-study.mjs) · [Media sources and terms](../../public/assets/vision-lab/v1/stimuli/CREDITS.md)

At the default daylight, distant focus and 0.8 contrast settings, compare the source luminance contrast at 641 cone centers with the paired ON minus OFF spike counts over 120–880 ms. The score is Pearson correlation. The angle is fixed across images. Each picture is center-cropped to fill 270 × 160 samples. The script uses Sharp's default Lanczos resampler. Browser canvas resampling may give slightly different results. Counts in the first two numerical columns include the entire 1.2 s trial and all 1,448 ganglion cells.

| Input | Spikes | Active axons | Spatial correlation |
|---|---:|---:|---:|
| Letter F | 45,837 | 1,396 | 0.943 |
| Red apple | 27,115 | 1,085 | 0.957 |
| Profile at a window | 25,260 | 1,078 | 0.957 |
| Windswept tree | 29,702 | 1,173 | 0.904 |
| Cumulus clouds | 27,838 | 1,116 | 0.943 |
| Trees at dusk | 49,118 | 1,442 | 0.336 |

The median over 36 photographs was **0.919**. High activity alone does not imply faithful spatial encoding. In the dusk example almost every axon fired, but spatial agreement was low. Correlation is insensitive to an additive offset or a positive scale factor and can be driven by a broad gradient. It uses the model’s known pairing and positions. It leaves fine-detail resolution, unknown axon order and recognition untested. Only the optical trial generated these firing rates.

The final columns store dimensionless drive fractions from the same image projected onto the two centered interface geometries. They use linear luminance and an exact projected pixel-area intersection. The 270 × 160 µm field covers one central Argus-like disk and parts of 11 PRIMA collection regions. Even a white frame illuminates only the equivalent of 5.09 full photovoltaic apertures. This limits what can be inferred about vision with a complete array. The lab includes an independent right-eye whole-array experiment. A frozen image is the only shared measurement between the left and right models.

## How does a pulse change the output?

The implant experiment removes photoreceptor drive and approximates the surviving inner tissue. It applies a voltage change at bipolar terminals, ganglion somas or both. **Send pulse → Compare routes** repeats the calculation four times with identical sample times, including a zero-drive control. The 3D view colors each cell by a single target value. Full arbor geometry contributes through passive transfer coefficients. The pulse perturbation is bounded at ±12 mV in the network.

| Default PRIMA input | Spikes | Active axons | Cells bounded |
|---|---:|---:|---:|
| Both populations | 393 | 333 | 1 |
| Ganglion only | 0 | 0 | 0 |
| Bipolar only | 402 | 338 | 1 |
| Zero drive | 0 | 0 | 0 |

The isolated ganglion drive changed the combined response even though it evoked no spikes alone. Eleven axons departed from count additivity. A change in input can move a neuron across a firing threshold. The calculation omits direct initiation in an axon and cannot establish a human clinical threshold.

### Sensitivity to position

[Gap results](gap-study.csv) · [Reproduce the gap study](gap-study.mjs)

Each row changes one geometric parameter around the default **single-site** experiment and holds the other model inputs fixed. These are synthetic perturbations. The experiment does not match pulse energy, electrode area or waveform across devices. Comparing absolute spike counts across device families would conflate those factors.

| Family | Geometric distance | Reference | Reference active axons | At the next larger distance |
|---|---|---:|---:|---:|
| Subretinal photovoltaic | Residual layer between the chip and inner nuclear layer | 40 µm | 333 | 323 at 50 µm |
| Epiretinal electrical | Vitreous gap above the inner surface | 20 µm | 582 | 346 at 30 µm |
| Suprachoroidal electrical | Modeled choroid thickness | 300 µm | 622 | 441 at 350 µm |

Comparing each trial with its own family reference, the Jaccard statistic is the intersection divided by the union of axon IDs with at least one spike. The event-time column counts axons with different spike counts or a corresponding event shifted by more than one millionth of a millisecond. That very sensitive check detects numerical changes as well as meaningful ones. At the smallest separations many cells hit the perturbation bound. The resulting curves indicate breakdown of the small-signal approximation. They cannot determine suitable implantation depths, clinical performance or safe settings.

## Verification and next measurements

- Human tracings, layer thicknesses and published population counts constrain shape and scale. The next anatomical test would align actual synapse-resolved morphology, cell class and individual axon trajectories from a single specimen.
- The layered, quasistatic field model assumes idealized contacts and conductivity. Test anisotropy, electrode impedance, interface geometry and spatially varying separation against independently measured potentials.
- The cable reduction retains 16 temporal modes on 3,166 model neurons. Independent full passive calculations on 25 trees check this compression. Active membrane channels, a realistic axon initial segment, remodeled pathways, heterogeneous opsin expression and repeated pulse adaptation still need measurement.
- There is no fitted patient-specific decoder. Assess held-out images and motion, trial-to-trial variability, eye movements, disease stage and electrode-specific neural recordings before making claims about useful vision.

### Run locally

Use the repository’s Node environment after installing the locked dependencies.

```sh
npm ci
node --test tests/vision-laboratory.mjs
node docs/vision-laboratory/image-study.mjs
node docs/vision-laboratory/gap-study.mjs
npm run build
node scripts/verify-retinal-build.mjs
node scripts/verify-prima-build.mjs
```

[Physiology, timing and optics](../../public/assets/vision-lab/v1/phys/METHODS.md) · [Stimulation equations and numerical checks](../../public/assets/vision-lab/v1/fields/METHODS.md) · [Whole-array methods](../retinal-implant/SCIENCE.md)

The in-app **Evidence & limits** chapter includes the current anatomical and optical audit, references and experimental comparisons. Data attributions, identifiers and reuse terms appear in the human-data viewer. The transformed Kántor templates are credited to [NeuroMorpho.Org](https://neuromorpho.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Firing-rate summaries for 30 units derive from [Reinhard and Münch](https://doi.org/10.1371/journal.pone.0246952), session 20120224. Original trial times remain with [the authors](https://github.com/katjaReinhard/HumRet).
