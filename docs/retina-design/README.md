# How much of a scene survives a photovoltaic implant?

[Run the experiment](https://buildthesimulation.com/simulations/retinal-implant/design/) · [Watch the field comparison](../../public/assets/retina-design/v1/Retina-Design-Trials.mp4) · [Follow a P40 frame](https://buildthesimulation.com/simulations/retinal-implant/design/?chip=P40&trial=P40-matched&frame=43#axon) · [Read the process traveler](fab/fab-traveler.md) · [Download the GDSII study](../../public/assets/retina-design/v1/layout/release.zip)

**For the first test wafer, compare S28, P30 and P40 alongside flat controls.** S28 is the new geometry selected by this search. It preserved a larger manufacturing margin and scored highest on gratings when the closest spacing carried extra weight. P30 led the moving-scene test at nominal spacing by a small, inconclusive margin over P40. P40 produced the strongest local spike reconstruction on one fish clip, using a thresholded camera with its light budget matched to the linear camera. The frozen fish decoder lost spatial detail on all three new scenes. These results support different experiments. They do not identify a universally optimal implant.

This is a computational design study of passive silicon photovoltaics in a subretinal configuration. No device here has been fabricated, implanted, tested for safety or evaluated in patients. All performance figures below come from simulations. The films depict calculated voltages, neural events and statistical estimates of a camera crop. They cannot tell us what someone would see.

## The proposed device

S28 combines a 28 µm pitch, a 35 µm tall insulated pillar with a 10 µm diameter active face, a return ring of 10 and 12 µm inner and outer radii, and a local 2.755 MΩ shunt. An annular optical window with radii 6 and 9 µm collects light. The intended arrangement has 5,121 self-powered pairs on a 2 × 2 mm chip. There are no address lines for independent current commands. Neighbors interact through the surrounding conductor.

The distinctive choice is to pull the return 1 µm farther inward than in the six comparison families. At the nominal 1.7 µm isolation trench width the resulting clearance is 1.15 µm. A 0.35 µm displacement toward a trench leaves 0.80 µm. The controls have only 0.15 µm nominal clearance. A negative margin in this geometric test identifies a possible overlap. Actual yield and short-circuit rates require measurement. The recessed ring sacrifices light collection. A narrow pupil is especially vulnerable to angled rays and pillar shadows.

| Design | Pitch (µm) | Sites | Illuminated area of die | Active diameter (µm) | Elevation (µm) | Role |
|---|---:|---:|---:|---:|---:|---|
| F100 | 100 | 389 | 52.27% | 28 | 0 | Large flat reference |
| F40 | 40 | 2,465 | 37.17% | 14 | 0 | Matched flat control for P40 |
| P60 | 60 | 1,067 | 46.51% | 20 | 35 | Larger opening and longer reach |
| P40 | 40 | 2,465 | 37.17% | 14 | 35 | Intermediate pillar |
| P30 | 30 | 4,437 | 27.44% | 11 | 35 | High-density reference |
| P20 | 20 | 10,301 | 8.90% | 8 | 35 | Very narrow window |
| S28 | 28 | 5,121 | 18.10% | 10 | 35 | Selected from the search |

The research question is the amount of spatial information delivered within a fixed incident optical envelope. A maximization of raw current, number of firing cells or pixels per millimeter answers a different question. We did not search across all possible technologies, electrode materials, geometric shapes or encoders. This particular combination is a proposal for comparison. No claim of patent novelty follows.

## Experimental design

1. **Search.** [search.py](search.py) enumerates pitch, active radius, ring width and shunt resistance with a fixed 35 µm rise. The generator rejects insufficient radial window width, rounds radii to 0.5 µm and deduplicates them. It evaluates [307 combinations](results/search.csv). The identifiers in this file are pitch families. Use the full geometry and resistance to distinguish rows. S28 in the remainder of the study refers to [one selected row](results/selection.json).
2. **Engineering screens.** At each of three gaps, require no more than 2 mC/cm² on the smaller face for a first white flash, and at most 10% of the switch-off interfacial voltage still present at the next frame. These choices left 232 candidates. F100 is retained as a reference despite failing. The filters cannot establish charge injection limits, optical exposure limits or safe stimulation parameters.
3. **Training.** Use 96, 144, 224 and 352 µm grating periods at 0°, 15° and 30°, 40 phases each. Average over positions in a unit cell. Include the annular aperture, 7.5 µm standard deviation Gaussian blur and nonlinear flash history. Evaluate the 15th repeated flash. Combine mean and minimum score at 37, 47 and 57 µm with equal weights. Distance is measured from the return plane to the beginning of the inner nuclear layer. The free distance above a pillar is smaller by 35 µm.
4. **Refinement.** Recompute [ten finalists](results/finalists.csv) with a denser field mesh, 17 × 17 quadrature sites, a larger neighborhood and nine harmonics. Record [all seven comparisons](results/comparison.csv) at that resolution. The 70 µm spacing and natural scenes were withheld from selection. A lower-ranked coarse design could overtake the winner after further refinement.
5. **Stress.** A paired Latin hypercube test used 32 shared scenarios, two conductivity profiles, up to 1 µm height error, shunt and selected conductivity changes up to 20%, radius and ring changes, and 4–15 µm blur. Test periods were 84, 128, 192 and 288 µm, at 5°, 20° and 27.5°. S28 finished first 22 times, P30 seven times and P20 three times. These are [sensitivity cases](results/tolerance.csv), with no assumed occurrence rate in human eyes.
6. **Video.** [14 clips and 36 photographs](../../public/assets/vision-lab/v1/stimuli/CREDITS.md) enter every chip at every spacing. Separate media start uncharged. Each video contributes 75 consecutive frames and each photograph contributes one flash. This gives 29,400 video and 1,008 still-image field outputs. The browser additionally repeats a still for 18 flashes so recovery can be seen. Its decoder can sample and resize the source slightly differently from FFmpeg.

### Scoring rule and dependency on assumptions

Let x be the input luminance and y the signed mean potential difference in mV across a 70 µm span beginning at the specified distance D. With pixel-wise covariance c, spatial variances vₓ and vᵧ, and a chosen error scale e in mV, score each image as

```text
max(0, c)² / [vₓ (vᵧ + e²)]
```

The zero-contrast input scores zero. The default e = 1 mV represents uncertainty in reading the signal and is a design assumption. This expression rewards positive spatial correlation and amplitude, ignores constant offsets and can favor broad structures. It is neither an acuity score nor an information-theoretic channel capacity. Natural images use the central 1.6 mm square to reduce chip-edge effects. Recalculate a stored score at a new e by multiplying by (vᵧ + 1)/(vᵧ + e²) **before** averaging. The RMS column in the frame tables contains the spatial standard deviation.

The refined grating scores were 0.56874 for S28 and 0.56394 for P30. A separate 3D periodic calculation with neighboring shafts and mutual circuit loading gave 0.56034 and 0.55702. Both differences are small. With the primary solver, reducing the weight on the weakest gap below about 43%, adding the 70 µm stress case, or including [a 5° incidence angle](pixel/stress.csv) favors P30 over S28. The objective control on the Results page recomputes individual pattern or frame scores for all seven fixed chips.

### Natural scenes

| Spacing (µm) | Highest mean | Next mean | Difference | Paired 95% interval |
|---:|---|---|---:|---:|
| 37 | S28 0.1768 | P30 0.1682 | 0.0086 | 0.0045 to 0.0125 |
| 47 | P30 0.3838 | P40 0.3745 | 0.0092 | −0.0046 to 0.0232 |
| 57 | P60 0.3870 | P40 0.3860 | 0.0010 | −0.0220 to 0.0226 |
| 70 | P60 0.4153 | P40 0.3212 | 0.0941 | 0.0814 to 0.1067 |

The [paired intervals](results/paired.csv) use 10,000 bootstrap draws of whole clips with seed 947. Contiguous frames do not count as separate independent experiments. The intervals are descriptive, conditional on the selected pair and these particular clips. No correction for selecting the top pair or model error is included. The closest two designs are unresolved at 47 and 57 µm. [Scene scores](results/scenes.csv) and compressed frame-level tables in [results](results/) retain the individual trials.

## Testing the camera and the neural output

We added two exploratory experiments after examining the initial results. Keep them separate from the original linear-camera comparison.

- **Double the contrast.** Clip twice the linear luminance plus an offset to [0,1]. Solve for the offset by bisection to preserve the frame mean before projection. At 47 µm, the average score increased from 0.384 to 0.481 on P30 and from 0.297 to 0.410 on S28. About 42% of samples ended at a limit. The [error column](results/drive.csv) named meanAbsoluteOpticalError measures the mean absolute change in frame mean before blur. This does not guarantee equal energy entering the openings.
- **Threshold the input.** Switch the projector on at one third linear luminance. Repeat at full peak and at an adjustable peak matched to each design's total collected optical energy in each frame. The latter divides the linear sum by the binary sum after blur and aperture sampling. All 225 matched frames were feasible within the modeled peak. Arbitrary uploads may have too few bright samples. The browser caps the drive and flags any shortfall.

### One clip through every electrode and the local circuit

The approaching fish was replayed through the full finite array with coupled circuit loads for S28, P30 and P40. At a 47 µm distance the resulting currents drive 1,718 bipolar and 1,448 ganglion cells in the local network. A 270 × 160 µm window locates the patch. It is a small part of the full scene. The [recorded trials](neural/README.md) preserve axon identities, time stamps, morphology-derived passive filtering, synaptic histories and charge between frames. The connectivity and physiology are synthetic. The aggregate records represent model ganglion output. No optic-nerve propagation or cortical perception is established by these tests.

| Chip | Linear spikes | One-bit spikes | Matched spikes | Distinct axons, matched | Tissue power, linear → matched (µW) | Matched detail score |
|---|---:|---:|---:|---:|---:|---:|
| S28 | 0 | 6,022 | 1,075 | 235 | 0.792 → 1.596 | +4.62% |
| P30 | 0 | 17,070 | 5,608 | 706 | 1.507 → 3.011 | +5.01% |
| P40 | 4 | 28,160 | 12,965 | 1,031 | 2.553 → 5.074 | +7.10% |

Two controls changed the interpretation.

- Holding aperture input fixed did not hold electrical loss fixed. Concentrated currents increased [estimated dissipation](pixel/replay-audit.csv) about twofold. For P40 the raw field correlation to the original grayscale movie fell from 0.682 to 0.635 even as its amplitude-sensitive field score rose.
- Matching the full S28 array left higher illumination locally. A [supplementary test](neural/local-dose.json) matched just the central 67 apertures each frame. It produced 230 spikes from 125 active axons. Repeating with half the neural time step preserved both totals but changed counts on two cells. The global input then differed. Neither control isolates only contrast or predicts human response.

### What can a reader recover from the spikes?

[decode.py](decode.py) divides the 75 frames into five contiguous 15-frame test blocks. Exclude the block and up to five neighboring frames on each side from training. Use the 1,448 individual spike counts in each 40 ms bin to predict the corresponding 10 × 6 crop of the original camera. Each 25 µm square is the average of 3 × 3 source samples. A ridge regression fits only the remaining frames, with training means removed and regularization equal to the mean diagonal of the training Gram matrix. The baseline predicts each training set's mean image.

[Decoder scores](results/decoder.csv) report one minus the ratio of squared prediction errors to baseline errors over all test blocks. For detail, remove the spatial mean of each frame from both errors. Negative values are possible. Controls substitute pooled spike count or circularly shift the neural frames by 15, 25, 35, 45 and 55 frames and take the median score. The decoder gets no camera samples or video time at inference. It can still exploit repeated context in a single short movie. On independent scenes, subjects or noise realizations its advantage could disappear. The experiment provides no basis for a percentage of vision restored.

### Testing a fixed decoder on new footage

[Watch the nine-second test](../../public/assets/retina-design/v1/Retina-Decoder-Test.mp4) · [Spike events and fields](results/transfer/) · [Scoring script](neural/transfer.py)

P40 led the within-film detail test at all [27 combinations](results/decoder-sensitivity.csv) of time-block length (5, 15 or 25 frames), excluded neighbors (0, 5 or 10 per side) and ridge penalty scale (0.1, 1 or 10). Which encoding led varied. The matched P40 result ranged from −2.71% to +53.76%. These tests reuse the same data and are not independent replications. A separate singular-value decomposition reproduced the default frame predictions with maximum absolute difference below 10⁻¹⁰.

We trained the P40 ridge decoder on all 75 matched fish frames, froze its weights and intercept, then applied it without adaptation to three other films. Each had been used to compare electrode fields. None of these frames contributed to fitting the decoder. The baseline is the fish training mean throughout. Every circuit and neural simulation was restarted for the new scene, with state carried between its 75 consecutive frames.

| New film | Axons firing | Spikes | Full image score | Detail score | Frames short of light target |
|---|---:|---:|---:|---:|---:|
| Clockwork | 191 | 2,760 | +3.06% | −2.96% | 0 |
| Kitten at play | 1,448 | 18,399 | −3.67% | −1.19% | 0 |
| Rush hour | 67 | 203 | +6.12% | −7.01% | 75 |

**The fixed decoder failed to improve spatial detail on all three new scenes.** Its output often retained the training image's brightness structure. On Rush hour, few samples crossed the one-third threshold. With the peak capped, only 63.2% of the linear aperture energy was delivered over the clip. The [transfer table](results/transfer/transfer.csv) also includes a count-only predictor trained on the fish and an exploratory decoder refitted within each new clip. The latter uses its own fold-specific training mean, so its scores have a different denominator. These results identify a need for independent training footage and stronger tests of spatial generalization. They establish no upper bound on what another encoder or decoder could recover.

## Physical calculation and verification

- [Photodiode model](pixel/README.md) describes the nonlinear diode current, shunt, series electrode capacitances, access resistance, sign convention and recovery. The reference comparison uses 880 nm, 2 mW/mm² peak, 9.8 ms light and 30.2 ms recovery. These are numerical inputs. The circuit is checked against 84 ngspice cases. The full moving-scene audit includes 675 coupled frames, each with a second integration of work and losses.
- [Field solver](conductor/README.md) describes the layer dimensions, conductivities, finite-volume discretization, independent triangular elements, distributed charging and periodic 3D checks. A normal unit current leaves the tip and returns at its annulus. E is the negative gradient of potential. The viewer shows the magnitude of E or current density, or signed potential. Edge singularities, arbitrary reference potential and discretization limit local interpretation.
- [Interactive map](../../public/assets/retina-design/v1/array.mjs) samples each optical annulus, interpolates nonlinear current and residual charge, then sums signed radial fields. It uses isolated loads and superposition. A five-level grid with near-field corrections avoids direct evaluation at every sample. The [direct comparison](results/field-video-check.csv) uses 96 probes per case and the same four subpixel samples. Relative RMS discrepancy stayed below 1.6% for this test. This checks interpolation against the chosen quadrature. It excludes model, parameter and quadrature uncertainty.
- [Heat calculation](heat.py) integrates the homogeneous free-space Green function for a 2 mm square sheet of absorbed power. Assumed density 1,000 kg/m³, specific heat 3,848 J/(kg K), conductivity 0.56 W/(m K). At 50% absorption and uniform white projection the 2 mW/mm² case gives about 0.162 K at the center at the end of flash 75. The cycle-mean steady estimate is 0.245 K. This [comparison](results/heat.csv) omits perfusion, optical absorption at other depths, packaging and the rest of the eye. It cannot establish acceptable exposure.
- [Fabrication](fab/fab-traveler.md), [geometry](geometry.md) and [layout](layout/README.md) cover the proposed wafer sequence, section drawings, shunt and sidewall checks, release, witness structures and bench gates. The 26,245 addresses have been read back from the seven study layouts. Complete routing, foundry doping masks, process corrections, packaging qualification and design-rule approval remain open.

## What would change the recommendation?

1. Compare dark leakage, sheet resistance and contact impedance over multiple test coupons. Inspect each pillar height, remaining window, sidewall insulation, ring clearance and return isolation. A process that consistently shorts a return invalidates the current model.
2. Record loaded voltage and current under identical linear, thresholded and matched projected scenes. Map potentials versus position, spacing and angle in a characterized conductor. Measure current lost to the sides and compare against the [sidewall calculation](fab/sidewall.csv).
3. Include failures, point-spread, eye motion, surface tilt, curvature, nonuniform separation, glial layers, anisotropy and return coupling in a new comparison with measured distributions. Characterize electrochemical drift, corrosion, mechanical stability and heating independently.
4. Freeze the encoder and the readout before testing new scenes. Compare models with measured physiological responses and uncertainty in degeneration, cell survival and spike thresholds. A larger field, more pixels or more events alone cannot resolve the design choice.

## Reproduction

Use a clean copy of the repository. The study calculations do not run during the site build. The checked-in tables include the original numerical outputs. Rebuilding analysis files writes into this study directory. Raw working files, geometry matrices and video intermediates require several GB of temporary storage.

From the repository root run the ordinary site tests and the checks for the published files.

```sh
npm ci
node --test tests/retina-design.mjs tests/vision-laboratory.mjs
node docs/retina-design/check-cad.mjs
npm run build
node scripts/verify-retinal-build.mjs
node scripts/verify-prima-build.mjs
```

Use Bash for the following commands. The calculation used Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, Pillow 13.0.0, Node.js 24.24.0 and FFmpeg 7.1.6. Slight differences in decoders and floating point libraries can affect the last digits. From this repository's root, rebuild the search and replay tables in the following order.

```sh
cd docs/retina-design
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 WORKERS=2
mkdir -p build
cp ../../public/assets/retina-design/v1/{array,drive,check}.mjs build/
python -m unittest conductor.test_solver pixel.test_pixel -v
python search.py
python cases.py
python stress.py
python heat.py
python clips.py
node movie-study.mjs
node drive-study.mjs
node build/check.mjs > results/field-video-check.csv
python collect.py
python decode.py
node reel.mjs
python reel.py
```

The first copy step ensures regenerated data and the runtime modules share a folder. Check that the selected row matches the S28 configuration in [spec.json](spec.json) before running comparisons. The web-ready data and results appear under `build/`. The film is written to `work/Retina-Design-Trials.mp4`. To reproduce the local circuit and its MP4s, first follow the [pixel](pixel/README.md) and [neural](neural/README.md) instructions, including the P40 case. The decoder uses the published replay when no local `neural/web/` exists. To score regenerated events, put the rebuilt film JSON files there first.

See the [field](conductor/README.md), [layout](layout/README.md) and [fabrication](fab/fab-traveler.md) notes for independent checks and additional dependencies. The website's live video processing runs locally. Selecting a file does not transmit its contents to a server.

For the sensitivity check and new-scene tests, continue from the study root after the camera runs. The P40 geometry stage uses the existing P40 coordinate array and the passive cable basis produced by the neural study. The control movie uses the raw stimulus frames and per-aperture irradiance arrays.

```sh
python stability.py
python neural/camera.py --geometry --ids P40
mkdir -p results/transfer
for scene in clockwork kitten rush-hour
do
    python -m pixel.clip --ids P40 --clip "$scene" --matched --out "results/transfer/$scene-field.csv" --waves "pixel/work/$scene"
    python neural/transfer.py --run "$scene"
done
python neural/transfer.py
python transfer_film.py
ffmpeg -ss 4.4 -i build/Retina-Decoder-Test.mp4 -frames:v 1 -q:v 3 -y build/Retina-Decoder-Test.jpg
```

The frozen readout uses the original spike table for training. For scoring from the published events alone, run `python clips.py`, `python decode.py`, `python stability.py` and `python neural/transfer.py` from the study directory. The new scene hashes are pinned in the transfer script. Recompute the inputs and check the sampling if FFmpeg versions give different decoded frames.

## Sources and scope

- [Holz et al., clinical study of PRIMA](https://pubmed.ncbi.nlm.nih.gov/41124203/) provides human precedent for a different subretinal photovoltaic device. F100 is a geometrical control with different electronics and site count.
- [Jensen et al., photovoltaic fidelity and residual tissue](https://pubmed.ncbi.nlm.nih.gov/42127969/) motivates the pillar comparison, layer spacings and axial voltage surrogate. The isolated returns, weighting, camera study and results here are specific to this implementation.
- [Huang et al., photovoltaic pixel circuits](https://pmc.ncbi.nlm.nih.gov/articles/PMC8364924/) and [Shin et al., shunt resistors](https://pmc.ncbi.nlm.nih.gov/articles/PMC12462637/) inform the electrical assumptions. Source parameters still require measurement on these geometries.
- [Lorach et al., thermal analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC4722897/) provides a more detailed ocular heating comparison. The simple homogeneous check here cannot replace a device-specific safety assessment.
- The chapter notes link additional papers, model provenance and verification records. Media credits and licenses are listed [per source](../../public/assets/vision-lab/v1/stimuli/CREDITS.md).
