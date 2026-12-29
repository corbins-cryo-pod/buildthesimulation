# Live cochlea

## One-hour build brief

Open the existing [Cochlear Implant Laboratory](https://buildthesimulation.com/simulations/cochlear-implant/). Inspect the array, spiral, nerve, response comparison and bench experiments before changing the entry view. Preserve the existing trials, specimen data, electrode solver, deep links and site typography.

Make a running, whole-organ experiment the first view. Show the full spiral beside 32 live traces, two recording electrodes and the local hair-cell response. Drive the soma lights, scope, recordings and exports with the same events. Build the time and recording code so the Vision Laboratory can supply its own cells and signals.

| Minutes | Planned work | Acceptance check |
| --- | --- | --- |
| 0–10 | Inspect existing views, geometry, solvers and data | Select any established G identifier |
| 10–25 | Carry hearing and nerve state across blocks | Block boundaries leave the result unchanged |
| 25–45 | Connect the live specimen, scope, electrodes and controls | Open without pressing Play, select cells in either direction and compare drive conditions |
| 45–60 | Verify acoustic, electrical and retinal results, build an offline copy and stage the site changes for review | Reproduce the checks below and keep the detailed lab accessible |

## Try it

1. Open `/simulations/cochlear-implant/` or `#live`. At 1/8 speed, the simulated tone sweeps down from 6.4 kHz to 160 Hz and returns. Watch the green portion of the strip move from base to apex. Blue identifies spontaneous spikes, green marks sound-driven events and amber marks electrical triggers. The light from an individual event lasts 4.9 ms of simulated time.
2. Choose **Pure tone** and **1,000 Hz**. Click a trace, a soma or a column in the strip. Use **Soma** and **Hair rows** to inspect the selected pathway. The three small plots show basilar membrane displacement, inner hair cell depolarization above rest, and expected evoked release per afferent. The displayed magnitudes are local peaks for that window.
3. Select **32 nearby** to compare adjacent fibers. **All turns** samples the spiral with a bias toward high spontaneous rates. It retains the selected fiber. On smaller screens a compact 32-row raster precedes the labeled scope.
4. Pause and change the selected electrode's threshold. The crossings change on the same waveform. Add or move an electrode to reproject the same stored spikes. In the display menu choose **32 contacts** for a virtual recording site 20 µm above every displayed soma. The selected E electrode sets the crossing threshold for this auxiliary bank.
5. Try **Silence** with and without spontaneous events. **Healthy** ignores the damage controls. **Residual** applies the hair cell lesion and the global survival mask. **Implant** bypasses the acoustic path and spontaneous firing. **Combined** delivers both inputs to each surviving fiber's recovery state. Select a contact on the carrier or in the stimulation panel. **One pulse** freezes the response 0.96 ms after the modeled threshold evaluation. A change to sound, damage or stimulation starts a new seeded run.
6. Switch **3D model** off for a full-width scope. **Cochlea**, **Hair cells**, **Nerve fibers**, **Neurons** and **Array** control the drawing independently. Hiding a layer leaves the stream and recording electrodes running.
7. Choose the 16-contact reference or one of the five named arrays. The selector displays the channel count and nominal insertion length. Numbering starts at the basal end. The selected profile changes the carrier, pads and stimulation coordinates. In Implant and Combined modes this starts a fresh run. The display uses the project’s implant profiles. The field calculation approximates each channel, including paired pads, with one 0.4 mm cylindrical band. It cannot predict device-specific clinical outcomes.
8. Scroll down to explore the middle ear, cross-section, hair cells, hair bundle and ribbon synapse. These models share one WebGL renderer and follow the live clock. The cross-section tracks the selected fiber. Each has its own camera and visibility controls. **Freeze** holds only the local model. **Detailed trial** opens its separate evoked experiment. The live stream pauses until you return with **Live cochlea**. **Compare spikes** and **Bench tests** retain the processor, active cable, scan and measured recordings.

Additional inputs include clicks, a modulated tone, three simultaneous tones, broadband noise and a local audio file. The first 30 seconds of a decoded clip are downmixed and looped in the browser. No audio is uploaded. The live model produces no speaker output.

## What the model represents

The full population consists of 3,500 inner hair cell sites, three rows of 4,000 outer sites, and 31,500 synthetic type-I-like afferents. Nine afferents per inner cell is a regular sampling rule. Each G identifier uses the fourth control point of its stored peripheral path as the soma. The display projects the existing fitted 3D spiral, with fewer peripheral lines drawn at low magnification. The illustrated central bundle does not add sources. The hair row close-up limits depth to the selected arc.

A 32 kHz acoustic solver advances the middle ear filters, coupled fluid and membrane motion, outer hair cell gain, inner hair cell transduction, calcium and a replenishing ribbon pool. There are **140 mechanical stations**, each shared by 25 inner cells. Hair cells display graded responses. Each afferent has its own random sequence, drive threshold and recovery state. Supporting-cell physiology, efferent feedback, type II fibers and patient-specific anatomy are outside this prototype.

For each 0.25 ms release bin, the probability of at least one synaptic arrival is `1 − exp(−rate × 0.00025)`. The simulation uses an integrated hazard and a binary search to skip empty intervals. It combines resting drive with sensitivity times the station's evoked rate. The source label is sampled in proportion to the two rates. At most one arrival per fiber per bin is represented. This discretization limits fine phase-locking analysis.

The five high, two medium and two low resting drives per group are assigned in a reproducible permutation. The assumed drives span 42–78, 2–16 and 0.10–0.48 events/s. Output rates differ because arrivals encounter the reduced nerve's threshold and refractory state. [Animal spontaneous discharge data](https://pubmed.ncbi.nlm.nih.gov/30135035/) and [recovery data](https://pubmed.ncbi.nlm.nih.gov/11669395/) motivate the assumptions. The two resting rate peaks and recovery measurements come from cat auditory nerve studies. The three classes, their proportions and the 0.25 ms event grid are model choices. Human spontaneous firing distributions remain uncertain.

Stimulation uses the existing finite-contact field and 21-node passive cable transfer at a single selected contact. Each biphasic pulse uses two 40 µs phases and an 8 µs gap. Pulse evaluation occurs at the end of the first phase. The electrical and acoustic drives share the existing reduced neuron with an absolute 330 µs refractory interval and a 410 µs recovery time constant. The separate 65-compartment active nerve experiment remains available for selected-fiber checks.

Each spike in a fiber row appears as one vertical mark at its event time. Each E contact sums signed, distance-weighted templates over a 115 µm radius using a 24 µm core and a 42 µV reference. The traces sample at 20 kHz with a 1 ms crossing holdoff. These are illustrative extracellular voltages. No amplifier noise, recording artifact from stimulation or axon-orientation field is included. Moving an electrode recomputes its displayed history. A pulse-colored event identifies the final trigger in the combined model. It cannot establish what that fiber would have done under a different stimulus.

## Shared engine

| File | Contract |
| --- | --- |
| `src/lib/sensory/stream.js` | Stable integer source IDs, ordered typed events, independent graded sample planes, time in integer µs and half-open blocks. The cursor never outruns computed events. |
| `src/lib/sensory/recording.js` | Contact weights in millimeters, fractional-sample spike templates, threshold crossings and named CSV channels. |
| `src/lib/sensory/scope.js` | Labeled waveform, contact and raster displays. The host supplies IDs, labels, colors and selection callbacks. |
| `src/lib/sensory/vision.js` | Convert the existing Vision Laboratory trial into blocks. Preserve the original cell identifiers, missing graded values and actual spikes. |
| `src/lib/cochlea-lab/live/` | Cochlea-specific morphology, transduction, trial controls, 16 ms worker blocks and rendering. |

The live worker fills the first 100 ms before starting the scope. It keeps a bounded lookahead and a 550 ms rolling history, rounded to block boundaries. Seeking is local to that history. On a slow computer the clock waits for the next computed block. It never fabricates spikes to meet a display rate. Spike times CSV includes the 32 displayed units. All fibers CSV includes zero-count and removed fibers. Contact CSVs contain the 20 kHz voltages and crossing flags.

For the retina, supply an existing Vision Laboratory trial to `visionBlocks(trial)`. Append each block to `new SignalWindow(trial.n)` and advance its cursor. The adapter carries voltage, release, incident light, activity and spike times at the retinal solver's own resolution. It omits the duplicated endpoint and converts fractional milliseconds to the nearest microsecond. The next retinal step is a continuous retinal producer and a retinal display. This change leaves the Vision Laboratory page untouched.

## Verification

From the repository root, after installing the site's dependencies, run

```sh
node --test --test-concurrency=1 tests/cochlea-*.mjs tests/sensory-stream.mjs
node scripts/cochlea-live-audit.mjs
node scripts/cochlea-live-offline.mjs Cochlea-Laboratory.html
```

The [reference output](live-validation.json) contains counts for nine acoustic runs and recruitment for all 16 contacts, three return patterns and four modeled current settings. To reproduce it, redirect the audit command’s standard output to a new JSON file. The progress log goes to standard error. Counts are conditional on the model and fixed seed.

The optional browser check uses Python Playwright and Chromium. Run `python scripts/check-cochlea-live.py Cochlea-Laboratory.html` for the standalone copy or give it the preview URL. It exercises the live controls and downloads with WebGL disabled.

The offline builder uses esbuild from the site toolchain, the page template and all 19 prepared cochlea assets. Open the saved HTML directly in a modern browser with workers and gzip decompression. The original detailed 3D chapters require WebGL 2 and retain their reference stills when unavailable. Links to separate site pages and research articles require internet access.

**Earlier browser checks** on the tabbed prototype covered the standalone file and a focused Astro build of the laboratory. The default page opened without a click, the same selection carried into Nerve, and all original WebGL and bench chapters opened and returned to the live view. The tests included a local audio clip, the four hearing modes, four CSV exports, electrode thresholds, both themes, deep links, and viewport widths from 320 to 1,380 pixels. In a headless Chromium run the 1/8× playhead advanced from 0.306 to 15.465 simulated seconds during 123.2 seconds of wall time while switching through the three scope modes. History including lookahead stayed below 0.75 seconds. This test does not establish a guaranteed real-time rate.

**Model checks** use seed 8713 and 57 dB SPL unless otherwise stated. These comparisons test numerical consistency. Clinical validity remains unestablished.

| Test | Result |
| --- | --- |
| Population | 31,500 distinct soma positions mapped to the stored paths. Exactly 15,500 hair sites. |
| Continuous state | Split and unsplit inputs agreed for pressures, mechanical and receptor outputs, spike times, identities and triggers. |
| Quiet, 1 s | Mean output rates by class were 56.32, 8.79 and 0.294 spikes/s. Disabling spontaneous arrivals in silence gave zero spikes. |
| Pure tones, 240 ms | Inputs of 500, 1,000 and 4,000 Hz peaked at stations centered on 480, 941 and 3,891 Hz respectively, measured by sound-triggered events. |
| Two full sweeps, 3.2 s | 3,596,333 events across 30,310 responding IDs, including 247,224 sound-triggered events. At most 35 consumed blocks remained in the rolling window. |
| Reference implant trial | At C14, 220 µA, 200 pulses/s, monopolar return and 91% survival, all 64 pulse times and 44,608 emitted spikes matched the existing 320 ms solver by ID and microsecond. |
| All array contacts | All 192 isolated-pulse cases passed. Across each contact and return, zero current evoked no events and the same recruited IDs remained active at successively higher current settings. At 220 µA the recruited populations ranged from 568–876, 544–1,269 and 544–2,080 for monopolar, partial and tripolar return respectively. These counts include recruitment around the returns. |
| Vision Laboratory letter F | 9,939 cells, 45,837 spike events and 300 stored time frames for each of the four graded signals matched the source after conversion. The terminal sample at the next interval’s boundary was excluded. |

The checks use the same neural and field assumptions as the original lab. For the underlying sources see [anatomy](ANATOMY_SOURCES.md), [implant](IMPLANT_SOURCES.md) and [validation](VALIDATION.md).

## 3D anatomy and spacing review

Open **Anatomy** to identify structures on the running organ. The basal cut shows the two perilymph spaces and the intervening cochlear duct. The upper wall is translucent. **Top** looks down the modiolar axis. Clear **Cochlea** to hide the wall. **Soma** selects a 60 µm slab centered on the chosen cell and sorts its somas by depth. The entire population continues to run while viewing that slab. **Hair rows** aligns with the local 3D tangent at the chosen hair cell. Its support mosaic and stereocilia are schematic. A narrow screen uses shorter labels.

The 641 live sections use the same coordinate frames as Spiral. The previous live display drew a 270–490 µm ribbon. The revised view uses the detailed chapter’s 140–430 µm basilar width, centered on the fitted path. The reference carrier uses 681 sections and the detailed model's tapered radii of 140 to 88 µm. Each of the 16 bands spans 0.40 mm and is 15 µm proud at its middle, with a center pitch of 1.20 mm measured along the carrier. The carrier surface uses a depth buffer. The other tissues use transparent overlays to expose the activity. Geometric contact sites are unchanged.

Run `node --test tests/cochlea-geometry.mjs` to repeat the geometry checks.

| Quantity | Calculated from model coordinates |
| --- | --- |
| Organ of Corti reference path | 35.038 mm over 2.66 turns |
| Spiral ganglion centerline | 16.462 mm |
| Minimum 3D soma center spacing | 24.201 µm across 31,500 somas |
| Median neighbor spacing along inner row | 9.918 µm |
| Median neighbor spacing along outer rows 1, 2, 3 | 8.961, 9.004, 9.048 µm |
| Peripheral endpoints | All 31,500 match their assigned inner cell's basal anchor within 0.001 µm, a numerical registration check |
| Carrier arc | 21.9998 mm from the sampled body. All 16 band centers coincide with the solver coordinates. |

[Kawano, Seldon and Clark](https://pubmed.ncbi.nlm.nih.gov/8800056/) reported means of 35.58 ± 1.41 mm for the organ of Corti and 15.98 ± 1.33 mm for the center of Rosenthal’s canal in eight adult male cochleas. Individual ears and definitions vary. [Other human measurements](https://pmc.ncbi.nlm.nih.gov/articles/PMC9643346/) give a shorter mean canal length of 14.57 mm. The [US Army ear anatomy reference](https://usaarl.health.mil/assets/docs/hmds/Section-15-Chapter-8-Ear-Anatomy.pdf) describes the shallow inner and chevron-like outer bundles. The central axon trajectories, support tiles, cell shapes and cut surfaces are illustrations. The reported precision describes the synthetic geometry. It does not establish individual anatomy, contact clearance throughout a real ear, or physiological accuracy.
