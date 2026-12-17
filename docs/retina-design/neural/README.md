# From a pixel to a modeled axon

[Open the axon replay](https://buildthesimulation.com/simulations/retinal-implant/design/#axon) · [Design parameters](../spec.json) · [Recruitment table](../../../public/assets/retina-design/v1/neural/recruitment.csv) · [Landolt C comparisons](../../../public/assets/retina-design/v1/neural/letters.csv)

**What changes when the field is passed through retinal cells?** The wide video bench maps continuously varying extracellular voltages over a whole implant. Here, a separate local experiment applies each candidate’s field to the same 1,718 bipolar and 1,448 ganglion cells, then runs the Vision Laboratory network. Ganglion markers sit at modeled somas, and the bipolar map uses terminal locations. A raster mark records a simulated ganglion spike. Neither display predicts perceived brightness or visual acuity.

The camera experiment uses one clip from the wide bench. A separate series uses controlled patterns on the same 1,448 output addresses. Each experiment starts from an adapted network with unchanged photoreceptor input. The three spot trials share the same geometrical center, 880 nm illumination and modeled peak irradiance of 2 mW/mm². The 9.8 ms flashes start 40 ms apart. These are comparative simulation settings only.

## Camera to ganglion spikes

[Frame-by-frame table](../../../public/assets/retina-design/v1/neural/film.csv) · [Input and interpolation checks](camera-checks.csv) · [Bipolar-to-ganglion links](../../../public/assets/retina-design/v1/neural/contacts.csv)

The camera replay tests the first three seconds of [Approaching fish](https://commons.wikimedia.org/wiki/File:Ex1402-dive11_fish.webm) from NOAA Okeanos Explorer, released under CC0. A centered square projection spans 2 mm. The anatomical crop shown in white covers just 1.08% of this area. It is a registration guide. A field generated outside that window can still drive a modeled cell. The fixed window covers a small part of the scene as the fish approaches. No claim about object recognition follows from a spike count.

A 240 × 240 camera supplies 75 frames at 25 Hz. We apply the same linearized RGB luminance and camera-to-array sampling as the larger video bench. The optical blur has σ = 7.5 µm. The mean optical flux over each collecting annulus drives the pixel for 9.8 ms per 40 ms frame, with a 2 mW/mm² ceiling. The array base is 47 µm from the modeled INL edge.

* **Linear** preserves the camera’s linear luminance.
* **One-bit** switches to full output at a linear luminance of one third, before optical blur. We added this exploratory condition after observing the weak linear response. Thresholding can change both contrast and total exposure.
* **Matched** dims the entire one-bit frame by one factor chosen per device and frame. It equates the sum of incident power over collecting apertures to the corresponding linear run. All apertures on a given device have equal area. This controls full-array energy for that device. It does not equalize energy between devices, exposure in the retinal crop, voltage extrema or spike rates.

Each row reports the same 3 seconds of model time. Select a run to open its 75-frame H.264 export. An active axon has at least one spike in the interval. The peak is the largest absolute imposed shift among all 3,166 driven cells. No camera case reached the model’s ±12 mV numerical bound.

|Camera run|Pixels|Mean aperture irradiance (mW/mm²)|Peak (mV)|Active axons|Spikes|Spikes at 0.25 ms|
|---|---:|---:|---:|---:|---:|---:|
|[S28 linear](../../../public/assets/retina-design/v1/neural/S28-approach.mp4)|5,121|0.568|1.228|0|0|0|
|[P30 linear](../../../public/assets/retina-design/v1/neural/P30-approach.mp4)|4,437|0.570|1.707|0|0|0|
|[P40 linear](../../../public/assets/retina-design/v1/neural/P40-approach.mp4)|2,465|0.571|2.498|3|4|4|
|[S28 one-bit](../../../public/assets/retina-design/v1/neural/S28-binary-approach.mp4)|5,121|0.783|3.535|649|6,022|6,001|
|[P30 one-bit](../../../public/assets/retina-design/v1/neural/P30-binary-approach.mp4)|4,437|0.789|5.036|1,122|17,070|17,088|
|[P40 one-bit](../../../public/assets/retina-design/v1/neural/P40-binary-approach.mp4)|2,465|0.789|6.320|1,252|28,160|28,212|
|[S28 matched](../../../public/assets/retina-design/v1/neural/S28-matched-approach.mp4)|5,121|0.568|2.835|235|1,075|1,059|
|[P30 matched](../../../public/assets/retina-design/v1/neural/P30-matched-approach.mp4)|4,437|0.570|4.026|706|5,608|5,590|
|[P40 matched](../../../public/assets/retina-design/v1/neural/P40-matched-approach.mp4)|2,465|0.571|5.066|1,031|12,965|12,987|

The linear P40 response was confined to the first four frames, with spikes on three OFF cells. S28 and P30 were silent over the full linear run. Among the 67 S28 apertures centered inside the crop, mean irradiance was 0.685 mW/mm² for linear, 1.360 for one-bit and 0.977 for matched. The S28 one-bit result drops from 6,022 spikes to 1,075 when collected energy is matched. This partly preserves the increase over the silent linear case. A change in firing is compatible with redistribution of light over space and altered local contrast. It does not establish a better percept or a more effective implant. A study of spatial fidelity would need a much larger retinal region, additional clips and specimens, a prespecified decoder, and validation on independent inputs.

**Local light control.** We repeated the S28 calculation with a different constraint after observing the exposure difference. We dimmed the entire one-bit pattern to match the sum over the 67 aperture centers inside the marked window in each frame. The frame multiplier ranged from 0.426 to 0.912. The central mean remained 0.685 mW/mm², and the whole-array mean became 0.412 mW/mm². This supplementary simulation produced 230 spikes across 125 axons. Halving the nominal neural step gave 230 spikes across 125 axons. Matching a regional mean still leaves differences in which particular apertures receive light and in the fields from the surrounding array. [Summary](local-dose.json) · [Frame counts](local-dose.csv) · [Calculation](localdose.py)

### How the replay was computed

1. [Pixel currents](../pixel/clip.py) include all 5,121 S28, 4,437 P30 or 2,465 P40 coupled ports, including dark sites, with state carried across the 75 flashes. The two smooth phases have 21 and 61 samples respectively. Both one-sided values at 9.8 ms are retained. Each frame begins with the previous polarizations. The circuit uses an approximate reciprocal transfer operator for the array, with a single isolated pillar geometry underlying the field kernels.
2. [Camera projection](camera.py) evaluates the layered field per pixel at every quadrature site and soma. x is centered at 310 µm in the local tissue, and camera y increases downward. Every pixel contributes to each of the 16 cable modes. The projection cache uses float32. Dense multiplications, sums and passive recurrences use float64. Singular vectors of the 82-sample current covariance compress the temporal basis, with relative RMS residual below 0.00004%. The script compares against direct, uncompressed projections on 36 cells across five frames.
3. Separate cubic splines interpolate the smooth phases onto the 12.5 µs cable grid. At every 40 ms boundary, each previous modal state decays and adds to the forced response of that frame. [Held-out interpolation check](holdout.py) keeps only even-indexed dense-current samples in each phase and predicts the excluded odd samples with the coarser spline. This checks the temporal interpolation, independently of the low-rank compression. The maximum relative RMS discrepancy across held-out phases and runs was below 0.00043%. The same table compares frame exposure over the entire device and among aperture centers within the crop.
4. [Neural run](movie.cjs) loads a hash-checked copy of the Vision Laboratory engine. It increases the duration and sample-count limits in memory for this longer input. The physiology equations are unchanged. The 3.2-second simulation contains a 120 ms lead-in, one contiguous 3-second drive and an 80 ms postscript. Only spikes in the half-open interval [0, 3 s) from onset enter the replay. The imposed drive uses 5,551 knots plus a termination sample. Both bipolar and ganglion perturbations are enabled. Photoreceptors remain at background.
5. Each trial repeats with nominal neural steps of 0.5 and 0.25 ms, including stimulus knots. S28 matched produces 1,075 and 1,059 spikes respectively. Its whole-trial count changes on 22 cells. In the P40 one-bit run, 252 cells change whole-trial count and 5,280 of 108,600 cell-frame counts differ even though total spikes differ by only 52. Near-threshold timing and individual identifiers warrant greater caution than population sums. The study includes one deterministic network and one clip per condition.
6. [Replay packaging](film.py) stores the signed terminal shift of greatest magnitude at any sampled knot in each 40 ms bin. Each voltage map file contains 75 × 1,718 little-endian signed 16-bit integers in microvolts, frame first. The viewer uses a common signed inverse hyperbolic sine scale from −12 to +12 mV with a 0.1 mV transition. The separate raster preserves every spike time to 0.01 ms, keeping events on their original side of frame boundaries. The maps show one frame’s worth of activity and cannot assign a spike to a specific preceding flash.

The terminal map places each marker at the mean x and y of all outgoing graph contacts for a bipolar cell. The ganglion map uses soma coordinates. Selecting a soma outlines its direct bipolar inputs. The 5,100 connectivity rows include the synthetic edge weight and contact position, with x relative to the field center and z in the original tissue convention. The overlay omits inhibitory pathways and indirect inputs. The full simulation retains them. The colored input marker describes an imposed electrical perturbation, with no inference that the cell or synapse caused a particular spike.

## Controlled spot comparisons

At a base-to-inner-nuclear-layer distance of 47 µm, the combined drive at bipolar terminals and ganglion somas gave the following results. Each number under a stimulus is a count of distinct ganglion cells with at least one spike. The last two columns describe the moving stimulus.

|Design|One lit pixel|120 µm spot|Moving spot|Spikes|Cells reaching the ±12 mV bound|
|---|---:|---:|---:|---:|---:|
|F100|286|293|856|1,232|0|
|F40|0|0|0|0|0|
|P60|213|682|1,193|2,620|114|
|P40|67|497|994|1,931|2|
|P30|2|479|980|1,716|0|
|P20|0|143|435|440|0|
|S28|0|399|897|1,387|0|

The S28 single-pixel peak perturbation of 1.654 mV produced no spikes. The same array reached 6.522 mV for the centered spot covering portions of 19 collecting apertures. A pixel count therefore gives no direct estimate of the number of independent neural channels. This deterministic response is especially sensitive to assumed cell excitability near threshold. The P30 single-pixel calculation changes from two responding cells at the usual time step to three at half the step.

With the moving spot, S28 produced 1,395 spikes with perturbations restricted to bipolar cells. Perturbing ganglion somas alone produced zero. With both populations perturbed, 22 axons had counts that differed from the sum of the two restricted runs. Subthreshold perturbations can change the result when synaptic input is present. A zero count in the ganglion-only run cannot exclude direct stimulation in a real retina. Axon initial segments lack active electrogenesis in the model.

## Local stimulus definitions

* **Single pixel.** The central photosensitive annulus is fully illuminated. Other annuli receive zero light. Total collected light varies across designs. Treat this as an addressability challenge with ideal spatial targeting.
* **Fixed spot.** A circular 120 µm diameter uniform aperture is centered on the central pixel. The flux fraction at each pixel equals its collecting area inside the spot divided by total collecting area. Two analytic circle intersections subtract the central obscuration.
* **Moving spot.** Five 120 µm spots have center coordinates x = −100, −50, 0, 50 and 100 µm with y = 0. The diode voltages, passive compartments, synaptic filters and ganglion states carry between flashes. No frame is an independently reset trial.
* **Letter.** A Landolt C, 120 µm outer diameter with a 24 µm stroke and a 24 µm opening, faces right, up, left or down in the implant plane. Four separately initialized flashes use the same peak irradiance. A Gaussian with σ = 7.5 µm blurs the mask. The optical integrator samples a 0.5 µm image grid and averages intensity over each photosensitive annulus with 20 Gauss nodes in radius squared and 160 angular positions. Refinement uses 0.25 µm, 32 nodes and 256 angles. The two spot masks and single-pixel test deliberately omit this optical blur.

The C challenge uses the same physical target for every pitch. Axon counts are compared at each of 37, 47, 57 and 70 µm. The two-axis coordinates refer to the implant plane. A common set of activated axons can respond with different counts, even with substantial overlap. The CSV records both set overlap and count changes. Jaccard overlap equals the number active in both trials divided by the number active in either trial. It is undefined when neither trial evokes a spike. The comparison includes no noise distribution, decoding model or human behavioral task.

[Alignment test](alignment.csv). The C is also displaced 14 µm from center in six directions separated by 60°, with the array and cells held fixed at the nominal 47 µm gap. Reversing the centered opening from right to left changes 114 counts on S28. Across the six offsets the result ranges from 109 to 121 on S28, 91 to 113 on P30, and 8 to 63 on F100. These numbers are sensitive to position, aperture exposure and the generated cell layout. They do not measure a recognition threshold.

## Signal path for the controlled patterns

1. Generate the local portion of the triangular lattice from the common design geometry. Use the [layered field model](../conductor/) and the [pixel circuit](../pixel/) to get the extracellular potential per microampere and the signed transient at each illuminated pixel. Coordinates are relative to the inner retinal patch center at (310, 0) µm. Its source receptor crop spans 270 × 160 µm. Ganglion cells and their processes can extend outside that crop. Depth in the field kernel equals the base-to-INL distance plus 162.1 µm minus the original tissue depth. The nominal 47 µm distance leaves 12 µm above a 35 µm pillar.
2. Load the Vision Laboratory’s [original reduced cable table](../../../public/assets/vision-lab/v1/fields/METHODS.md). It encodes 110,922 quadrature sites derived from 503,498 retained tree segments. For each site and driven pixel, subtract the extracellular potential at its soma. This removes the unobservable uniform voltage offset. Multiply each difference by the 16 signed cable coefficients and sum by cell. The resulting 16 time constants span 1.8 µs to 14 ms.
3. Convolve every source waveform with each first-order cable mode. Source values on a 12.5 µs time grid have separate one-sided samples at the light transition. For interval length Δ, mode time constant τ, h = Δ/τ, a = exp(−h), b = (1 − a)/h, the update for a linear current segment is `y₁ = a y₀ + (b − a) I₀ + (1 − b) I₁`. Sum the projected contributions. Identical optical input histories may share a waveform because the field and cable projection are linear. Physical pixel circuits are nonlinear and retain charge.
4. [trial.cjs](trial.cjs) hands the imposed terminal and soma shifts to the unmodified [VisionPhys solver](../../../public/assets/vision-lab/v1/phys/engine.js) in the same order as the 9,939 graph cells. It uses 236 voltage samples for one flash and 472 for the moving stimulus, including a zero endpoint and concentrated samples at transitions. After 200 ms for one flash or 300 ms for the five-flash train, the residual tapers over 4 ms. The largest remaining magnitude over the spot tests before this taper was 0.0106 mV. The simulation clock advances for 1.2 s from its adapted background. The displayed time starts at the first flash, 120 ms into the simulation. The display extends through the last event or the full frame sequence, whichever is later.
5. The local neural network uses 0.5 ms steps with additional stimulation knots and interpolated spike times. The ±12 mV guard limits imposed perturbation individually. It has no safety interpretation. [Circuit details](../../../public/assets/vision-lab/v1/phys/METHODS.md) include bipolar release, inhibition, gap junctions, membrane filters and reset dynamics. ON and OFF labels designate model cell classes. The sign of the imposed field can recruit both classes simultaneously.
6. Evaluate three perturbation assignments for each spot test. The combined assignment enables both target populations. The other two enable just the bipolar terminals or the ganglion somas. Synapses continue to operate. A fourth, all-zero control is identical across designs at fixed timing. Three sham runs are reused across the 84 input–design–distance combinations. No sham spikes occurred. For the Landolt C challenge, all 112 trials enable both populations.

**Reading the spot figures.** The spot replay shows a fixed 16 ms persistence for recent spikes. “Show full trial” colors any cell with an event, independent of the cursor. In the raster, left to right is increasing time and top to bottom is increasing soma x. The small white circle selects the ganglion ID, which is stable across all designs. Select a spike to inspect its time. The event export includes one row for every spike and an empty time for a silent axon. Times are rounded to 0.01 ms for display. This is a numerical reporting interval, with no corresponding claim of biological precision. “Make video” records only a rendered canvas locally using supported browser codecs. Playback intentionally slows tissue time. The CSV provides the quantitative record when display frames are dropped.

**RMS offset.** For every spike within a presented frame, take the squared Euclidean distance from its soma to that frame’s nominal spot center. Average over spikes then take the square root. The result combines anatomical soma displacement, the field footprint, latency across frame boundaries, and cropping of the local network. The output does not establish optical localization precision.

## Verification and limits

* [Full-tree comparison](cable-check.json). A separate calculation reassembles 25 passive trees with 9,868 nodes and diagonalizes each weighted cable Laplacian. It uses every eigenmode, an independent 6.25 µs current grid and FFT convolution at 75 common output times in the first 40 ms. Across the seven center-pixel geometries at 37 and 47 µm, the pooled RMS voltage error per case ranged from 0.144% to 0.170% of full-tree RMS. The largest absolute difference was 0.0308 mV. This checks the reduction with the same imposed electrical field. The underlying anatomical assumptions remain unvalidated.
* [Time refinement](../../../public/assets/retina-design/v1/neural/study.json). At 47 µm, halving the current interval changed the calculated passive voltages by at most 0.000004 mV. Halving the nominal neural time step changed the count on as many as ten axons in a trial. This is sufficient to affect sparse outcomes. Deterministic trials do not measure biological variability.
* [Mutual coupling](coupling.csv). The spot and letter replays solve pixel circuits independently, then sum their fields. An auxiliary calculation connects each port to all the others through the reciprocal transfer estimates from the single-pillar solution. A finite region surrounding the illuminated sites includes a two-pitch dark border. The nonlinear equations use the [same coupled-port solver](../pixel/coupling.py). For this check the signed mean current per 12.5 µs interval comes from the change in stored electrode charge. The passive solver uses that piecewise constant current. This differs slightly from the linear interpolation in the primary runs. For S28 moving stimulation at 47 µm, the 153-port calculation changes 897 to 874 responding axons, 1,387 to 1,325 spikes and the count on 62 axons. P20 changes from 435 to 321 active axons. [Doubling the dark border](guard.csv) changed the number active by at most one over the 21 cases. The coupling approximation still lacks a fully resolved multi-pillar field solution and nonuniform contact current distributions.
* The simulated patch is human-inspired and synthetically connected. It does not recreate a particular patient’s anatomy, glial barriers, local cell loss, membrane channels, measured threshold distributions or network remodeling. Somatic spike times omit direct axon initiation, optic nerve conduction and visual interpretation. An empirical comparison would need independently measured electrical waveforms, multi-electrode recordings from a characterized retina, repeatability observations and matched tissue geometry.

## Literature behind the comparisons

* [Maximizing the fidelity of a photovoltaic subretinal prosthesis for human patients](https://pmc.ncbi.nlm.nih.gov/articles/PMC13273364/) compares electrode geometry, debris distance, bipolar drive and Landolt C patterns. This local network experiment has different electrodes, independent returns, timing and readouts. Published acuity estimates are not transferred to these models.
* [Boinagrov et al., 2014](https://doi.org/10.1088/1741-2560/11/2/026008) measured direct and network-mediated activation with synaptic blockers. Our selective perturbation assignments are computational controls, so a latency alone cannot prove a biological route.
* [Photovoltaic Restoration of Central Vision in Atrophic Age-Related Macular Degeneration](https://www.aaojournal.org/article/S0161-6420%2820%2930189-5/fulltext) reports an actual human PRIMA trial. F100 is a modeled geometry control. Its single-diode circuit and ring return differ from the clinical device.

## Reproduce the study

Use Python with NumPy and SciPy and a recent Node.js with ES module support. From this directory, the following commands keep intermediate work in `work/` and write new web tables there. The coupled check writes its small summary in this directory. Rerunning the full cable check replaces `cable-check.json`. With `--resume`, only reuse matching intermediate files from the same code revision.

```sh
python run.py
python run.py --export --web work/rebuilt
python couple.py --web work/rebuilt
python couple.py --web work/rebuilt --guard 4 --output guard.csv
python run.py --export --web work/rebuilt
python letters.py --web work/rebuilt
python alignment.py --web work/rebuilt
python validate.py --web work/rebuilt --full
```

For the checked-in assets, run `python validate.py --web ../../../public/assets/retina-design/v1/neural`. Event files store sparse arrays of an index into the soma-x ordered table in `study.json` followed by times in hundredths of a millisecond. They support exact model identifier lookup. The CSV download maps the indices back to the original ganglion IDs.

### Rebuild all nine camera trials

These commands use the published design tables in the repository, the Vision Laboratory media and the local spot output above. The reference run used Node 24.24, NumPy 2.3.5, SciPy 1.17.0, FFmpeg 7.1.6 and Playwright 1.62. It requires several gigabytes of temporary disk space, Chromium, libwebp, libx264 and ffprobe. The projection step checks the decoded RGB24 clip hash. Changes in FFmpeg decoding may require rerunning the input verification. Start in this directory.

```sh
cd ..
python clips.py
python -m pixel.clip --ids P30 S28 P40 --waves pixel/work
python -m pixel.clip --ids P30 S28 P40 --binary --waves pixel/work/binary
python -m pixel.clip --ids P30 S28 P40 --matched --waves pixel/work/matched
cd neural
python camera.py --geometry --motion --refine --web work/rebuilt
python camera.py --binary --motion --refine --web work/rebuilt
python camera.py --matched --motion --refine --web work/rebuilt
python film.py --web work/rebuilt
python holdout.py
python localdose.py
node stimulus.mjs work/rebuilt
cp ../../../public/assets/retina-design/v1/neural/movie.js work/rebuilt/
python render.py --web work/rebuilt
python validate.py --web work/rebuilt
```

[Camera sprite generation](stimulus.mjs) prepares the RGB display and a lossless mask. They serve as illustrations in the player. Numerical inputs come directly from the uncompressed RGB24 stream. [Video export](render.py) uses a temporary loopback server and Playwright Chromium with the same JavaScript renderers as the web page. Pass `--browser PATH` for a separate Chromium executable. Each export encodes exactly 75 canvas frames at 25 Hz, 1280 × 720 pixels. The MP4 files compress colors and small details. The frame CSV, contact table, event files and microvolt maps preserve the numerical data independently.
