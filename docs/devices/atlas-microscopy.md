# Atlas microscopy · 1.0.0

Use Microscopy-Shared-Kit.zip v1.0.0 or the patched checkout. Read manifest.json or docs/devices/atlas-microscopy.md, add the specimen factory under src/lib/crystal-palace/imaging/atlas/specimens/ and its device row in catalog.mjs, then run node scripts/build-microscopy.mjs and node --test tests/atlas-microscopy.mjs. Reuse the shared loader and keep all rendering and controls in it.

## Public interfaces

The existing Crystal Palace imaging entry remains src/lib/crystal-palace/imaging/specimen.js. Its specimen(), column(), heightAt(), sample() and drawImage() continue to handle earlier fabrication and assembly snapshots. An atlas ID in the catalog now resolves through the same specimen lookup. The raster path in specimen-image.js recognizes bts.atlas/1. The geometry adapter uses actual axial intersections and returns the material response of each closed solid. For quantitative measurements use the calibrated atlas mesh and labInputs(). Legacy rows that describe equivalent disks keep their previous meaning.

For offline use, or from another device page, import the shared module directly from the project root.

```js
import {
  loadSpecimen, registerSpecimen, validate, labInputs,
  rasterAtlas, modelGLB, assembly, project, preset
} from './src/lib/crystal-palace/imaging/atlas/loader.mjs';

const specimen = loadSpecimen('BTSD-0004');
const view = preset(specimen, 'contact', 'sem', 1, 640/416);
const light = rasterAtlas(specimen, 640, 416, {...view, mode:'bright'});
const sem = rasterAtlas(specimen, 640, 416, {...view, mode:'sem'});
const solid = rasterAtlas(specimen, 640, 416, {...view, mode:'3d'});
const glb = modelGLB(specimen, true, 1);
const inputs = labInputs(specimen);
```

The arrays are RGBA bytes. Use the same preset for registered images. A 3D frame uses neutral lighting and the same projected solids without detector or optical postprocessing. The GLB is a Blob. The second argument selects a detailed local export. The assembly map links each batch member to its instance and site. The electrical record keeps reported and unknown values separate. Changing the detector does not alter it.

## Register one device

1. Start with atlas/specimens/coupon.mjs. The factory must return plain data. The module packer supports named local imports and named exports. Keep dependencies inside the atlas directory. Use a stable device ID, a revision, and a unique part and instance key for each geometry group and physical instance.
2. Add one named import and one catalog row to atlas/catalog.mjs. Use the catalog’s device_id exactly. A row such as `{id:'BTSD-0004',title:'Neuropixels 1.0',create:neuropixels,device:true}` activates the generic embedding for that page. The test coupon has device false. New IDs require no changes in image.mjs, controls.js, the worker, the mesh writer or the Astro template.
3. Run the offline build and tests from the repository root. Open dist/Atlas-Microscope.html and select the new title. For one-off tests, use registerSpecimen(record) in Node or window.instrument.register(record) in the viewer. A duplicate ID is rejected. Inspect a new revision in a fresh session or register a distinct test ID.
4. Build the site normally. The generic Astro device template embeds /atlas-microscope.html?id=BTSD-0004 for Neuropixels. Deep links use #sem/tip, #both/contact, #light/array or #3d/full when the named field exists. Every page uses the same static resource. Refresh the generated offline HTML after a change. Include the source revision and compare the pinned hash.

## Contract

schema.mjs validates shape, units, identity, masks and connections. Registration preflights distinct solids and freezes a private copy. The validator checks structural consistency. Check physical correctness and evidence separately for each revision.

| Record | Interpretation |
| --- | --- |
| format, id, revision | bts.atlas/1, site device key and geometry revision. |
| units, axes, origin, pose | Local µm. Euler angles in degrees about X, Y, Z, then translation. A part instance is transformed before the common pose. Use pose for fixed registration. User stage motion is separate. |
| dimensions, limits, lod | Positive width, length, thickness. Projected field range in µm. Fine and coarse mesh thresholds in field width and projected pixels. |
| parts, faces, layers | Named solids and bottom-to-top layer labels. Define the real solids for each resolved thickness. Bind top, wall, bottom or all to material IDs. exposed identifies available contact masks. Bury geometry with its actual covering solid. |
| shape | Convex counterclockwise prism, cylinder, rectangular aperture with circular through-hole, grooved contact, or indexed triangle mesh. Mesh accepts flat xyz and triangle indices, assigned as one face group. Split material or electrical patches into separate named groups. Use closed solids for depth-column queries. Supply bends as precomputed vertices in the chosen pose. |
| instances | Each has a unique id, at in µm and optional rotation in degrees. Repeated shapes share buffers. assembly(spec).batches preserves the instance-to-site link. |
| openings | Reference an aperture part and mark through. Blind apertures must name a separate floor. The hole is actual absent geometry. |
| materials | Separate optical RGB, roughness, metallic fraction, transmission and response profile, SEM yield in illustrative levels, mechanical modulus and electrical conductivity. Use plain for general materials. Calibrated-looking tones are illustrative. |
| sites, terminals | Persistent IDs, integer index, part, instance, local center, exposed mask, terminal, nominal projected area and independently known wet area. Use null where unknown. A tip reference can have a terminal without being a numbered recording site. |
| circuit | Kind, maxChannels, reference and return IDs, test conditions, impedance and routing. Routing is null or a list of banks. Each bank consists of unique [terminal ID, channel] pairs. Avoid guessing a switch matrix. |
| fields, initial | Named landmarks, center, width, aperture, tilt for each instrument, roll and optional focus or follow rule. The initial site is a zero-based geometric index. |
| provenance | Stable evidence keys, status, source, note and uncertainty. Machine checks cannot verify the content of a citation. |

## Geometry and image formation

The loader projects solids onto a depth buffer in camera-local coordinates. It evaluates object-fixed relief and material profiles on the visible faces. Repeated TiN sites share ordinary geometry and acquire denser relief near the selected field. Small projections can use a coarse envelope. Site positions, aperture geometry and numeric areas remain in the source model. The full GLB instances one grooved contact. The detailed cutout has finer statistical grain and a local origin, with its original offset in node extras. The synthetic grain is illustrative at every level.

The model’s recording face is z = 0 and its underside is −24 µm. Add 12 µm to recover the former midplane datum for the recording face. Convert µm to mm with 0.001 for site interfaces and to metres with 0.000001 at the glTF root. The existing registry plate and licensed viewer load glTF into millimetres. A parent conversion must leave the model node’s existing root scale intact. The atlas does not send an already scaled group through the site’s millimetre GLTFExporter a second time.

Light uses an approximate 0.218 λ/NA in-focus Gaussian and depth-dependent spread, with a filtered image pyramid. It approximates transmission to the nearest opaque layer on the same ray. SEM uses the nearest surface, finite beam blur, local gradient, rim enhancement, a directional screen-space horizon, deterministic grain on the specimen and scan noise tied to the sensor. Shadowing is an estimate from visible geometry. No full diffraction, charging, electron transport, calibrated spectroscopy, nonlinear mechanics or circuit solver is implied. labInputs supplies the linkage for compatible numerical models. No undisclosed wiring, reference selection or impedance is inferred.

## Methods

- [Nikon numerical aperture](https://www.microscopyu.com/microscopy-basics/numerical-aperture) and [depth of field](https://www.microscopyu.com/microscopy-basics/depth-of-field-and-depth-of-focus)
- [JEOL secondary electron image](https://www.jeol.com/words/semterms/20121024.070958.php) and [edge effect](https://www.jeol.com/words/semterms/20121024.012800.php)
- [Electrochemical impedance reporting](https://www.nature.com/articles/s44287-024-00126-6)
- [imec production dimensions and SEM figures](https://1d1204a4-e092-4bd5-ab7d-6d350a74299f.filesusr.com/ugd/328966_c5e4d31e8a974962b5eb8ec975408c9f.pdf#page=2)
- [Engineering assumptions](https://buildthesimulation.com/models/neuropixels-engineering/specification.json) and [optical reference](https://www.protocols.io/view/painting-neuropixels-probes-and-other-silicon-prob-wxqffmw.pdf#page=3)
