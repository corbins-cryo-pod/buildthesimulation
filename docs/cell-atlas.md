# Cell Model Atlas

The Astro route at `/cells/` combines existing project assets and four checked-in data packs. Site builds read only local files. The gallery and table show all matches in one continuous list. The browser loads the metadata index once and keeps all matching labels searchable. A shared observer mounts drawing canvases within 900 pixels of the viewport and releases them as they move away. Old page links scroll to the corresponding entry. Each drawing has a content-based URL.

## Collections

| Material | Entries | Source and treatment |
| --- | ---: | --- |
| Human electrical models | 16 | Original cortex model registry, fit and launch ID. Two historical basket cell fits use a newer Allen reconstruction for the same specimen. |
| Human cortical centerlines | 9 | Original Finger Atlas paths, with the region taken from the Allen specimen. |
| H01 | 12 | Original retained components of proofread human temporal cortex skeletons. |
| Human retinal tracings | 84 | Existing Vision Laboratory archive, checked against each SWC digest. |
| Additional Allen reconstructions | 643 | [Allen Cell Types Database](https://celltypes.brain-map.org/), human and mouse specimens with reconstruction files. An additional 25 records enrich the existing entries above. |
| Other NeuroMorpho.Org tracings | 98 | [NeuroMorpho.Org](https://neuromorpho.org/) records selected by accession. Two overlapping retinal accessions are skipped. |
| Fruit fly skeletons | 42 | [FlyEM Male CNS v1.0](https://male-cns.janelia.org/download/), one example per selected type. Coordinates in units of 8 nm are multiplied by 0.008 for µm. |
| Nematode anatomy | 302 | [OpenWorm c302](https://github.com/openworm/c302) NeuroML models of Virtual Worm geometry. |

Source links, archive names, citation identifiers and available reconstruction status are carried in the index. The labels group records for browsing and vary in specificity. A driver line alone does not establish expression. Neither type counts nor frequencies estimate population prevalence.

See the [atlas credits](https://buildthesimulation.com/cells/#sources) for study citations, licensing, changes and acknowledgments. Retain the [Allen terms](https://alleninstitute.org/legal/terms-of-use) for research and noncommercial use. NeuroMorpho.Org, H01 and FlyEM include CC BY 4.0 material. Credit the original contributing laboratories and publications for individual records. The OpenWorm license ships with the packs and is included on the page.

## Measurements and display

The catalog measures centerlines before display reduction. Extents use the per-axis range of segment endpoints. Total length excludes soma contours. A fork has more than one child and a tip has none, excluding soma samples. Isolated non-soma points count as tips but add no length. Disconnected components remain separate. Branch and tip counts require a retained SWC tree.

Sholl profiles count intersections of non-soma segments with spheres centered at the mean of labeled soma points. The 32 radii use a specimen-specific step rounded up to the nearest 0.1 µm. The nearest point splits each segment into radial halves so that a chord can contribute two crossings. Each half includes only its outer endpoint. Profiles include all retained compartments even when the display hides some. Source incompleteness, sectioning and orientation can affect comparisons. The current-clamp values come from Allen summary fields ef__vrest, ef__ri and ef__tau, rounded to one decimal place.

The binary for one drawing is a sequence of little-endian 16-bit unsigned integers. Each path starts with a compartment code and point count followed by XYZ triplets. Codes 0 through 4 mean unassigned, soma, axon, dendrite and apical dendrite. Points are relative to the bounding box minimum and share one scale of maximum extent divided by 65,535. Display simplification uses Douglas–Peucker separately on each chain with tolerance at most 0.5 µm. For quantitative reuse, follow the original source links.

## Refreshing the packs

Run from the repository root using the project's Node version and Python 3.10 or newer. Only the fly importer needs pyarrow. Keep the cache outside the repository. Use a new cache directory to refresh remote inputs.

```sh
cache=$(mktemp -d)
python3 scripts/cell-atlas/download.py "$cache"
python3 scripts/cell-atlas/build-worm.py "$cache/worm.json" "$cache/worm"
python3 scripts/cell-atlas/build-fly.py "$cache/fly.json" "$cache/fly"
node scripts/cell-atlas/import.mjs "$cache"
node --test tests/cell-atlas.mjs
```

The importer takes an optional final argument of `allen`, `nmo`, `worm` or `fly` to update just one collection from its cache. It serializes each collection as gzip-compressed JSON with display paths encoded in base64, split into numbered 300,000-byte parts. The server concatenates each series in order. Archive updates can change the results. Review raw SWC hashes, accession changes, counts, examples and licensing before updating the snapshot tests.

To check the UI, run the site locally. Open `/cells/?cell=NMO_307495,NMO_10069` to compare human and mouse Purkinje dendrites, `/cells/?layout=plot&plot=tau` for electrophysiology, and `/cells/?region=Retina&species=Human` for retinal tracings.
