# Biohybrid Interface Laboratory

The public entry is [Biohybrid Interface](https://buildthesimulation.com/simulations/biohybrid-innervation/). The page asks how much evidence a proposed independent channel actually has. A modeled encounter, a host spike, a causal control and recognition of a command are different observations. Keep their denominators separate.

## Finding the experiments

| Fragment | What to try | Evidence to retain |
| --- | --- | --- |
| `#growth` | Replay days 0–90 in the two growth directions. Switch between arrays, study tile, interface, well and atlas. | The live arrays and archived study tiles have separate populations and well IDs. |
| `#census` | Filter by the first failed screen, use the arrow keys to select a well and press Enter to inspect it in the viewer. | The map must reconcile with the numerical exclusions for every live run. |
| `#trials` | Compare two conditions on shared seeds and repeat either row with the chosen geometry. | A replay changes both displayed arrays. Only the archived side is checked. A comparison uses five or ten shared seeds. |
| `#bridge` | Pin a relay, block transmission and compare the recorded potential with the host response. Inspect the path and source components. | Temporal order alone cannot identify synaptic dependence. Check the matched intervention. |
| `#axon` | Start with four cells. Calculate matched controls, select the matrix row and compare the propagation and voltage traces. | The full 128-cell case remains preset 01. Both arms of each bipolar projection belong to one simulated cell. The model assumes that the projections already exist. |
| `#modalities` and `#assays` | Compare stimulus families or inspect the individual component assays. | The coupled solver reads its own publication manifest. Calculation and release qualification are separate. |
| `#merkel` | Follow the same parent across a fixed or routed design. Compare reset commands with continuous schedules. | All 128 synthetic layouts remain in the denominator, even those that lack enough candidates. The data are stored simulated results. |
| `#two-wells`, `#drg`, `#selector`, `#gate`, `#atlas` | Inspect the original demonstrations and the 16-panel study atlas. | Trial identities apply within each experiment only. |
| `#resources`, `#questions`, `#observations`, `#files` | Read the methods, inspect an individual finding or retrieve a complete research kit. | The investigation register points to the source member behind each answer. |
| `#notebook` | Pin a run, change one parameter and compare the summaries. Annotate the pin and export JSON. | Pins are local to the browser. The log retains summary settings where available. Use each model's native exports for numerical traces. |

### Navigation and maintenance

The Astro page is in `src/pages/simulations/biohybrid-innervation/index.astro`. Its section registry is in `src/lib/innervation/sections.js`. The workspace lazy-loads each workbench and retains the mounted instance across changes of section. The bridge and axon components can run independently with `?standalone=1` on their original routes. Ordinary visits to the old addresses preserve the query and map legacy fragments to the combined page.

The methods and question reader imports the corresponding article from the original static route. Keep those routes, IDs and source citations intact. The report, original component assays and independent research editions have isolated same-origin documents so their controls, IDs and clocks can coexist. Their full-length documents resize with the parent page.

A workbench emits `biohybrid:result` with a section ID, title, metrics, note and optional settings. The notebook only pairs records from the same experiment. Measurements join on their actual labels. Missing values display a dash. The export format is `biohybrid-summary/1` and pinned records use the local storage key `biohybrid-log-v1`.

## Data provenance

- The 190 design trials come from `src/lib/innervation/compact-trials.csv`. The 300 conversion trials are in `public/innervation/paired-sensitivity.csv`. The replay uses the original model and compares 11 day-90 counts. Separate pad positions from the same growth run do not create independent seeds.
- The archived weighted loss study in `src/lib/innervation/Day-90-Loss-Sensitivity.csv` came from model revision `284538a`. Its 40 rows include the prior geometry and two single-term perturbations of the compact model. Losses use proportional attribution on each day of death. The related `public/innervation/loss-audit.csv` has a different set of conditions. Both tables remain available. Only the first two trial series support live replay.
- The four-hour Merkel archive contains 3,665 members. Its manifest covers the other 3,664 files. The 273 investigations, 61 source observations and 107-page report can be read separately. The small interactive explorer uses `src/lib/merkel/layouts.json`. The two-dimensional diagrams round transverse coordinates to two decimal places and retain the original coordinates in the archive.
- The supplied `Merkel-Well-Research.zip` is 69,631,124 bytes. Its SHA-256 is `d42e9bd46514d6d6e12c5baf73ba33bf3162aac9e53542f9d9d8493d2daca9b5`. Seventeen individually verified pieces preserve the original compressed bytes. The file browser uses byte offsets from the local headers to retrieve only the pieces needed for a selected member and verifies the uncompressed member against its digest.
- Four smaller research ZIPs, two Merkel reports, the receptor drawing and five standalone HTML editions live under `public/innervation/merkel/`. The separate DRG viewer corrects its title and skips a zero-length drawing segment. Source kits stay intact.

## Rebuilding and checking the data

Use a current Node 24 installation and Python 3. The packaging scripts use only the Python standard library and read the supplied ZIP as data. To restore the original locally, use the full download on `#files` or concatenate the parts listed in `archive.json` in order.

```sh
npm ci
python3 scripts/merkel/package-research.py /path/to/Merkel-Well-Research.zip
python3 scripts/merkel/extract.py /path/to/Merkel-Well-Research.zip
node scripts/merkel/check.mjs
node --test tests/innervation-*.mjs
node public/innervation/verify-graft.mjs
node scripts/innervation-replay.mjs
```

The replay can take many minutes. For three independent workers, run the replay command concurrently with arguments `0 3`, `1 3` and `2 3`. Each worker verifies a disjoint set of rows. Together they must cover 490 rows.

Run the normal site tests and build before checking the built routes.

```sh
npm test
npm run build
node scripts/verify-biohybrid-build.mjs
node scripts/verify-axon-interface-build.mjs
node scripts/verify-axon-stage2-build.mjs
```

The separate Stage 2 verifier checks the source manifest and linked evidence. At integration, the existing lockfile differed from the one recorded in the Stage 2 evidence. The interface reports the development checkpoint until the evidence passes its independent release checks. Preserve any failed diagnostic when updating the release.
