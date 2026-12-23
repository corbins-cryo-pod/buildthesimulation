# Crystal Palace, Phases VII and VIII

Phase VII checks every installed station against its source models, controls and assigned work. Phase VIII gives each instrument one station identity and one active set of controls. Seven instruments now reuse part of the installed model during a workflow. Most of the remaining phase instruments still require separate mechanical geometry.

## Where to start

On a build of this branch, open **Equipment register → Model archive** at `/simulations/equipment/models/`. Select **Equipment audit** to see the whole laboratory. Open a station’s **Audit** tab to inspect its findings, equipment versions, proposed acceptance test and workpiece handling. The filters below are also shareable URLs.

| Open this path on the site | What to inspect |
| --- | --- |
| `/simulations/equipment/models/?audit=03` | All 18 stops of the Masmanidis 64D reference route, with the receiver and evidence for each stop |
| `/simulations/equipment/models/?show=assembly-hybrid&view=phase&pair=1` | Seven instruments that share installed supports with the moving assembly |
| `/simulations/equipment/models/?id=02-01&view=phase&bench=lift` | The aligner, its working controls and the support underneath |
| `/simulations/crystal-palace/?route=signal&stop=2` | Generator output, waveform, amplitude and frequency |
| `/simulations/crystal-palace/?route=lift&stop=12` | The same patch lead and scope with the device load |
| `/simulations/foundry/bench/?probe=03` | Focused 64D bench, including the workholder at stop 14 |

**Track changes** saves or imports a baseline. The next comparison reports changes in files, previews, controls, route configuration, station definition, audit findings and catalogue data. Older snapshots compare only the fields they contain. The version history includes the checked-in ledger and additional Git revisions when the checkout contains them. Export the station inventory and ordered Foundry stops separately. Both respect the current selection.

## Work at a station

1. From an installed instrument’s operator panel, select **Workflows** and choose the route and stop. Separate entries represent repeated visits. The original controls remain available when you leave that workflow.
2. In the desktop or touch Palace, select **Controls**. **Mechanisms** shows the moving assembly. **Installed** shows the installation at rest while the same workflow controls and readouts remain usable. Switch back to handle items or move the physical parts. In a headset, use the physical controls and operator panel.
3. For a continuity check, connect OUT 1 to CH 1 on the signal bench, enable output and change the frequency. Move to the lift-off scope. Change the termination and return to the signal bench. The generator settings, both cable endpoints and termination should agree. Each specimen supplies its own load.
4. To inspect an older run after confirming a new one, return to the station’s **Local activity** tab, choose **Show previous runs** and download the JSON. The browser stores a snapshot once and indexes it under the stations involved. A download is a record of the simulation. This release has no general import command for past experiments.

## What the counts mean

| Measure | Result |
| --- | ---: |
| Original and installed model pairs checked | 199 |
| Uniquely addressed mesh nodes in the working models | 21,493 |
| Specified room joints with matching grab geometry and viewpoints | 18 |
| Phase I–VI instruments and visits | 154 instruments, 187 visits |
| Phase interaction targets | 865 controls, 226 seats, 165 screens, 59 items |
| Stations without a phase or probe assignment | 34 |
| Foundry coverage | 29 routes, 346 stops |

The register groups stations by the first applicable finding. A station can have a successful operation and a record-only review on different routes. Count stop types from the ordered Foundry export. Camera tours never count as physical operations.

| Foundry handling | Stops | Evidence |
| --- | ---: | --- |
| Direct seating | 29 | The model follows the original receiver |
| Seating with a locating adapter | 43 | 35 slide saddles and 8 wafer locating plates on original mechanisms |
| Shared or added fixture | 159 | Workflow geometry supports the workpiece |
| Record only | 115 | 56 outside or unassigned steps, 47 reviews and 12 incompatible fits |

Original receiver coverage rose from 49 to 72 stops. The additions cover 14 Discovery V12 microscope visits, eight MA6 visits and one K&S 4523D visit. On the 64D route, four stops use an original receiver, ten use fixtures and four are records. At stop 14, select a channel before locking the board. The bonder uses the projected die pad and board finger spacing to register one dry pair. The remaining electrical paths are calculated by the device model. The exercise does not establish a connection, bond strength or independent electrical yield for all 64 channels.

## Ownership and remaining work

The station number joins package identity, original and installed geometry, mass, joints, route visits and the bench save key in `src/lib/crystal-palace/instrument-definitions.js`. The free instrument pauses and releases outstanding inputs when a phase takes ownership. A queued press cannot control an instrument behind a different assembly. A probe visit uses a temporary instance of the original program so the training exercise cannot overwrite a saved bench. Phase state and free-exercise state have separate persistence formats.

The seven shared supports are 02-01, 02-03, 02-10, 03-01, 03-03, 04-01 and 04-06. The loader checks named landmarks and vertical bounds before replacing the temporary base. It keeps the installed materials and scale, and leaves the working sockets, moving parts and control positions in their authored frames. A missing asset or failed check leaves the existing support in place. The other 147 phase instruments still switch between the phase assembly and the installed view. The remaining 45 instruments have no Phase I–VI assembly. Some of those participate in Foundry routes.

Active runs use local browser storage. Previous runs use IndexedDB. Private browsing, storage limits, clearing site data or switching origins can make these records unavailable. The archive cannot reconstruct runs discarded before this change. The cross-tab check protects against replacing a changed save. It does not merge experiments from different tabs.

For the next physical integrations, sort the audit by priority, group fixture stops by receiver, and check the original work envelope, the moving contact surface and the required clearance. Preserve the raw fit result when adding an adapter. Keep reviews and outside steps explicit. A station passes physical integration only after the carrier follows the receiver through travel, the original controls honor its interlocks, and a saved run recovers the same workpiece and readings. These software checks leave real instrument metrology and hardware headset testing open.

## Reproducing the checks

From the repository root, use the normal project dependencies. The browser checks require Python Playwright and Chromium. An installed executable can be specified with the optional `--browser` argument.

```sh
npm run build
node --test --test-concurrency=4 tests/{equipment-*,probe-*,crystal-palace-*,palace-*,research-bench-return,foundry-*,instrument-*,physics-*}.mjs
python3 scripts/test-room-instrument-controls.py --assets public
python3 scripts/test-room-instrument-controls.py --assets public --sessions --workflows
```

The Chromium control sweep samples reachable actions. The workflow check uses the real room, controls, reducers and browser storage with stand-ins for the navigator and installed renderer. It checks all 187 route visits, switches views, changes an output and verifies recovery after reload and reset. The chassis suite separately loads the seven actual GLBs, tests cancellations and asset failures, and checks unobstructed resting targets at 1.16 m and 1.62 m eye heights.
