# Nerve Laboratory

Open `/simulations/nerve/`. The page begins at 450 ms of a six-second simulated precision grip, with the right index fingertip and thumb in contact. The live median nerve and C7 sections share a clock and parent IDs. Reduced-motion preferences pause the opening view.

## Find a section

Select a ring or a label on the right hand to open a section. **Palm** and **Back** change the drawing. **Whole wrist** opens the combined transverse plane. In **All 58 sections**, point to a hand or wrist entry to locate the cut, or choose an entry to load it. **3D** opens the relevant part of the existing limb atlas. Old links using `/simulations/nerv/` still work, including their trial state.

The gold rings mark trial targets. The double ring identifies the selected section. Contact and inspection are independent, so the same index trial can be inspected at the little finger without changing its drive. Change contact with the trial digit selector. The drawing is a qualitative anatomical locator. Its coordinates never enter the section geometry, impulse timing or counts.

## Follow the slip

1. Drag to 2,650 ms, near the center of the slip. The selected FA-I is N008036. The pinned SA-I is N001729. Their total wrist counts are 74 and 233 events.
2. In **Population**, choose FA-I, Index and 2,500 to 2,900 ms. All 1,199 matching parents are available, including silent ones. There are 1,008 active and 7,389 crossings. Click a class, frequency bin or table entry to locate the fibers. **Profiles CSV**, **Spikes CSV** and **Trial JSON** export the filtered selection. The text search jumps within the selection.
3. Clear filters, choose **Little** and watch the ulnar population. Choose **All wrist nerves** to place the trunks among the carpal bones, vessels and tendons. Click labels or zoom into a fascicle. Shift-drag to select an area.
4. **3D pathways** offers the whole route and a local volume with transverse, oblique and longitudinal cuts. The anatomical scaffold uses the existing Finger Pathway Atlas. The active path is drawn through inferred landmarks. The local block preserves profile locations, radii and parent coordinates.
5. **Microscope** opens the selected profile with its own dimensions, model cross-sections, individually inspectable structures, chemistry and cable experiment. Compare against a separate source plate. **Specimens & recordings** contains the recorded FA-I slip example U115-04, human histology, serial masks and digitized edge responses.

## Reference trial

The [complete CSV](reference-census.csv) has 58 stations and one additional C7 slab centered on the selected soma. It includes partial URL hashes, profile and parent counts, active and unresolved parents, event counts, latency quantiles, the two index-fiber latencies where present, soma intersections and supporting records. All rates below use the full trial. The denominator for mean Hz is active unique parents. Median delay includes all profiles and uses each parent’s own initiation site.

| Plane | Profiles | Parents | Active | Distinct spikes | Mean Hz | Median delay, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Median wrist | 42,811 | 42,811 | 17,314 | 355,707 | 3.424 | 57.449 |
| Ulnar wrist | 26,610 | 26,610 | 8,646 | 145,815 | 2.811 | 54.009 |
| All wrist groups | 99,083 | 99,083 | 34,046 | 528,115 | 2.585 | 57.842 |
| C7 through N008036 | 107,466 | 107,466 | 16,995 | 643,013 | 6.306 | 174.061 |
| C7 dorsal root | 107,466 | 107,466 | 16,988 | 642,811 | 6.307 | 205.755 |
| C7 ventral root | 8,467 | 8,467 | 1,724 | 59,687 | 5.770 | 0.107 |

The FA-I registered zero wrist crossings during the 400 ms before 2,500 ms and 23 during the next 400 ms. The SA-I registered 18 and 21. N008036 reaches the wrist after 2.934 ms. The linked soma slab lies 4.732 mm from the central C7 plane and is reached after 13.329 ms. The center is reached at 13.415 ms and dorsal root at 13.934 ms. SA-I N001729 has a different modeled level.

## Evidence and limitations

| Area | Delivered | Where the evidence stops |
| --- | --- | --- |
| [Anatomy and firing](population.md) | 491,136 indexed parent pathways in 22 response classes, 11 stimulus choices, alternative anatomy, branches and a complete census of this realization | Named wrist counts constrain a synthetic population. Absolute small-fiber numbers, endpoint assignments, fascicular regrouping and force correction are inferred. No endpoint was traced across an entire donor. The C7 envelope is too wide and the modeled dorsal count is 2.71 times the stained estimate. |
| [Geometry](volume.md) | Selectable cross-sections, support cells, Remak pockets, local shafts, node positions, branch identities and lagged impulses | Anatomy between local charts is interpolated. Shaft direction is locally parallel. Many support-cell depths and matrix textures are illustrative. This is not a complete connectome or cellular segmentation. |
| [Microscopy and cable solver](micro.md) | Linked organelles, four optical modes, sensory and motor endpoints, membrane current, perturbations and stability checks | Aggregate conductance cannot resolve individual molecular copy numbers. Population velocities and cable solutions differ. Mean absolute differences were 15.24 m/s across 42 myelinated fibers and 0.65 m/s across 24 unmyelinated fibers. |
| [Specimens and data](references.md) | 44 panels from 19 studies, 24 serial masks, 78 recorded slip trials and 180 digitized raster rows | Real units were recorded separately. The point-process edge model underpredicts firing. The source edge repository required sign-in. Digitized tick times are approximate. The separately fitted slip responses hold out trials within two units. |
| [TouchSim comparison](touchsim.md) | 11 centered-probe conditions, 3 supported classes and repeated runs | The largest disagreement occurs in high-frequency vibration. These are two models, with no human ground truth in this comparison. |
| Channel independence | Eight seeded repeats, sample of up to 96 distinct parents, raw centered spike-count covariance and participation ratio with leave-one-repeat-out range | The result depends on stimulus, sampling and bin width. Electrode selectivity and simultaneous recording yield are unknown. |

## Reproduction

From the repository root with Node and npm installed, run the following commands. The instrument is written in native ES modules. Public assets and the local Three.js dependency are used directly.

```sh
npm ci
NERV_FULL=1 NERV_MILLION=1 NERV_STRATA=1 node --test tests/nerv-*.mjs
node scripts/nerv-sources/check.mjs
node scripts/nerv-census.mjs > reference-census.csv
npm run build
node scripts/build-nerv-offline.mjs Nerve-Laboratory.html
```

After installing Playwright with Chromium separately, use `node scripts/check-nerv-browser.cjs Nerve-Laboratory.html`. Set `NERV_CPU=1` to force software mode or `NERV_URL` for the Astro route. Set `NERV_SCREENSHOTS` to a local output directory for captures. The offline build packages data and module workers, the licensed fonts and selected overview meshes. Original papers and external datasets require a network connection. The offline page works from disk in desktop Chromium. Links persist source data choices and the time cursor. A long selection can produce a long URL. Use the JSON export to retain the original membership.

The overview derives from BodyParts3D 3.0, © Database Center for Life Science, under [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/), via Kevin-Mattheus-Moerman and the existing V4 scaffold. Preserve the upstream credit and share-alike terms for the adapted anatomy. See [the figure manifest](../../public/nerv/plates/index.mjs) and [source notes](references.md) for the licensed human material.


## Test report

Testing used Node 24.24.0 and desktop headless Chromium 158 on shared Linux. Two production builds completed with 1,304 pages, model export and preview rendering. Temporary hard links for unchanged binary assets conserved build storage. Public ES modules are served directly. The final reference metadata and Methods updates were copied into the test output, verified against every source asset and checked in Chromium.

- The unchanged repository suite ran 3,401 tests. It passed 3,395, skipped five and failed one Vision Laboratory PRIMA handoff check. The related 53-test rerun on the integrated copy passed, including that case. No changes were made to Vision Laboratory.
- The subsequent 75-test run included 39 Nerve checks with the full, million-profile and stratified modes enabled and 36 existing regeneration tests. All passed. The figure and recording verifier passed independently.
- Chromium tests covered both WebGL with SwiftShader and Canvas software fallback, linked sections, topology, waveform navigation, exports, restored selections, microscopy, real recordings, the anatomy cameras, chamber clipping, 390-pixel mobile layout and a network-independent file launch.
- Software-only desktop playback at 1,440 × 1,024 measured 2.741 s to first draw and 4.987 s until both data sets were ready, excluding document parsing. After a brief warm-up, 284 intervals over 13.10 s averaged 21.68 frames/s. Median interval was 16.7 ms, p95 166.6 ms and maximum 633.3 ms. Interactive playback can stall. With a production build running concurrently, p95 rose to 683 ms. Forty tissue hit tests took a median 0.4 ms and p95 6.3 ms excluding paired data preparation.
- The opening planes contain 998,720 simulated crossings per six biological seconds, about 166,453 per biological second. The event log keeps each impulse through dropped frames. Temporal integration and the on-screen trail can make multiple flashes blend. This event rate measures replay workload.
- The separate million-profile benchmark required 1.66 s to generate paths, 4.55 s to pack them and 0.82 s to generate 2,227,925 crossings. Peak test process RSS was 478,660 KiB. Across the browser interaction run, peak summed Chromium RSS was about 1.05 GiB, which may count shared pages more than once. Physical GPU memory and RTX 4070 performance were not measured.

