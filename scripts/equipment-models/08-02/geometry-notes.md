# 08-02 · Right-hand 4523D / vertical ribbon-feed assembly

**Geometry contract.** Editable native Blender scene and parametric authoring source; a standalone device with one neutral root, `KS4523D`. GLB: metre units, Y up, +Z operator-front. Native Blender: Z up, −Y operator-front. Do not renormalize or center the asset on import. Nominal support plane: zero. No physical specimen, pads, formed ribbon or desktop is baked into the asset. The short gold line between the spool and wedge is an inferred threaded accessory, not a placed interconnect.

| Item | Measurement, constraint or source |
|---|---|
| Envelope, 680 W × 700 D × 530 H mm; 14 mm fine and 140 mm gross range | [OEM, PDF pp. 25–26 / manual pp. 1-5–1-6](https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=25). Table assumed centered in range. 6:1 hand reduction. |
| Right-hand arrangement | [OEM, Fig. 3-1](https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=43), [Fig. 4-2](https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=52). Right-hand Multi Mouse with upper-left semi/auto, upper-right stitch and left manual-Z. Keyboard—not a pedal—is at left. |
| 50.8 mm head-mounted spool and vertical-feed tool | [OEM, Fig. 5-12](https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=95); [Fig. 5-2](https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=76) shows a vertical front tool on a slender horizontal transducer under the clamp arm. The precise roller path, winding, chuck, jaw gap and tip foot are illustrative; they are not production tool dimensions. |
| Work table, holder, binoculars and fascia | [KTH institutional 4523D views](https://www.nanophys.kth.se/nanolab/bonder/bonder.html). Fixture is an inferred passive teaching version of the pictured round guarded body with open top, front notch and opposed spring retainers. No accessory part number is asserted; no heater, temperature control or optical calibration is validated. |
| Head motion | [OEM, mechanical section](https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=175), independent low/high reset heights (6.6/12.7 mm) from p. 1-5. The rotation center and inferred 148/61-mm lever vector are model coordinates, not measured OEM data. |

## Animation interface (glTF world at neutral)

* `Stage_XY` ≈ [0, .087, .164]; local X right and Z toward operator. The entire fixture follows. Local `Gross_Workholder` is the nested gross slide; `Workholder` parents the holder and `Work_Origin` specimen reference.
* `Tool_Z` ≈ [0, .216, .016]. The name denotes a Z control, not a Z slide: rotate about X. `Tool_Tip` local [0, −.061, .148]. At zero angle it coincides with neutral `Work_Origin` [0, .155, .164]. To raise the tip by *h* metres, angle in radians = atan2(−.061,.148) − asin((h−.061)/hypot(.148,.061)). Contact alignment uses the zero-angle position. At 6.6 mm lift the tip also moves forward about 2.55 mm. A pose verification is not a tool-collision analysis.
* `Feed_Spool` is a child of the rocking head and spins about local X. `Clamp_Jaw_Movable` and `Clamp_Jaw_Fixed` attach to the head; `Tool_Lifter` attaches to the frame. Additional semantically split parts include `Optics_Cluster`, separate left/right focus knobs, `Power_Rocker`, `Keypad`, `Key_SEARCH_PLUS` and other individual keys, `Multi_Mouse`, `Semi_Auto_Trigger`, `Manual_Z_Trigger`, and `Stitch_Trigger`. A distinct node or button in the model is not a claim that every mode or accessory is simulated.
* Rear plate, fasteners and vent slots are illustrative; no verified exact-revision rear image, wiring, dimensional CAD or as-built coordinates. Control legend typography, small fixture dimensions, optical head, routing, nominal neutral contact position and exact cabinet profiles are reconstructed. The original model is not manufacturer-supplied.

## Assets and checks

`ks4523-workshop.blend` preserves separately editable meshes/curves, bevel modifiers and the motion hierarchy. `ks4523-workshop.glb` groups fixed detail by assembly/material to reduce draw calls, without fusing the moving assemblies. All geometry and illustrations here were authored for this project; third-party photos stay at their institutional or manufacturer source.

Rebuild with Blender 4.3.2: `blender -b -P build-geometry.py`. Reopen and check with `blender -b ks4523-workshop.blend -P verify-geometry.py`; actual numbers are written to `geometry-verification.json`. To regenerate original inspection views, run `blender -b ks4523-workshop.blend -P render-geometry.py`. No procedural machine code or control output.
