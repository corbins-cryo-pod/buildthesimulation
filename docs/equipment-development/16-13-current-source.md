# Equipment 16-13 · current passive connector bench

**Status:** isolated authored standalone development candidate at frozen main
`dc9ab8b509a8d1e2cf091f4706b20c2c059c3fdc`. Not integrated into the Palace
or published. No physical hardware, actual routing, clinical/electrical
measurement, physical Quest, or safety/clearance qualification.

## Scope and original evidence

The original P1/C register row identifies a custom cable and connector library,
not a commercial product. Preserve all original route/GLB/solver/verification
files and historical model blobs. Original standing fixture has 16 named nodes,
49 source primitives, 6,508 triangles; source and receiver are at X ±66 mm,
Y 67 mm, with connector faces toward +Z. Its receiving plug is moved exactly
18 mm along the original authored axis. The source plug is fixed. The historic
installed archive is a **different authored flat +Y bench** with 153 nodes and
71,364 triangles and ±58 mm BNC axes. Both are viewed at true metre scale with a
single explicit +47.75 mm Z footprint-center translation for the historical
model, no rotation, scaling, port alignment, or graft. Exact source comparison
mode remains static and read-only. Triax and headstage shapes in the historical
bench are display icons, not a physical pinout.

A separate live copy of the original standing geometry preserves source names,
mesh primitives and source port datum. It has one fixed source plug, receiver
plug and cable mesh identity during motion, with authored finish/perimeter trim
and reference legends. Source silhouette and original mating interfaces are not
altered. Original axial travel and current tube centerline are authored guides,
not qualified bayonet locking, electrical contact, cable flex, or mechanical
clearance. The original centreline changes total length when radius changes;
it is not an inextensible cable. The 20 mm warning is a teaching threshold,
not a rating. No hidden internals invented.

## Named source contract and operation

- `PANEL-BNC-OUT-01` fixed source, `PANEL-BNC-IN-01` exact receiver,
  `patch-bnc-01` one source lead. Only BNC-to-BNC is eligible for the
  source's ideal identity transfer, centre to centre and shield to shield.
- Original `receive_plug_bnc` nearest actual source ray, `sink_bnc`,
  `sink_sma`, `sink_usb`, `sink_ffc`, `display_sma`,
  `display_usb`, `display_ffc`, `pulse_button` retain exact names and
  semantics. Fixed source plug, source socket and cable body are passive,
  labels and annotations never operate controls. Actual BNC plug cannot
  silently substitute BNC for a selected non-BNC candidate. Explicit unplug
  precedes settings change. All witness-only connections and mismatches refuse
  without journal mutation.
- Numerical source verified byte-exact, original edge and waveform fixtures
  verified at startup. The archived default is connection revision 1 and
  waveform revision 2, 51 samples at 0.1 ms, indices 12–21 high at 1.25 V.
  Subsequent valid edges/pulses must match the exact fixture-derived schema,
  IDs, revision and all sample bytes. The original waveform does not encode the
  bend guide, so a different guide can produce identical archived waveform
  output bytes; the separate connection record retains the guide and warning.
  Archive byte equality is not a full configuration match. The original historical string
  “ideally routed calibration pulse” is preserved verbatim only as source
  output; it is an authored example and not calibration. Separate diagnostic
  is explicitly nonphysical/non-authoritative. Current exact deterministic
  waveform may be imported into the unchanged original 09-04 virtual scope
  (simulated receiver identity, zero clips in old fixture). No direct Palace
  patch network, actual Tektronix hardware, adapters, real impedance,
  propagation, loading, USB protocol, FFC routing or triax/headstage pinout.
- Pulse marker is a graphical interpolation along the original nominal guide.
  Animation time is not actual pulse duration or electromagnetic propagation.

## Source references (family comparisons only; links, no copied images/CAD)

- Amphenol RF [031-315 BNC plug](https://www.amphenolrf.com/part/031-315)
  and [031-223 BNC bulkhead jack](https://www.amphenolrf.com/part/031-223):
  distinct nominal 50 Ω bayonet families, never assigned to this particular
  custom bench as measured installed part numbers.
- [132114 SMA plug](https://www.amphenolrf.com/part/132114):
  threaded 50 Ω visual family, not a modeled electrical path.
- USB-IF [USB 2.0 Cables and Connectors, Standard A plug, Group 7](https://usb.org/sites/default/files/CabConn20.pdf#page=35):
  nominal front 12.00 ±0.10 mm and 4.50 ±0.10 mm, original witness simplified.
- Hirose [FH12-6S-0.5SH(55)](https://www.hirose.com/product/p/CL0586-0582-5-55):
  six contacts at 0.5 mm, bottom ZIF FFC/FPC reference, housing 7.1 × 6.4 × 2 mm,
  recommended 0.3 mm FFC/FPC. Source witness representative only.

## Persistence, authority and later QA

Canonical input-only source-versioned journal, strict exact text equality (no
whitespace/duplicate field canonicalization), 192 events with dynamic terminal
recovery reserve. One active durable writer; verified live storage CAS before
first lease, operation, export and genuine restore. Storage denied/drift becomes
sticky unknown with no stale geometry/diagnostic/valid export. Readable corrupt
record supports exact UTF-16LE code-unit forensic bytes and explicit repair only.
Normal whole-session replacement requires unloaded terminal checkpoint and
nonblocking trusted affirmative after exact raw/lease/epoch/context guard.
Unverified sources never execute. Genuine renderer loss gates synthetic events,
retains exact durable endpoint, or saves explicit dry pulse hold if commit
succeeds. No automatic waveform completion on loss or reload.

Later QA is separately authorized: both pinned Node 22 and 24 exact source
tests and canonical output, actual headful browser nearest source interactions
under fixed cameras, mode/source comparison and macro readable legends,
actual same-body 18 mm travel with retained interior low-frame witness, typed
false edge refusal, 51-sample exact archive/receiver JSON/old dry scope
handoff, invalidation/unmate, exact session import/reload/forensic/authority,
native synthetic/genuine context event and peer consent before affirmative,
raw/storage fault, mobile/responsive chart ≥9 CSS-pixel glyphs and macro ≥12
pixel label ink, same-scale 1600×1200 whole comparison capture with integral
canvas and no adjacent overlay, full partial artifact retention. No actual
browser/VR or production claim until verified. Original native Palace and
existing BNC network remain unchanged.
