# Optical pair source-host research candidate — NOT production/native Palace acceptance

This is an isolated, local research union. Base is exact main `5c71df3872d1d2c7a6e4b26d1f86c7b07ca5f60e`, plus the complete nine-file 11-05 candidate at `d197cffb9bae69530c2ae79fbab5cbfc1196544d` and seven-file 11-07 candidate at `6f3427d2b32c01730d78275e52124969437705f2`. The exact staged union tree before integration edits is `99713f877ad0782db21e66b68858be1439f02ccc`. Neither original `state.mjs`, `rig.mjs`, the original donor assets, source tests, nor historical comparator model has been changed. Original standalone `app.mjs` modules now consume the same extracted per-station controller and rig adapter as the research host.

## Entry and architecture

Serve the actual repository public directory over localhost, then enter:
- `/equipment-prototypes/optical-pair-lab/`: one renderer; both full-scale source roots; bounded authored bench, not the actual Crystal Palace room.
- `/equipment-prototypes/11-07/current/` and `/equipment-prototypes/11-05/current/`: existing standalone entry pages.

The mount accepts the injected host Three namespace, actual parent and observation scene, storage/Web Locks, graphics predicate, abort signal, and update callbacks. It creates and loads only the original source geometry: LED source GLB SHA256 `3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0` and meter SHA256 `41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33`. Both existing rig loaders check exact donor bytes. Runtime connectors, cable route and screen pose remain in the original rig modules. Both standalone and host use the same source-rig adapter. Host-specific scene offsets are authored, unit scale, no fit-to-box or installed clearance certification; source ancestry must lead to the actual injected scene, with visible unit-scale objects. The host owns one renderer and camera, not the mount. The bench routes physical pointer hit actions through the nearest visible mesh from its actual roots and opaque table; another live host must supply its actual relevant opaque roots, verified placement/lifetime and input evidence. Overview labels are noninteractive host overlays derived from actual projected source bounds, hidden in closeups.

Authority stays under the exact historical station keys and exclusive Web Locks, not a new synchronized state store:
- `bts.instrument.11-05.optical.v1`
- `bts.instrument.11-07.session.v1`

`meter-controller.mjs` delegates to the existing PM100D reducer/replay. `led-controller.mjs` delegates to the existing LED session/replay. Both compare exact saved bytes before commit and verify readback before publishing new state. Writer acquisition, release, geometry/graphics health, token/generation and stale async imports are explicit. Passive observer never writes. LED active actual graphics loss uses its existing durable hold event; failed hold retains prior in-memory/raw evidence and refuses subsequent commands, never claims verified saved hold. PM actual graphics loss invalidates input without inventing a LED-style hold. A confirmed graphics restore may allow proper station recovery, not a calibration. Existing Standalone UI behavior and historical export schemas are retained; no new bridge journal/storage key.

## Explicit handoff, not a live cable

Use original source physical M8/SMA and receiver-fixture connectors; accessible typed controls also remain available. Record a current calculation in 11-07. In 11-05 seat the modeled DB9 sensor and optical SMA, power on, remove dark shield. The original source receipt is the authored spectrum at BTS-RX-11-07-A:accepted-spectrum:post-transmission. The meter's original parser validates source ID, provenance, units, exact reference planes, connections, both spectra and transmission. It calculates the original ideal authored wavelength response including its authored dark offset, no actual calibration. No physical wire or beam spans the fixtures and BNC command is not an optical signal.

Select current source receipt; inspect sample/revision, reference planes, ideal power, SHA256 of canonical receipt. Confirm separately. The selection stores a private transient ticket of source and receiver authority and raw identity; it can be cancelled while the fingerprint is pending. Before committing, it rechecks current original source receipt, revision, unchanged exact raw, writer/graphics and connections; receiver power, sensor and optical path; receiver history duplicate/conflict/older revision; and existing reducer admissibility. A valid confirm writes one original receiver `input` event, no source write, no automatic propagation, no new shared schema, no atomic cross-station write claim. Duplicate/conflict/older/stale/cancel deny before any bridge write. Standalone file imports retain original station semantics, including historically journaled refusal events, distinct from the stricter host handoff. A failure during actual persistence is not represented as success.

## Verification commands and scope

Unchanged original state suites + new controller/handoff tests:
```
node --test tests/equipment-11-05-current.mjs tests/equipment-11-07-current.mjs tests/equipment-optical-pair-integration.mjs
```
Actual host browser suite:
```
python scripts/equipment-models/optical-pair/browser-qa.py --public public --chrome /path/to/chrome-headless-shell --out /path/to/evidence
```
Prior original standalone PM browser harness retained unchanged; prior LED author binary and exact harness from its review archive rerun separately (not added to its approved source scope). Actual Chrome tests are local HTTP / SwiftShader; no hardware, physical Quest, physical optical connections, biological/calibrated performance, real XR or real Palace installed entry claimed. The standalone tests are not whole-site CI. User-owned source and donor originals are unchanged, and no copied third-party media/manual content added. The existing manuals/catalog rights links remain intact.

## Next native step (not implemented here)

The actual Crystal Palace working-detail owner must mount this adapter into its real registered station placement under actual scene and furniture transforms. Reconcile installed comparators, metric placement/current visibility/clearance and exact pose/action scope instead of creating a second rig or fitting the instrument into a box. Use actual parent/scene/renderer, host source authorization and controller/XR pointer input generation, dispose/reacquire leases across host lifetime, verify actual native route and all formal gates. The bounded bench alone is not product integration, standard pose acceptance, full functionality, or a scientific/physical device claim. No existing product/shared Palace paths were changed by this proof.
