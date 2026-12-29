# 03-03 / Kurt J. Lesker PVD 75 RF/DC

Isolated, standalone prospective candidate against main `2c44305c6cd29f606c10c401865101dc1592f492`. Not a replacement of the equipment register, original simulator, installed Palace rig, or prior archive model. No production or acceptance claim.

## Identification and limits

The register specifies the WashU IMSE RF/DC magnetron sputtering instrument, evidence B, P1. The facility's [deposition equipment listing](https://imse.washu.edu/facilities/micronanofab/deposition.html) identifies its PVD 75 RF/DC and sample capability, actual material offerings, and a general typical rate; it does not establish a measured witness map or a serial-specific control layout. The [manufacturer family platform](https://www.lesker.com/process-equipment-division/thin-film-systems/pro-line-pvd-75-deposition-platform.cfm) is configurable and current; its optional PRO Line features must not be silently transferred to this legacy reconstruction. The existing source explicitly describes an inferred internal arrangement, approximate rectangular representation of a D-shaped chamber, face-down stage, and face-up sources. Exact internal geometry, instrument-specific HMI mapping, calibration, fixture travel, sample clamp fit, and installed operating sequence are unknown. No OEM photographs, manuals, drawings, or specification tables have been copied into this candidate. The sources are links to their respective owners.

## Geometry, controls and sample

The original 162-node glTF is decoded directly using its embedded accessors, local transforms, materials, and named parent-child structure. The original geometry JSON and glTF are both SHA-256 verified before rendering. No re-fitting of the source cabinet or inferred chamber. The existing `sample_wafer` mesh is moved as one body between the authored inert rack and the original `stage_pivot`; it is never duplicated or visually assigned a film. Explicit authored additions: neutral tray, readable teaching status display, plain badge, selected-part annotation and grid. Chamber door, shutter and stage use original named pivots, with dry motion only. Source geometry depicts clips; their fit and actual retention are not verified. The physical console rendering, handle, and stop button are teaching input surfaces, not a reproduction of actual OEM control logic. Front, rear, side, three-quarter, chamber, rack and console camera presets are perspective inspection views, not metrically matched reference-photo acceptance captures.

Dry custody operations require a known virtual pose. The door/shutter/stage transitions deliberately model interaction boundaries without representing actual power, vacuum, gas, heating or real interlock behavior. The atomic recovery event parks the virtual fixture and returns the exact body to its tray; it is not a physical recovery procedure. The 128-event journal reserves its final required recovery event dynamically, including repeated hold/recovery transitions. Terminal states permit no extra action at the hard cap.

## Numerical comparison

The source solver in `src/lib/equipment/03-03/solver.mjs` is byte-identical to the frozen public mirror beside this file. The adapter hash verifies and executes those exact bytes rather than recoding the numerical calculation. The original demonstration map is also hash checked, and matches the solver's own example. Comparison A/2A uses the original fixed synthetic witness field and uniform shared colour scale: centre 60/120 nm, ratio 2, not measured or calibrated hardware. A missing map invokes the existing rejection. No user-supplied recipe or extrapolation. Export of predicted planar grid is explicitly nonphysical and separate from material custody. Stress and true step coverage are unmodeled; source calculation's coverage is a planar sample-grid fraction only. No layer material revision, physical process qualification or evidence of measured deposition exists.

## State and storage

The immutable event journal is deterministic replay, with a distinct station storage key `bts.instrument.03-03.current.v1`; all published prior keys and models remain untouched. The exact state and frozen source digests must match replay before a file replacement. The currently installed custody must be terminal before replacing, and input tokens capture the exact session, raw storage, writer lease, and epoch before awaiting file text; they are rechecked after validation and after affirmative consent. Damaged raw data is never auto-replaced or discarded; an explicit repair path requires the original retained raw and a valid replay, and forensic UTF-16LE export preserves every stored code unit, even lone surrogates. No forensic file is fabricated for absent storage. Web Locks are mandatory for mutation, CAS checks precede stores, and storage, source, graphics or writer failures fail closed. Graphics loss releases authority; a restored context requests the exclusive lease anew. A peer without a lock is inspection-only until reloaded.

## Verification

Local prior suite and new Node suite: 24/24 pass (11 previous, 13 new), including exact source SHA checks, named actual Three geometry decode, fixed-map ratio, missing-map refusal, same body identity, recovery reserve across repeated holds at the cap, corrupt exact raw, explicit repair, context/writer/read/write failures, and import epoch/raw/consent races. Node tests do not render a browser or prove WebXR behavior.

Prospective actual browser QA: `scripts/equipment-models/03-03/browser-qa.py` (Python/Playwright) compiles. Example after independent review on a supported machine:

```
node --test tests/equipment-03-03.mjs tests/equipment-03-03-current.mjs
python scripts/equipment-models/03-03/browser-qa.py --public public --out /tmp/pvd75-qa --chrome /path/to/actual/chrome
```

Local standard Chromium launch failed before page navigation: system wrapper `/usr/bin/chromium` reported `/usr/lib/chromium/chromium: not found` (exit 127). Zero browser checks, zero screenshots, no bypass. The actual browser harness is prospective; must run, inspect captured images, and repair deficiencies in a supported runner before visual acceptance. It checks actual named pointer rays, dry transitions, output, narrow viewport, peer lease, async read race, canceled/confirmed import, real WebGL context loss/restoration, corrupt code-unit download and explicit repair, tampered source refusal, and light/dark captures. It is not yet validated by a successful browser execution. No actual headset, hand tracking, installed Palace integration, physical process, facility calibration, or full production build verified.

## Integration and retention

This candidate adds only the standalone files and a new independent test/harness. Original solver, reference assets, previous tests, register, old simulator, Palace installed model and all shared/site routing stay unchanged. The mirror is frozen to the original solver hash and guarded by regression test. No remote write or main merge is part of this work. Next: independent source/geometry/code review, actual browser/visual run with corrections, then bounded acceptance decision and later native host integration under separate authorization.
