# 03-12 — Harrick PDC-32G-2 cold bench candidate

## Revision and scope

Base `5c71df3872d1d2c7a6e4b26d1f86c7b07ca5f60e`. Candidate entry: `public/equipment-prototypes/03-12/current/index.html`. It is a separate local station development candidate, not a replacement for the original registered simulator, Palace model, device datasheet, or historical November prototype.

The manufacturer's 2025 [230 V manual](https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf) is link-only. Page 5 describes the door interlock safety concern (do not open under vacuum); page 12/Fig. 3 identifies the front and rear ports, power selector, RF selector, door, metering valve and three-way valve; p. 15/Fig. 6 shows the optional PDC-VCG-2; p. 17/Fig. 7 identifies the thermocouple manifold placement; p. 40 specifies nominal enclosure and chamber dimensions. No protected illustration, recording or handbook bytes are newly rehosted. The original authored November HTML is unchanged and is accessed only as the authorized on-site source for its original embedded GLB. Its historical photographic data is neither displayed nor copied by this candidate.

| Item | Source |
|---|---|
| PDC-32G-2 cabinet nominal W × D × H | 254 × 203.2 × 215.9 mm (10 × 8 × 8.5 in), manual p. 40 |
| Chamber nominal diameter × length | 76.2 × 165.1 mm (3 × 6.5 in), manual p. 40; Pyrex or optional quartz |
| PDC-VCG-2 optional cabinet W × D × H | 254 × 203.2 × 127 mm, manual p. 40 |
| Instrument and indicator nominal weights | 13 lb and 5 lb respectively, manual p. 40 |
| Actual system installed configuration / serial calibration / service condition | Unknown; not represented by this source |
| Pump, gas, vacuum, RF, process field, temperature and surface response | Not simulated; main power and RF remain locked off |

## Geometry reconciliation

- Dated source `public/equipment-prototypes/03-12/index.html`: Git blob `4fa77cbcfee99eb2e5d1e79218fe313e2b663521`, 4,663,479 bytes, SHA-256 `055f7af7cde10ddfff8d04bbf80cf5f650efaa61d0150562035302927923e9d4`. Its embedded source GLB is 2,814,628 bytes, SHA-256 `e85115f5bd523fe990a56947ef21440754edb041cc52aa73dd204a20873e0aff`, 321 named nodes, 305 meshes, 19 materials, 56,819 source triangles. The new viewer checks both exact hashes before accepting input; it does not duplicate the binary. Mesh-only parser deliberately handles this exact authored asset only.
- Historical external static comparator `public/equipment/03-12/pdc32g2-static.glb`: Git `5602886831e2e91935982ea4312726c72b2d7fa6`, 158,168 bytes/2,076 triangles, nominal exterior footprint only. Existing reference cases and original tests remain unchanged.
- Existing Palace `public/simulations/crystal-palace/working-models/03-12.glb.gz`: Git `95ad8471d99d420e9c40d25295667a30e08b774e`, 91,160 uncompressed GLB bytes, 73 nodes, 17 meshes, 15,888 instanced triangles. No replacement or integration in this candidate. Reconciliation between the Palace asset and the original prototype is outstanding.
- Source groups `DOOR_HINGE`, `SAMPLE_CARRIER`, `SAMPLE_COUPON`, `VALVE_LEVER`, `GAUGE_POWER_ROCKER`, `POWER_ROCKER`, `RF_SELECTOR_LOCKED_OFF`, `METER_TORR_SCREEN_CENTER`, `TC_CABLE_SENSOR_ANCHOR` and `TC_CABLE_METER_ANCHOR` are kept as actual nodes. Material blending is retained for the authored Pyrex and viewport glass. The original sole inert coupon mesh is re-parented to the model root and moved, never cloned or resized. Source 20 × 30 × 1 mm bounding size is checked independently. Coupon identities can be staged from exact-size JSON only and become durable when loaded; no arbitrary replacement geometry.
- Source extras define 150 mm holder travel along +Z and 110° outward hinge rotation about Y; they are original inferred simulation values, not OEM dimensions. Source rear carrier edge 9 mm at its indexed inner pose and 159 mm at its outer pose; source extras identify the clearance plane at +125 mm, giving an illustrative 34 mm longitudinal clearance at the indexed extended pose, not a physical swept collision proof. The 40 × 76 mm internal cradle aperture is derived from the source model's inner edges, with the actual coupon 20 × 30 mm.
- Source door manifold moves with its actual parent. The source gauge/sensor anchors are joined by an explicitly inferred visual tether; no routing length, electrical continuity, connector actuation or measured path is claimed. The optional gauge uses an opaque source-anchored teaching fascia explicitly marked DIMENSIONLESS / NOT TORR, covering the original PRESSURE and TORR legends and display without altering their original meshes. The overlay remains when the virtual indication is off. The native power and RF rocker/selector are passive and never energized. The three-way lever indicates an abstract direction, not a reconstructed hardware valve-angle calibration. The user can click actual modeled parts or the equivalent accessible buttons; orbiting and view selection do not mutate custody.

## Deterministic teaching model

The initial normalized index is 100.000 (integer thousandths 100000), not a pressure. The lower comparison reference 20.000 is arbitrary. Each abstract draw tick updates it by `20000 + floor((index-20000)*factor/1000)` where factors 850, 660, and 420 are authored slow/normal/fast comparisons. Equalizing moves toward 100000 by integer recurrence and snaps at an authored 99000 threshold. A tick is not elapsed seconds, this is not a vacuum pump model or usable equipment recipe, no physical pressure/flow is calculated, and no physical treatment is asserted. Graph plots all exact synthetic samples of accepted tick commands. An accepted 1-tick default comparison produces 72.800, then an indexed equalization returns to 100.000. Measurement indication remains optional; RF and material revision flags remain false.

Door opening is allowed only at exact idle index 100.000; holder extension/retraction requires the open boundary, and seating requires retracted holder. Same-body custody is staged → holder → recovered. Closing while mounted records the closed visit; a trace excursion plus return and recovery permits a receipt. Receipts explicitly distinguish the original ID/revision and nonphysical provenance. An identity selection by itself does not claim custody or persist a measurement. Playback is explicit ticks only, never a wall-clock background operation.

Canonical JSON stores source digest, run ID, ordered commands and derived immutable from/to state. Restore replays every command, verifies exact raw canonical bytes and derived event/state, rejects foreign, oversized, stale or malformed input. Browser writes require same-origin exclusive Web Locks, validated source and graphics context, and a settled source pose. Commit storage with exact compare-before-write/readback before changing any in-memory pose. On context loss, an active local writer attempts a durable logical hold; a read-only peer cannot issue a hold; failed persistence or capacity refusal never fabricates a durable hold. The previously saved state stays inspectable, and a restored context stays read-only until reload acquires a fresh writer; no uncommanded ticking occurs. 512 accepted events / 2048 ticks are bounded with a reserve for recovery. A context hold at very low remaining capacity can be refused to conserve the explicit recovery path; the retained index will not advance without commands. A new trial and normal import require closed idle and no mounted body. Corruption is retained and can be replaced only via explicit repair under current writer authority.

## Tests to reproduce

From the repository root:

```sh
node --test tests/equipment-03-12.mjs tests/equipment-03-12-current.mjs
python tests/equipment-03-12-current/browser.py --public public --out /tmp/bts-harrick-evidence --chrome /path/to/chrome
```

The harness uses a loopback-only static entry, Chrome/SwiftShader actual WebGL, desktop and 390 px touch viewport, trusted direct source mesh rays, accepted custody/receipt, explicit fault injection, actual context loss/restored inspection-only and successor writer, exact export/import and malformed/source-tamper cases. It checks actual screenshots and current source pins. Actual evidence from the candidate is archived separately; physical hardware, immersed VR, real process performance, experimental validation, native Palace interaction, and whole-site production verification remain unverified.

