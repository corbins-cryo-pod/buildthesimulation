# Equipment reconstruction program

Baseline audited on 2026-12-27: main `c37757ce1bd773050bed17371b374ea3401a92ef`.
The coordinator should continue from the latest main, preserving this history;
this document describes the initial inventory and the new review contract.

## Initial inventory

- 199 unique station IDs in 16 research zones. The register, installed instrument
  package index and checked-in equipment model history have identical ID sets.
- The checked-in history records 408 per-station distinct original/installed file
  versions through its pinned revision. The Model Archive extends that history
  when newer Git metadata is available. 408 is **not** a count of machines.
- All 199 earlier revised packages are marked ready in their existing manifest:
  94 virtual exercises and 105 documentary models. Their limited evidence is
  separate from acceptance of the new program.
- All 18 original detailed prototypes remain at their permanent station URLs.
  The release manifest and every frozen HTML are unchanged. The existing
  `tests/equipment-prototypes-release.mjs` enforces the 18 file digests and licenses.
- Initial reconstruction status: one assigned reference station (08-02), zero
  newly accepted, 198 unstarted. Prior simulation results are not gate passes.

## Review directory

`/simulations/equipment/prototypes/` is the development index. It lists the
authoritative register and provides all-station search (including model-label
manufacturer/product-family text), zone, phase, status, visual evidence,
functional evidence, hand tracking, earlier scope, and workflow filters.
Filters are shareable by URL; the list works without JavaScript. The original
`#prototype-xx-xx` anchors remain.

One lazy inspection viewport uses the Model Archive's actual loader, published
GLB/GLB.GZ and orbit/picking viewer. It does not instantiate 199 WebGL contexts,
create generic thumbnail meshes, or pretend that a render is evidence of
manufacturer conformity. The exposed installed and original files are the
same as the archive. The standalone prototype is the detailed historical or
current accepted simulation; inspection is not operation. Standardized
front/rear/side/operator/cutaway renders and their independent reference
comparisons must be captured and recorded by each station's implementation
and reviewer; they are still outstanding.

The workflow totals use the same build-only route index as the Model Archive
rather than matching equipment names or conflating native receiver stops,
fixture stops, record-only stops, phase visits and camera tours.

## Persistent ledger

- `src/data/equipment-program/ledger.json` fixes the initial station sequence,
  dependencies, maximum four active assignments and reference release.
- `src/data/equipment-program/stations/<station-id>.json` contains a sparse
  station development record. Missing record means unstarted, with all 12
  evidence gates unassessed. Every station has a persistent queue entry. This
  avoids 199 duplicate boilerplate records while making uncertainty explicit.
- `src/lib/equipment-program.mjs` validates the exact ID sets, the phased
  ordering, duplicate ownership, status/evidence pairs, candidate paths,
  revision-bound reviews and the concurrency limit. The page and tests share
  this validator. When adding new equipment, update the queue and authoritative
  register/package/history/revision records together. A stale queue fails
  verification rather than quietly omitting a station.

Only the coordinator changes the queue or assigns owners. Use one unique
logical task owner and branch per active station. A station can require
multiple runs; keep the same assignment and resume its branch. Record the
candidate SHA when a real build exists; set `public:true` only when the stable
standalone route is included in the integration revision. Do not overwrite the
original release files. Use `/equipment-prototypes/<id>/current/` for the
maintained standalone; the original `/equipment-prototypes/<id>/` remains
a historical reference for the original 18. Later stations need their own
actual implementation, not placeholder pages or aliases.

Add `sources` entries with title, HTTPS URL and bounded scope. For visual
review the revision-specific `renderSet` records front, rear, side,
three-quarter, operator, control, internal and representative-operation poses,
using actual local rendered images under the station directory. Each uses a
distinct asset path, SHA-256 digest and camera record, with explicit orthographic/perspective
camera position, target and scale in metre or normalized model coordinates.
The four exterior views use distinct camera directions with the same target,
scale, projection and units. A deliberately matched internal or operating
comparison may reuse a camera only with a specific reason and digest-pinned
local reference manifest. A digest and camera record protect the evidence from silent replacement;
independent reviewers must still inspect actual image content and framing. Operator,
control, internal and operation views may be explicitly N/A only with an
appropriate reason. The four exterior poses require actual captured files.

The reference bonder 08-02 requires all 12 actual scoped engineering passes;
none is N/A. Its independent physical Quest 3 and experimental-comparison
results stay pending until real evidence exists. Applied VR/hand checks cannot
be declared externally N/A; experimental comparison cannot be N/A where
science is applicable. Physical results identify the actual Quest 3, ISO
calendar date, and physical-headset method; experimental results name the
measurement source and experimental-comparison method.

The exact A–D membership cannot change silently and a later progressed or
accepted station may not bypass its prerequisite. A regression in an earlier
phase can explicitly suspend affected downstream records (reference station,
exact failed candidate SHA, reason, inactive assignment). Held stations must
be corrected or re-reviewed before restoring accepted state. The visual,
dimensions, mechanics, controls, desktop, performance, documentation and
regression categories require actual independent passes; a simple accessory
can be reviewed for its bounded function rather than claiming fictitious
mechanisms or marking these checks N/A.

The review record separates 12 gates: visual, dimensions, mechanics, controls,
science, workpiece, desktop, controllers, hands, performance, documentation
and regression. Independently passed and not-applicable gates require the
exact candidate commit SHA, an independent reviewer distinct from the
developer, evidence references, a bounded scope, and a reason for N/A.
External experimental comparison and physical-headset evidence are separate;
external evidence is revision-bound and independently reviewed. A passing
headset check records hardware and date. A browser emulator does
not populate the physical-headset gate. A scientific gate cannot claim
hardware calibration from an analytic/synthetic unit test.

A station becomes engineering accepted only with a public revision and all
12 applicable program engineering categories independently reviewed at their
explicit scope. This milestone opens the next phase. Overall acceptance also
requires the independent physical headset and experimental evidence states to
be passed or specifically justified as not applicable. Engineering acceptance
is useful even when external evidence is pending; external evidence is not
borrowed from a software or emulated test and does not block the next phase.
Partial gate passes remain visible. Never clear a failure or convert unknown
to N/A merely to advance the queue. Acceptance must be tied to the exact
implementation revision, not just an open PR or current appearance.

## Original 18 artifacts

The original publication is `fe52f97f28ba54ee27e61f549d03ee43a4435945`. The table preserves the exact published
exercise scope and contrasts it with the adjacent earlier revised package.
These descriptions establish what existed, not what the new implementation
does or what a physical instrument can do.

| Station | Original interactive prototype | Earlier revised scope |
|---|---|---|
| [03-06](/equipment-prototypes/03-06/) | Veeco Fiji G2: Cold-only carrier custody and position checks. No deposition. | documentary: Sealed documentary exact cabinet; independently articulated detached teaching gauge only; no real instrument operation |
| [03-07](/equipment-prototypes/03-07/) | Oxford Plasmalab 80 Plus: Dry carrier fit and an idealized capacitive-witness exercise. | documentary: Documentary empty-head viewing movement and detached inert gauge (not an actual process simulator) |
| [03-11](/equipment-prototypes/03-11/) | MPT RTP-600xp: Cold carrier fit and a replay of authored temperature traces. | documentary: Cold documentary tray motion plus detached dry proxy; no heat or process |
| [03-12](/equipment-prototypes/03-12/) | Harrick PDC-32G-2: Cold carrier and door interaction with an illustrative, synthetic trace. | documentary: Fixed sealed documentary cabinet and detached passive radius/footprint board; no actual process |
| [04-05](/equipment-prototypes/04-05/) | Diener Nano: Dry, virtual carrier fit through a prescribed mechanical tilt. | documentary: Sealed static documented tabletop configuration and separate passive ground footprint board |
| [04-10](/equipment-prototypes/04-10/) | LPKF ProtoLaser R4: Cold two-sided coupon alignment; no laser cutting. | documentary: Source-backed candidate sealed enclosure without serial claim, separate inert printed charts |
| [04-12](/equipment-prototypes/04-12/) | EVG 501: Inert wafer-pair projected overlap and alignment checks. | documentary: Permanent inactive documentary chamber/console and unrelated inert square overlay |
| [08-02](/equipment-prototypes/08-02/) | K&S 4523D wedge bonder: Inert teaching coupon and pad alignment with a typed geometry record. | virtual: Dry artwork/keepout and passive layout observation, no wire/control settings |
| [11-03](/equipment-prototypes/11-03/) | Doric OTPG_4: Compare synthetic timestamp logs; no signal generation or device firing. | documentary: Sealed documentary controller and independently authored dry coordinate exhibit only |
| [11-05](/equipment-prototypes/11-05/) | Thorlabs PM100D: Synthetic power-meter readout using previously authored optical data. | documentary: Unpowered PM100D physical stand and detached units arithmetic only |
| [11-07](/equipment-prototypes/11-07/) | Thorlabs M470F1 and LEDD1B: Virtual connector fit and transfer of a synthetic optical signal record. | documentary: Static exact-style Thorlabs sealed modules and independently moving dry units chart |
| [12-11](/equipment-prototypes/12-11/) | Leica LMD7: Passive cabinet and region selection on an authored grid; no laser. | documentary: Sealed exact documentary LMD7 and detached mapped archived annotation |
| [13-02](/equipment-prototypes/13-02/) | ZEISS Crossbeam 550: Inert marker orientation and cropping with retained coordinates. | documentary: Faithful sealed model and separate dry geometric projection only |
| [13-04](/equipment-prototypes/13-04/) | Thermo Scientific VolumeScope 2: Synthetic image-stack replay and registration with explicit missing slices. | documentary: Static documentary exact model and detached synthetic geometric index witness |
| [13-10](/equipment-prototypes/13-10/) | Leica EM ACE600: Cold witness tracking and comparison of authored step-height data. | documentary: Exact sealed documentary photo geometry and separate inert stored-step compare |
| [13-11](/equipment-prototypes/13-11/) | Leica EM CPD300: Independent virtual marker board with a six-unit capacity and exportable history. | documentary: Static exact preserved documentary cabinet with independent passive geometry/similarity comparison |
| [13-14](/equipment-prototypes/13-14/) | Thermo Scientific HM325: Indexed pitch and position on an inert digital fixture; no blade. | documentary: Static documentary microtome and separate two-axis dry immutable drawing |
| [15-08](/equipment-prototypes/15-08/) | Iconeus One lower cart: Continuous nominal clearance in an authored corridor, including mid-turn overlap. | documentary: Sealed Iconeus One lower cart with an explicitly estimated envelope and detached rectangle comparison |

## Development dependency

Phase A: 08-02 reference. Phase B: 04-05 and 13-02. Phase C: 11-03, 11-05
and 11-07. Phase D: remaining 12 original prototypes. Phase E: 181 other
stations. The initial Phase E order prioritizes named core fabrication and
recording stations followed by register priorities. The coordinator can
reprioritize unstarted Phase E records using current workflow counts,
fixture gaps, instrument dependencies, visual differences and user direction.
The engineering phase gate prevents opening the remaining assignments early.

The full workpiece/custody and detailed geometry runtime are owned by the
reference station implementation and subsequent per-station engineering
branches. The directory consumes existing model data only; it introduces no
second instrument or simulator engine. Review the actual unified runtime
before moving to the next phase. Do not use a directory card, loading a GLB,
passing a schema, or displaying a simulated waveform as whole-station
acceptance.

## Verification

```sh
node --test tests/equipment-program.mjs tests/equipment-prototypes-release.mjs
npm ci
npm run build --ignore-scripts
EQUIPMENT_REQUIRE_BROWSER=1 EQUIPMENT_QA_DIR=artifacts/equipment-program node --test tests/equipment-program-browser.mjs
```

On a built preview, open the directory at desktop and 390px. Verify all 199
rows, the original-18 filter, exact 08-02 query, manufacturer text search,
a no-result and clear-filter case, workflow filtering, reload with query
parameters, and old anchor links. Toggle installed/original on the actual
08-02 geometry, orbit, pick, close, and open the original prototype. Verify
keyboard navigation, no horizontal overflow, both site themes, and verify
that only one WebGL preview is active even when selecting another station.
The historical SHA test must pass unchanged.

The coordinator's isolated work ran the seven focused ledger/filter tests
against a projection of the pinned actual 199-item data in Node 24 and
checked the directory integration source. It did not execute an Astro build
or physically load the new branch in browser: its available environment
was read-only and lacked a local checkout/dependencies. The dedicated Verify equipment program workflow runs these focused tests,
production build and opt-in actual Chrome software-render inspection separately
from the existing site-wide Verify workflow. The dedicated workflow is not a
replacement for all site regressions, manufacturer evidence or headset testing.
The full release gate is pending independent QA and CI. At baseline main itself had an
unrelated pre-existing Foundry Atlas exact-slug failure; leave that separate
repair to the coordinating release lane.
