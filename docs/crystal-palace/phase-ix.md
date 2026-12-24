# Crystal Palace, Phase IX

## Try the five instruments

Open the [model archive](https://buildthesimulation.com/simulations/equipment/models/?show=phase-ix&id=04-06) and choose **Phase IX instruments**. The Audit tab names the part that moves, gives the limits of the simulation and opens a work order. Workflows lists the incoming and outgoing article envelope for each converted stop. The export includes the model landmark, dimensions, support margin and any restriction on motion.

Start with [the three-site cuff](https://buildthesimulation.com/simulations/foundry/bench/?probe=05-3). **AUTO** runs the order. **ONE** runs a single stop. **Follow workpiece** is a desktop and touch camera that follows the same article. Drag to orbit, then choose **Return to controls** or **Recenter**. On the Labcoter this view cuts through the housing to reveal the tier. In VR the headset controls the view.

| Station | Example work order and stop | What to observe | Original receiver visits | Other fixture visits |
| --- | --- | --- | ---: | ---: |
| 03-08 · Labcoter | 05-3, 2 | Lid lifts, article clears the rim, descends onto the upper tier and leaves through the reopened lid | 5 | 7 |
| 03-01 · BJD 1800 | 05-3, 3 | A 100 mm slide insert moves with pocket 1 between the preparation and chamber positions | 6 | 5 |
| 04-06 · Wet bench | 05-3, 7 | The separate tile turns a quarter turn before receiving the strip, passes through the dry gauge and lifts it out | 17 | 4 |
| 03-12 · Harrick | [12-wire150](https://buildthesimulation.com/simulations/foundry/bench/?probe=12-wire150), 3 and 8 | The external visor opens and closes over the slide. Floor preparation and cap preparation are separate events | 11 | 0 |
| 05-07 · Summit | [03](https://buildthesimulation.com/simulations/foundry/bench/?probe=03), 17 | The drawer rolls out and the selected path drives a two-terminal sweep under the original probe arms | 9 | 2 |

Work orders resume from storage on this browser and origin. A link cannot bypass an earlier operation. To compare the same experiment after reload, check the serial, station, channel, controls and readings under **Local activity**. Existing filed visits retain their original evidence. A previous fixture run does not acquire a new instrument reading retroactively.

## Operating the workbench

In manual mode, transfer the part from the left rest to the right, press **LOCK** and wait for travel to finish. Zero **ALIGN**. **PANEL** exposes the original guided controls. Choose **Operate by hand** there to follow individual controls. **RUN** assists the remaining sequence. On the Summit, **HI**, **LO**, the voltage selector and **SWEEP** also support separate manual requests. Release the lock and park the article after filing. Releasing before a run opens the receiver without filing an operation. A held or missing receiver prevents the work order from advancing.

The 64D reference now uses original receivers at 2, 5, 6, 14 and 17. The 150 mm wafer at stop 3 still exceeds the BJD pocket. The bench records a handoff there. The 64D map is a projection of all paths. At stop 17 the contact adapter represents one selected path, with two pads 1 mm apart. The original solver uses that path's series resistance or a disconnected net, verifies both landings and limits its own voltage sweep. A disconnected path has zero current. The traveller's bias point and AC predictions remain separate from the original instrument's swept result.

## Evidence and limits

The 29 configurations still contain 346 stops. Original receiver use rises from 72 to 120, including 49 locating or slide inserts. Added or shared fixtures fall from 159 to 111. All 115 record-only visits remain. At these five stations the 18 other fixture visits explicitly disable original model motion. The ordered routes keep each decision and its raw fit status.

The displayed envelope covers both article states at the catalog dimensions. Plan margin is the minimum rectangular edge margin or radial margin to the support edge. Zero margin indicates a nominal match without tolerance. The 145 × 105 mm turned tile has 2.5 mm minimum clearance in its 160 × 110 mm opening. The BJD insert has 2 mm radial clearance. The two sealed exhibits use their own external gauges. Neither gauge demonstrates a chemical process. The Labcoter's original mask exercise is a reference, independent of the dry article.

The existing Foundry models calculate layer geometry, path resistance, defects and channel responses using the work order's settings. Route history stores the filed material delta and geometry with the instrument evidence. The microchannel model records floor and cap preparation separately from lamination. It does not infer adhesion strength. These are simulation checks, with no equipment calibration, process qualification or hardware headset validation.

## Reproduce

From a checkout with dependencies installed, run the following commands.

```sh
node scripts/unpack-equipment-revisions.mjs
node --test --test-concurrency=2 tests/probe-*.test.mjs tests/instrument-probe.test.mjs tests/equipment-archive.test.mjs tests/equipment-functional-audit.test.mjs tests/palace-station-unification.test.mjs
npm run build
```

The geometry tests measure all 96 incoming and outgoing solids, check missing parts, sample approach paths and exercise the guards. The room tests use the scene graph, ray selection, route state and browser-storage substitutes. For a browser check, run the three work orders above, reload after a filed operation and compare its recorded serial and result. In a physical headset check access to the gauges on the operator's right and the Summit controls at both seated and standing eye heights.
