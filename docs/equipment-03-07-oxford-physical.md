# Oxford Plasmalab 80 Plus — 03-07 documentary physical source

This is a separate, object-owned 3D documentary review route at
`/simulations/equipment/03-07/review/`. It does not replace the original simulator,
its analytic dry-fit state, original static fictional maps or example export. It
does not perform or simulate plasma deposition, vacuum/gas operation, real machine
control, recipes, electrical calibration or any material performance. It does not
claim actual equipment testing, an installed serial identification, manufacturing
CAD, physical XR/Quest or formal acceptance.

## Source selection

The original equipment record identifies Oxford Plasmalab 80 Plus PECVD. The
exact original 406,308-byte metric GLB (60 source nodes, 59 meshes; SHA-256
`d8409465388e07fbb05accdbe5b7ff6c2773dd5b08716e2df186060f0f2d48ca`) and the 82,403-byte
installed gzip asset (SHA-256
`6b7d6b1357e923e6c3a0c24f97e496a88eaab71720cd67fff10f21ab626b3475`; decoded
134,792-byte GLB SHA-256
`d5cc21a2b90ae87b4fcbe492afa837319c680c2bac013fd5152409422e4ad329`, 171 nodes and
two source-embedded PNGs) remain unchanged and selectable. The original station
prototype, WebP renders, original controller, numerical solver,
example report, metric scripts, original build model and `vr.json` retain their
original bytes. The original simulator gains only a navigation link.

Public documentary references (reference links, not redistributed photographs):

- Oxford Instruments Plasma Technology, Plasmalab 80 Plus installation data,
  issue 6 September 1995, printed 6 October 1996, diagrams 2-1 and 2-2 (PDF
  pp. 166–167):
  [Utah Nanofab archived OEM manual](https://www.nanofab.utah.edu/wp-content/uploads/2022/10/Oxford-80-Manual.pdf#page=167).
  Source-supported typical family envelope: 580 mm width, 790 mm depth,
  1,145 mm cabinet top, 1,430 mm PECVD height. The drawing identifies wheels,
  stabilizing feet, rear rectangular faces, upper intake, circular rear grille
  positions and a nominal 100 mm rear collar. Family drawing dimensions are
  explicitly typical, not measurements of a unique installed machine. The new
  model represents only blind exterior rear silhouettes, without real service
  identifications, functional connectors, gas routing or electrical details.
- Oxford Instruments brochure OIPT/80/2009/01, PDF pp. 1, 3, 4:
  [Utah Nanofab archived OEM brochure](https://www.nanofab.utah.edu/wp-content/uploads/2022/10/plas_80.pdf.pdf).
  Photographs establish the blue/stainless family exterior, rounded/sloping
  control fascia, upper and lower circular bodies, and raised upper chamber.
  The diagram/table gives a nominal 240 mm lower electrode for the 80Plus
  family. The OEM material describes an open-access hoist, not an ordinary
  hinged front door. Different photos illustrate related variants; the source
  review does not infer all options are installed and does not model actual
  process engineering.
- [Texas A&M AggieFab PECVD facility photograph document, p. 6](https://aggiefab.tamu.edu/wp-content/uploads/2020/04/Equipment-Spec-Oxford-PECVD-Plasmalab-80Plus.pdf#page=6).
  Installed blue upper shell, side ventilation relief, metallic fascia and
  circular lower body, guide shafts, warning contrast plates, red physical
  relief, blue pushbuttons and black selector are visible in the instrument
  photographs. Operational instructions in that document are not reproduced.
  [Facility listing](https://aggiefab.tamu.edu/equipment/oxford-plasmalab80plus-pecvd/).
- [Institutional installation photograph, slide 3](https://indico.cern.ch/event/176828/contributions/1442743/attachments/230195/322092/prezentacja_Aachen.pdf#page=3),
  corroborating stainless cabinet, blue upper chamber, front control reliefs
  and separate terminal. The terminal's geometry is proportionate but not a
  measured installed desk.

## Authored physical construction

`src/lib/equipment/03-07/physical-detail.mjs` is the single canonical Three
geometry model feeding the actual viewer and offline source exporter. Nominal
dimensions above are used where documented; every smaller dimension, surface
finish, hidden support, bracket and chamfer is inferred for coherent exterior
documentary appearance. The physical cabinet uses steel skin panels and
closed rear faces, not an invented service cutaway. The upper side seam is a
stepped seated skin, not a gap. Side and rear intake perforations are actual
indexed openings; exterior grilles have physical blind dark backing and
seated retaining rims. The inset dark side air backing is physically anchored by hidden support tabs at the top and bottom, outside the perforation fields. The cabinet has visible wheels, axle/fork mounting,
stabilizers and panel hardware. Manufacturer/model wording is independently
typeset; no company artwork, certification or actual operating instructions
are copied.

The front fascia is a physically sloped support with mounted control relief.
Actual photo-observed control colours and form are represented; the controls
have no operational or safety meaning. The screen is intentionally dark and
blank. The terminal includes distinct recessed monitor bezel and rear mount,
standing column and grounded rolling base, keyboard housing on four seated rubber support pads and individual
keys, mouse and a short exterior cable seated into inert mounts. No invented
software is rendered.

The visible circular lower disk has the 240 mm nominal family diameter and
a real substrate-support silhouette. The outer landing/upper collar are
concentric annular indexed meshes, not circular painted decals. The upper
face is a smooth blind representative disk, with no internal process
construction, gas flow holes or functional process model. The attached upper
chamber group translates through a 200 mm *authored documentary* travel;
actual machine stroke, tolerances, clearances and actuator design remain
unknown. Both guide shafts remain engaged in their fixed sleeves throughout
that display travel. The exterior jacket deforms along a bounded exterior
curve with seated endpoints and no real connectivity claim.

The exact original 120 mm authored dummy mesh is attached as a geometry clone,
retaining its original geometry and separate cloned material; its original
source object and source transform are unchanged. It rests on the illustrated
240 mm lower disk. It is a virtual witness from the legacy dry fixture, not a
real sample or actual wafer, and does not imply that the legacy dummy fit or
fictional map measures this machine.

The two reference assets are loaded only after independently checking exact
length and SHA-256 via native WebCrypto, including the original compressed
and decoded historical bytes before GLTFLoader. Each is read-only and its scene
is separately shown. There is no user storage, equipment connection, recipe,
calibration or file import; original dry-fit state/export remains on the
original route. The new source requires a current trusted source pointer or
explicit dry cover button to change the illustrative pose. Hardware control
reliefs remain passive. Current native ownership is bound to the original connected article, section, frame, canvas, label and exact control roster. Replaced-but-connected former nodes cannot supply current source authority or write a foreign control. A held current native selector/label control reverts to the committed source display choice rather than displaying a stale selection. Source input, focus, visibility, resize and context
guards prevent stale interactions; motion commits only after a verified current
source frame and otherwise rolls back. Browser/physical evidence is separate
from the source-side modeled tests.

## Reproducible source-only review

With exact repository dependencies, execute:

```sh
node --test tests/equipment-03-07-oxford.mjs tests/equipment-03-07-physical.mjs
node scripts/equipment-models/03-07-physical/source-geometry.mjs /tmp/oxford-manifest.json /tmp/oxford-mesh.json
python scripts/equipment-models/03-07-physical/render-labels.py /tmp/oxford-mesh.json /tmp/oxford-figures
blender -b -t 4 -P scripts/equipment-models/03-07-physical/render-source.py -- /tmp/oxford-mesh.json /tmp/oxford-figures direct:overview enhanced:overview history:overview direct:front enhanced:front enhancedOpen:chamber enhancedOpen:platen enhancedOpen:underside enhancedOpen:lift enhanced:controls enhanced:rearDetail enhanced:terminal enhanced:low
```

The exporter decodes only the exact source assets with exact embedded PNG
checks; exports the real indexed triangles, transforms, material and
visibility rows of the same authored model. Offline PNGs are neutral-studio
renderings, not actual native browser screenshots, physical photographs,
calibrated appearance or measurements. The source labels use the same
independent wording and pinned local font, rendered with Pillow as an offline
approximation; native canvas text needs its own later browser evidence.
Matched camera and lighting are unchanged between original and enhanced modes.

Source tests cover original immutable asset identity, all source owner
associations, actual triangular geometry of 256 side holes and 60 rear holes,
two deck bores, reciprocal indexed lower disk and landing seats, all 21
illustrative positions with guide overlap and annular tangent clearance,
original dummy support, exterior jacket endpoint custody, real caster and
rear collar and fastener support, passive terminal support and 48 view/width reciprocal
source visibility witnesses. Additional source-extracted modeled tests
exercise exact-byte admission, source current-frame pointer guard and
documentary motion commit/rollback. These are source/model checks, not a
claim of real mechanistic safety, measured performance or native qualification.
