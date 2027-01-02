# 06-03 — CELLINK LUMEN X Gen3: documentary physical source
## Verified reference and scope
The exact registry station is the third-generation CELLINK LUMEN X digital-light-processing bioprinter. This source is a dry, unpowered exterior and retained documentary geometry review only. It does not implement a printing or exposure cycle, optical source, optical alignment, optical path, materials, biological specimen, calibration, measurement, real interlocks or operating instructions. No hardware, clinical, headset, or formal engineering acceptance is claimed.

Primary sources (viewed independently as visual references):
- [CELLINK exact Gen3 product](https://www.cellink.com/product/lumen-x/): published exterior 414 × 373 × 451 mm and integrated 10-inch display.
- [CELLINK 2023 Gen3 brochure cover](https://www.cellink.com/wp-content/uploads/2023/11/LUMEN-X_Gen-3_Brochure_US-Letter_16.11.23.pdf#page=1): rounded dark control fascia, central recessed display, repeated interface/relief silhouettes, pale solid deck and right amber shield.
- [Same primary brochure p.4](https://www.cellink.com/wp-content/uploads/2023/11/LUMEN-X_Gen-3_Brochure_US-Letter_16.11.23.pdf#page=4): raised amber cover, white upright plate, two vertical dark openings with rows of round reliefs, central pale carriage and dark star grip, lower metallic bracket, interchangeable platform family and circular deck-well silhouette with two small retaining forms. Visual cues only; no procedure is transcribed.
- [OEM Gen3 modular platforms](https://www.cellink.com/product/lumen-x-build-platform/): explicitly documented 70 × 45 mm platform family.
- [Gen3 distributor side photograph](https://paralab.es/productos/lumen-x-gen-3/): sloped amber front and rounded upper profile, pale side housing and upper-rear circular pivot. This supports the visible family hinge location, not the inferred joint internals, angle or exact motion.
- [VIT instrument identity](https://crf.vit.ac.in/research/instrument/249): installed family identification, not measured installed dimensions.

## Source implementation
The rounded fixed cabinet retains the exact original metric instrument datum x=−132 mm, z=−15 mm. Four grounded feet seat into the opaque lower frame. The pale broad deck is physically supported by the base. The fascia has actual central display aperture, two true passive disconnected front interface apertures and a circular relief, with supported insets and concealed rear returns. A narrow opaque concealed upper return physically seats between cabinet front, upper fascia rear, passive trim backing and underside of the broad deck, closing the former source-indexed side-to-side slit without changing the visible exterior. Front marks are plain authored documentary text, never OEM graphics.

The retained amber cover has separate actual translucent side, sloped front and upper sheets around a hollow volume (not a tinted solid block). The source inferred continuous hinge pin, true bearing bores, side retaining sleeves and butt-seated end caps physically retain this same rigid cover. The 72° illustrative angle is not an operating parameter or manufacturer joint dimension. The real dry carriage has two actual upright plate slots, fixed dark guide backings, rails and captive sliding shoes, pale central carriage and observed star relief. Same rigid plate, bracket and support bridge translate 38 mm only in the fully open documentary pose; these distances and constraints are source geometry, not instrument settings. No real drive or hidden optical path. The plate is the documented 70 × 45 mm family, with inferred thickness and seat geometry. No biomaterial or sample is modeled.

The circular deck well is an actual opening with a fitted ring, shoulder and opaque seated blind insert; no see-through optical path. The passive rear fascia depicts interface-family silhouettes only, unpowered and disconnected; rear location and trim are inferred. Amber and dark materials and exact local fastening are illustrative, not optical wavelength/transmission or material-property measurement.

Source labels are 7 geometric documentary plaques drawn with the site-pinned Twentieth Century face. Source picker never treats a transparent shield or plaque as opaque. All selected components are actual current rendered-source nodes and use current source canvas, camera, pose and trusted pointer ownership. Motion uses the current native frame presentation clock (first delayed frame presents old pose; capped later actual elapsed frame deltas; generation and captured-motion identity prevent stale callback takeover); no encoded machine timings. Source controls are purely local geometry. Source lifecycle guards context loss/restoration, hidden and retired document, current exact DOM owner and current renderer.

## Original immutable comparison
- Direct original exact 47,892 bytes SHA256 366472d666703e547a781ceff8b61fd0a35f90bebaf75b23b2b305de16d89de2, actual decoded 24 mesh primitives/580 triangles.
- Historical exact gzip 35,281 bytes SHA256 02701f50d97e251369cb72aec56fc8abae888a20cb98e2bd036ed29c8b0daf17; exact raw 103,048 bytes SHA256 866df8126c8aa64ced27834bb41a526d897f9e905762ef9d360653739ff511fa; 40 actual meshes/9,532 triangles. Two intact original embedded PNG owners [22] mesh_18 (4,704 bytes 410×92) and [23] mesh_19 (4,660 bytes 549×101). Historical world placement y=.76…1.211 remains unchanged; original direct detached invented desk remains original and is not part of the OEM source reconstruction.
- The original simulator, solver, point/ruler readout, historical location, generator, originals, verification data and interaction manifest stay exact. Only a single additional navigation link is added to the original page. Source comparison uses unchanged common world cameras spanning historical and ground source coordinates, zero clipping in whole named views; close cameras intentionally are enhanced documentary macros.

## Reproduction and honest verification boundary
Use pinned Three r182, Node22 and Node24; run original and new source tests; compare exact compact geometry manifests:
```
node --test tests/equipment-06-03.test.mjs tests/equipment-06-03-physical.mjs
node scripts/equipment-models/06-03/source-geometry.mjs manifest.json render-data.json
python scripts/equipment-models/06-03/render-labels.py render-data.json figures
blender -b -P scripts/equipment-models/06-03/render-source.py -- render-data.json figures
```
Offline actual-source geometry figures are not browser screenshots. Source tests prove actual indexed seating/apertures, retained same-body source movement, geometry source ownership, and original pins, not physical equipment operation. Native browser QA and physical hardware acceptance are separate.
