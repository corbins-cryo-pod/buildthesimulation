# Build the Simulation

An interactive neuroengineering site centered on a neural interface designer, with the BCI Atlas, reference devices, and cortex / peripheral nerve simulations.

- Live site: https://buildthesimulation.com
- Preview (Cloudflare Pages): https://buildthesimulation.pages.dev

## Current sections

- **[Neural Interface Designer](https://buildthesimulation.com/simulations/interface-designer/)** supports surface arrays, flat shanks and vertical needles. Choose from 144 editable starting points, compare routes on up to four metal planes, and inspect optical, microchannel and hydrogel layers in plan, masks or 3D. The [design guide](https://buildthesimulation.com/simulations/interface-designer/guide/) covers JSON and CSV imports, physical-scale SVG, GDSII and DXF exports, and the limits of the geometry checks.
- **BCI Atlas:** company and lab directory and map.
- **Devices:** neural interface designs and technical briefs.
- **Simulations:** interactive cortex and peripheral nerve sandboxes.

## Archived writing

The previous News, Articles, and Ideas sections are offline. Their original Markdown is preserved in `workbench/archive/news/`, `workbench/archive/articles/`, and `workbench/archive/ideas/` for reference or a future rewrite. Writing plans and templates remain in `workbench/`. These archive files are not site routes or Astro content collections.

## Local development

```bash
npm install
npm run dev
```

Build check: `npm run build`. The site uses Astro, Preact, and Three.js.

Run `node --test tests/interface-designer.mjs tests/designer-*.mjs` to check the catalog, project formats, routing, mask exports and 3D geometry. Existing model checks use `node tests/device-geometry.mjs` and `node tests/simulation-models.mjs`.

### Independent mask readback

With Python and [gdstk](https://pypi.org/project/gdstk/) installed, run `python3 scripts/verify-designer-masks.py my-masks.zip` on a **Complete mask set** exported by the designer. Use `--catalog` after `npm ci` to regenerate and check all presets. The website itself runs without Python.

The reader combines the exported GDSII regions on each metal plane of the DIE cell. It checks each pad against its assigned site, flags shared regions between pads and reports unassigned metal. An annular contact is sampled on its rim. The check covers nominal planar connectivity only. Vias, assembly, process tolerances and biological performance need separate validation.
