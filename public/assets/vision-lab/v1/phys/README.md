# Shared vision worker

`engine.js` exposes `VisionPhys`, the DOM-free neural solver. `relay.js` exposes `PathLab` for left-eye optics, quadrature, image sampling, linked cell IDs, spike arrival estimates and perturbation runs. Both support classic scripts or CommonJS. The physiology and worker require no third-party packages. The equations, changed conventions and biological limits are in [METHODS.md](METHODS.md).

## Browser setup

Serve the following URLs relative to the instrument asset directory.

- `common/eye.js` from Vision Laboratory optics
- `phys/engine.js`, `phys/relay.js`, `phys/worker.js` from this directory

Load the first three in order in the page or instrument module. The worker uses `importScripts` on those same assets. A blob worker can prepend them in order. Use the original cell ID order throughout.

```js
const P = globalThis.PathLab
const worker = new Worker('phys/worker.js')
let currentJob = 1
let trial
worker.onmessage = ({ data: msg }) => {
  if (msg.job !== currentJob) return
  if (msg.error) throw Error(msg.error)
  if (msg.data) trial = msg.data
  const cone = P.completeTrace(trial, msg.traces?.[366])
  const on = P.completeTrace(trial, msg.traces?.[5233])
  if (cone && on) console.log(cone.catchRate[110], on.spikes)
  if (msg.probe) console.log(msg.probe.potential[110])
}
worker.postMessage({ task: 'init', g: graph, lean: true })
worker.postMessage({
  task: 'solve', job: currentJob, id: 366, ids: [366, 5233, 5235], s: { stim: 'F' }
})
worker.postMessage({ task: 'probe', job: currentJob, loc: [0, 0, 300], profile: true })
```

Keep the worker alive while inspecting the same trial. Use a new job number for every independent solve or next window. The worker serializes requests. An obsolete job cannot read traces from the new solution. A solve is synchronous within the worker, so coalesce superseded jobs in the page. A new initialization replaces both the tissue and any held state. Initialization has no reply.

| Task | Additional fields | Reply fields beside job |
|---|---|---|
| solve or run | s or settings, optional id and ids | data, optional trace and traces |
| read or trace | id and/or ids | trace for id, traces keyed by cell ID for ids |
| probe | loc [x,y,z], optional profile and opts | loc and probe, then a second message with loc and profile if requested |
| fieldMap | points, frame, optional q and opts | q, map |
| test | cut, optional q | q, diff with counts, shifts, receptor count, lost, gained, timing, changed, spikes and total |

On failure, receive `{job, task, q, error}`. For `test` use `{id, kind:'mask', radius:8}` or `{id, kind:'clamp'}` at one receptor. The comparative run retains the original starting state and the worker keeps the baseline. The mask is in upright source coordinates before the spatial blur. A hold removes the selected receptor's contrast only. For movies, the changed-receptor count compares every **saved** input time at 4 ms spacing. Comparisons cover the current window, including its release interval if present. Optical input interventions are unavailable in an implant trial.

### Memory and units

The transferred `data` object has `n`, `duration`, `frames`, `stride`, `stats`, `spikes`, `projection` and four Float32 matrices with index `frame * n + id`. At 9,939 cells and 301 times, these four matrices occupy about 45.7 MiB. Use the same arrays in every panel.

- `values` is dimensionless. It records receptor activity, graded state, or a bounded ganglion equilibrium drive before afterhyperpolarization. In the pulse experiment the ganglion drive also includes imposed polarization.
- `voltages` is the modeled membrane potential in mV, including ganglion resets. Müller and pigment cells have no modeled membrane value, stored as NaN.
- `release` is signed relative output. In the pulse protocol, bipolar output records R of the finite release model.
- `light` is signed contrast reaching each receptor after spatial, spectral and contrast factors. Other cells have zero here.
- `spikes[id]` holds event times in ms with substep interpolation. A receptor trace also contains the chemistry and current in pA. Pulse traces include `implant_mV` at the 4 ms display times. Use the interface plot or `VisionPhys.deltaAt(pulse,id,t)` for shorter features. The latter interpolates the packed shift before selecting a pathway.
- `projection` preserves `points`, `n`, `r50`, `r80` and `vals`. Use `data.light` for time-varying light. The projection values are a reference at 440 ms before the contrast knob and single-band scaling. For three primaries, points and radii show the green reference, and `stats.rgb` supplies per-band geometry and normalized row weights.
- `probe` returns arrays of `potential` in µV, `Ex, Ey, Ez, magnitude` in V/m and `t` in ms. The optional profile contains potentials for the same x,y at z = 0 to 330 µm in 5 µm increments. The field map uses a single integer display frame. Both refer only to the change in photoreceptor currents.

With `lean:true`, the solve transfers the four buffers to the page. The solve response may already include full traces for selected IDs. Later read responses omit the four transferred columns. Call `P.completeTrace(data,trace)` on each requested trace, even if the initial solve already included it. This is an idempotent local extraction and adds no new physiology run. Deployments without lean retain a second copy in the worker.

## Input conventions

`PathLab.normalize(s)` fills in defaults. Use `s.stim` as `'F'`, `'spot'`, `'reverse'`, `'ring'`, `'edge'`, `'field'`, `'grating'`, `'bar'`, `'photo'` or `'video'`. `stimulus` is accepted when `stim` is absent, with `letter` and `annulus` recognized as aliases. For a uniformly bright field use `field`. Positions and dimensions use µm. The bar radius is half-width and the annulus extends from one to two radii. Positive angles turn toward increasing y, clockwise on the upright source screen. Frequencies are in Hz and spatial period in µm.

`P.stimulus(s)(x,y,t=440)` samples the upright pre-optics signed target without exposure gating, spectral or contrast scaling. It returns relative luminance contrast even in three-primary mode. Preview code can use `P.visible(s,t)`, `P.frameIndex(s,t)` and `P.windowFor(s)` to show timing. Use increasing x to the right, y down in the input, and plot the inverted receptor display with both signs reversed. `P.optics(s)` returns a compatible EyeOptic configuration. `P.graph(g)` builds the direct-center table and routes. None of these helpers runs a new trial.

A picture is either an 8-bit RGBA array of 270 × 160 pixels or `{width, height, data, fieldWidth, fieldHeight}`. The latter two dimensions default to 270 and 160 µm. Pre-crop or resize to the intended aspect ratio. Alpha multiplies contrast, so transparency is neutral. Single-component gray accepts 8-bit linear values or floating-point linear values in [0,1]. Supply frame arrays in time order.

```js
const image = { stim: 'photo', photo: rgba, contrast: .8 }
const movie = { stim: 'video', video: { frames, fps: 25 }, contrast: .8 }
const colorExperiment = { ...movie, rgb: true }
```

The three-primary option applies only to photos and movies. It sets the single-band selector to white internally. Remove a previous `implant` field before calling normalize for a new visual trial. A normal video segment holds 19 frames from 120 ms until 880 ms. Omitting fps distributes supplied frames evenly across the active interval. With explicit fps, surplus frames are cropped and a short clip holds the last frame. Supported clips use 1 through 100 equally sized frames per call, at most 18 million pixels total.

### Continuous windows

The endpoint of each open interval is also the start of the next interval. Use the new interval's light at the boundary. Concatenate arrays without the earlier duplicate row and offset event times by 1,200 ms per interval. Keep background, time step, tissue, RGB mode and band unchanged. The solver carries its chemical, circuit and adaptation states plus the original probe baseline. It does not synthesize prehistory at a random seek. To seek to a window with adapted state, replay from an earlier saved boundary.

| 25 frame/s segment | carry | openEnd | Active interval in ms | Frames |
|---|---|---|---|---:|
| Standalone | false | false | [120, 880) | 19 |
| First | false | true | [120, 1200) | 27 |
| Middle | true | true | [0, 1200) | 30 |
| Last | true | false | [0, 880) | 22 |

```js
const first = { stim: 'video', video: { frames: sequence.slice(0, 27), fps: 25, openEnd: true } }
const last = { stim: 'video', video: { frames: sequence.slice(27, 49), fps: 25, carry: true } }
const a = PathLab.solve(graph, first)
const b = PathLab.solve(graph, last, null, a.trial.finalState)
```

The worker passes the end state automatically on a carry solve. `P.score` returns null for dynamic, reversed, three-primary and implant runs. Counts, raster views and receptor time histories are still available.

## Applying an isolated pulse

Compute the field response in the interface worker where the geometry and passive cable table are installed. Keep the full response separate from the optical trial object. The pulse contains only sampled shifts, timings, bounds and source metadata, so it can cross a worker boundary. The example assumes that `RetinaFields`, `VisionPhys`, graph and the generated axon data are already present.

```js
const config = RetinaFields.defaults('prima')
const S = RetinaFields.solve(graph, config, axons)
const pulse = VisionPhys.pulse(S)
pulse.pathway = 'network'   // or 'direct' or 'all'
postMessage({ pulse }, pulse.samples.map(a => a.buffer))
```

Then submit `{task:'solve', job, s:{stim:'F', implant:pulse}, ids}` to the physiology worker. The nominal target is ignored during this sensitivity study. `'network'` imposes shifts at bipolar terminals only, `'direct'` at ganglion somas only and `'all'` at both sites. All ordinary circuit connections continue operating. Choose the setting before posting the pulse to the solver. Pulse samples follow the original cell ID order. The absolute trial clock includes a 120 ms delay.

`trial.stats.implant` records source settings, mode, model, pathway, applied center phase charge in nC, sample count, onset and total imposed span including passive decay and a 4 ms taper. The reported bound is ±12 mV. `limited` counts affected cells among the enabled populations. `peakAbs` is the largest absolute passive sample across both populations before clipping. `tailAbs` is the largest absolute remaining bounded response at the end of the source interval. Neither the bound nor the event count constitutes a clinical threshold. Reproducing a patterned input also requires the original image, sampled time and image scale. They are deliberately omitted from the pulse metadata.

## Regression checks

The CommonJS checks use Node 18 or newer and the source workspace layout, with `../../vision` and `../fields` alongside these files. The primary code works as classic scripts in the packaged instrument. Smoke testing the worker requires Python Playwright and Chromium, optionally at the path set in CHROMIUM.

```sh
node compare.cjs
node projection-test.cjs
node rgb-test.cjs
node continuity.cjs
node coupling-test.cjs
node pulse-test.cjs --deep
node pulse-test.cjs --fallback
node pulse-grid-test.cjs
python browsercheck.py
python panelcheck.py
```

The continuity check creates a doubled-duration solver in memory for an uninterrupted reference. The coupling check uses a synthetic terminal ramp and a 50 µs direct phase. The full interface check uses the compressed cable table when available. Deep mode includes both pathway controls and step refinement. Fallback mode explicitly exercises the two-pole response. The grid check requires the passive cable table and estimates the sensitivity to interpolation. Browser checks include detached buffers, three traces, a depth profile, paired trials, moving input and a pulse. The panel check loads the linked instrument assets in `../app` and exercises the RGB and single-band readouts, continued video intervention, magnified pulse view and shift export.
