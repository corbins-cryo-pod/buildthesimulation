# Optogenetics 0.3 website integration

The [Astro page](../../../src/pages/simulations/optogenetics/index.astro) owns `/simulations/optogenetics/`. It uses the [shared laboratory components](../../../docs/laboratory-ui.md), Vite workers and the same markup, sources, cell data, and verification records as the offline edition. Keep the LAB-PANELS markers in `src/page.html`. A static index at the same route would conflict with Astro.

The standalone download lives outside the simulation viewer publishing pass so it can run without network resources. The server delivers the HTML source as plain text to keep CDN scripts out of the offline file. The download link supplies its final .html filename. From the repository root, regenerate it whenever workbench content changes.

```sh
node --test workbench/optogenetics/tests/*.test.mjs
python3 workbench/optogenetics/tools/build-check.py
python3 workbench/optogenetics/tools/build.py
cp workbench/optogenetics/optogenetics-laboratory.html public/downloads/optogenetics-laboratory.html.txt
npm run build
npm run preview
```

Use Playwright for Python with Chromium in a second terminal. Supply the origin printed by the preview server.

```sh
python3 workbench/optogenetics/tools/browser_site.py http://localhost:4321
```

The test exercises navigation, mobile controls, theme switching and a matched chloride calculation in both editions. It compares the downloaded bytes with the checked-in file. The existing `browser_regression.py` and `browser-advanced.py` suites cover additional standalone workflows.

The original reviewed v0.3 integration used commit `836b9e38323137a26e2ecdf79b2b5dee22b27e93` as its baseline. Earlier review and deployment reports describe that historical work.

Additional opsins remain reduced exploratory models. MicroLED optics are approximate. Populations are independent copies. Thermal hotspots are unresolved, and temperature does not feed back into electrophysiology. Cleanroom imports provide provenance only.
