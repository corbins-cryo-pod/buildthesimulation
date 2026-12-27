// Static artifact assertions. Run after npm run build; CI (or --browser) also checks navigation in Chrome.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import {
  ENGINE_VERSION,
  ACTIVE_ENGINE_VERSION,
} from "../src/lib/cortex/config.js";
import { INTERFACE_VERSION, INTERFACE_COMPARISON_VERSION } from "../src/lib/cortex/interface-contract.js";
const html = readFileSync("dist/cortex/index.html", "utf8");
const methods = readFileSync("dist/cortex/methods/index.html", "utf8");
assert.match(html, /Neural Interface Laboratory/);
assert.doesNotMatch(html, /Cortical Neural Interface Laboratory/);
for (const label of ['Observe', 'Experiment', 'Optimize', 'Verify']) assert.ok(html.includes(label), 'Missing lab action ' + label);
for (const marker of ['data-fields', 'data-verification', 'data-scene', 'data-plot']) {
  const occurrences = html.match(new RegExp('\\s' + marker + '(?=[\\s=>])', 'g')) ?? [];
  assert.equal(occurrences.length, 1, 'One integrated ' + marker);
}
for (const path of ['crystal-palace/fields', 'crystal-palace/selectivity', 'neuron-selectivity/verification', 'neuron-selectivity/verification/phase-2']) {
  const redirect = readFileSync(`dist/simulations/${path}/index.html`, 'utf8');
  assert.ok(redirect.includes('/cortex/') && redirect.includes('location.replace'), 'Missing lab redirect ' + path);
  assert.doesNotMatch(redirect, /data-fields|data-verification/);
}
assert.match(html, /Device registry/);
assert.match(html, /Replay &amp; inspect/);
assert.match(html, /Electrophysiology/);
for (const id of ['methods', 'fields', 'finite-contact', 'validation', 'evidence']) {
  assert.ok(html.includes('href="#' + id + '"'), 'Missing in-page reference ' + id);
}
const atlas = JSON.parse(readFileSync('dist/cortex/atlas.json', 'utf8'));
assert.equal(atlas.length, 37);
assert.equal(atlas.filter(item => item.kind === 'Morphology only').length, 21);
assert.match(html, /16 distinct human specimens/);
assert.doesNotMatch(html, /id="cx-population"|Shuffle angles|Distance cloud · default/);
assert.doesNotMatch(html, /Exploratory passive model|Synthetic passive arbor|Passive · small synaptic response/);
assert.match(html, /<option selected value="active-intracellular-spike">/);
assert.match(html, /<option selected value="clamp">Patch clamp · current clamp/);
assert.match(html, /Cells<select[^>]*><option selected value="1">1/);
assert.match(html, /Compare point contacts and finite disk/);
assert.doesNotMatch(html, /Neuron model<select/);
assert.match(html, /independent experimental validation/);
assert.match(html, /cortex\/methods/);
assert.match(html, /client="load"/);
assert.match(methods, /NEURON 9\.0\.1/);
assert.match(methods, /LFPykit 0\.6\.2/);
assert.match(methods, /no independent experimental validation/);
assert.match(methods, /571654895/);
assert.match(methods, /mixed-species/);
assert.ok(existsSync("dist/models/cortex/allen571654895/571654895.swc"));
assert.match(
  readFileSync("dist/models/cortex/allen571654895/LICENSE.txt", "utf8"),
  /commercial purposes are not permitted/,
);
for (const match of html.matchAll(
  /(?:src|component-url|renderer-url)="(\/_astro\/[^"]+)"/g,
))
  assert.ok(
    existsSync(path.join("dist", match[1])),
    `Missing asset ${match[1]}`,
  );
// Follow the current page's links, not the first matching file: incremental
// builds can leave older hashed assets in dist that must not satisfy this check.
const component = html.match(
  /component-url="\/_astro\/(CortexWorkspace\.[^"]+\.js)"/,
)?.[1];
assert.ok(component, "Missing hydrated component");
assert.match(html, /finite disk/i);
assert.match(html, /Experiment input/);
// Vite can emit a thin re-export entry plus a shared implementation chunk.
// Traverse only reachable module imports so stale output cannot satisfy this assertion.
const reachable = new Map();
function visit(name, modules = reachable) {
  if (modules.has(name)) return;
  const code = readFileSync(`dist/_astro/${name}`, "utf8");
  modules.set(name, code);
  for (const match of code.matchAll(
    /(?:from\s*|import\s*|import\(\s*)["']\.\/([^"']+\.js)["']/g,
  ))
    visit(match[1], modules);
}
visit(component);
const componentCode = [...reachable.values()].join("\n");
const worker = componentCode.match(
  /new Worker\(new URL\(["']\/_astro\/(worker[-.][^"']+\.js)["']/,
)?.[1];
assert.ok(worker, "Missing bundled numerical worker");
assert.ok(
  readFileSync(`dist/_astro/${worker}`, "utf8").includes(ENGINE_VERSION),
);
assert.ok(
  readFileSync(`dist/_astro/${worker}`, "utf8").includes(ACTIVE_ENGINE_VERSION),
);
assert.match(componentCode, /Human temporal L2 spiny cell/);
assert.match(html, /First run/);
assert.match(html, /Curated example/);
assert.match(html, /Implant geometry/);
assert.match(html, /Neuralink N1 · one 16-site thread/);
assert.match(html, /Neuropixels 1.0 · one shank/);
assert.match(html, /Contact detail/);
const populationHtml = readFileSync("dist/cortex/population/index.html", "utf8");
assert.match(populationHtml, /Cells<select[^>]*>[^<]*(?:<option[^>]*>\d+<\/option>)*<option selected value="16">16/);
assert.match(populationHtml, /<option selected value="extracellular-soma-spike">/);
assert.match(populationHtml, /id="cx-population"/);
assert.match(populationHtml, /Real-model population/);
assert.match(populationHtml, /distinct source specimens/);
assert.match(populationHtml, /Distance cloud · default/);
assert.match(populationHtml, /Shuffle angles/);
assert.match(populationHtml, /every supported cell shows its own compartment membrane voltages/);
assert.match(populationHtml, /Run population/);
assert.ok(populationHtml.includes('component-url="/_astro/' + component + '"'), "Both modes must hydrate the same workspace");
assert.match(componentCode, /unsupported positions/);
assert.match(html, /Choose a neuron/);
assert.match(html, /Also in Finger Atlas/);
assert.match(html, /Human epilepsy circuitry/);
assert.ok(existsSync("dist/models/cortex/library/allen508378649-40.json.gz"));
assert.match(componentCode, /Run .*cells|Population complete/);
assert.match(methods, /200 million node-steps/);
assert.match(html, /Whole implant/);
assert.match(componentCode, /recording-only in this laboratory/);
assert.match(methods, /single-implants/);
assert.match(html, /Applied extracellular tissue potential|Tissue scale/);
assert.match(componentCode, /extracellular-soma-spike/);
const index = JSON.parse(readFileSync("dist/search-index.json", "utf8"));
const entries = Array.isArray(index) ? index : index.entries;
// The simulations directory is deliberately a single link per laboratory.
// Deep links are still supported by direct entry, the workspace and site search;
// do not require the inline mode shortcuts removed by ec3b2b8.
const origin = "https://buildthesimulation.com";
const anchorUrls = (document, base) => [...document.matchAll(/<a\s[^>]*?\bhref=["']([^"']+)["']/gi)]
  .map(match => new URL(match[1].replaceAll("&amp;", "&"), base))
  .filter(url => url.origin === origin);
const directory = readFileSync("dist/simulations/index.html", "utf8");
const directoryLinks = anchorUrls(directory, origin + "/simulations/");
const cortexLinks = directoryLinks.filter(url => url.pathname === "/cortex" || url.pathname.startsWith("/cortex/"));
assert.deepEqual(cortexLinks.map(url => url.pathname + url.search + url.hash), ["/cortex/"],
  "The directory should list only the canonical Neural Interface Laboratory link");
assert.equal(entries.filter(entry => entry.href === "/cortex/" && entry.title === "Neural Interface Laboratory").length, 1);
for (const href of [
  "/cortex/?mode=population",
  "/cortex/?mode=selectivity",
  "/cortex/?mode=verification",
  "/cortex/#electrophysiology",
  "/cortex/#references",
]) {
  assert.ok(entries.some(entry => entry.href === href), `Supported deep link missing from site search: ${href}`);
}
for (const legacy of ["/simulations/crystal-palace/fields/", "/simulations/crystal-palace/selectivity/", "/simulations/neuron-selectivity/verification/"]) {
  assert.ok(!entries.some(entry => entry.href.startsWith(legacy)));
  assert.ok(!directoryLinks.some(url => url.pathname.startsWith(legacy)));
}
const control = "/simulations/neuron-selectivity/";
const experimentalMethods = control + "methods/";
assert.equal(directoryLinks.filter(url => url.pathname === control && !url.search && !url.hash).length, 1);
assert.ok(!directoryLinks.some(url => url.pathname === experimentalMethods),
  "Experimental stimulation methods belong within Single-Neuron Control, not in the simulations directory");
const controlHtml = readFileSync("dist" + control + "index.html", "utf8");
assert.ok(anchorUrls(controlHtml, origin + control).some(url => url.pathname === experimentalMethods && !url.search && !url.hash),
  "Single-Neuron Control must link to its experimental stimulation methods");
assert.ok(readFileSync("dist" + experimentalMethods + "index.html", "utf8").includes("<title>Experimental stimulation methods | Single-Neuron Control</title>"), "The nested methods page must remain available");

// Old links land on the lab. Numerical evidence remains archived separately.
const interfaceHtml = readFileSync("dist/cortex/interface/index.html", "utf8");
const interfaceMethods = readFileSync("dist/cortex/interface/methods/index.html", "utf8");
assert.match(interfaceHtml, /location.replace/);
assert.doesNotMatch(interfaceHtml, /CortexInterfaceLaboratory/);
assert.ok(interfaceHtml.includes('href="/cortex/"'));
assert.ok(interfaceMethods.includes('href="/cortex/"'));
assert.match(interfaceMethods, /infinite insulating plane/);
assert.ok(!html.includes('href="/cortex/interface/methods/"'));
assert.doesNotMatch(html, /value="interface"|8-contact shank|Shank drive/);
assert.match(html, /value="point">External · point contacts/);
assert.match(componentCode, /Continuous recording/);
assert.match(html, /Movable electrode/);
assert.match(html, /Near selection/);
assert.match(componentCode, /Save window/);
const fieldNotes = readFileSync("dist/cortex/finite-contact/index.html", "utf8");
assert.ok(fieldNotes.includes('href="/cortex/?field=finite-disk"'));
assert.doesNotMatch(fieldNotes, /id="disk-run"/);
assert.match(componentCode, /Watch voltage spread/);
assert.match(componentCode, /continuous-worker[-.]/);
assert.match(html, /value="disk">External · finite disk/);
assert.match(componentCode, /Run linked study/);
assert.match(componentCode, /cortex-observations\/1/);
assert.ok(readFileSync(`dist/_astro/${worker}`, "utf8").includes("linked-study"));
assert.doesNotMatch(componentCode, /Run matched comparison|8-contact probe|Archived probe/);
assert.match(componentCode, /Compare with point contacts/);
assert.ok(!readFileSync(`dist/_astro/${worker}`, "utf8").includes(INTERFACE_VERSION),
  "The retired probe solver should stay out of the lab worker");
for (const name of ["default", "evoked"]) {
  const base = `dist/models/cortex/interface/${name}`;
  assert.ok(existsSync(`${base}.bin.gz`), `Missing ${name} compartment replay`);
  const metadata = JSON.parse(readFileSync(`${base}.json`, "utf8"));
  assert.equal(metadata.config?.version, INTERFACE_VERSION, `Incompatible ${name} replay contract`);
  assert.equal(metadata.cells.length, 12, `Incomplete ${name} saved population`);
}
for (const name of ["geometry", "stimulation"]) {
  const base = `dist/models/cortex/interface/${name}`;
  assert.ok(existsSync(`${base}.bin.gz`), `Missing ${name} paired replay`);
  const metadata = JSON.parse(readFileSync(`${base}.json`, "utf8"));
  assert.equal(metadata.version, INTERFACE_COMPARISON_VERSION, `Incompatible ${name} comparison contract`);
  assert.equal(metadata.baseline.cells.length, 12);
  assert.equal(metadata.variant.cells.length, 12);
}
assert.ok(!entries.some(entry => entry.href === "/cortex/?mode=interface"));
console.log(`Cortex static artifact checks passed for the unified workspace, legacy routes, search, ${component}, ${worker} and saved replays.`);

// The CI environment already provides Chrome for the mechanics browser gate.
// Locally the static checks can run alone; --browser requests the same runtime check.
if (process.env.GITHUB_ACTIONS === "true" || process.argv.includes("--browser"))
  await import("./verify-cortex-navigation-browser.mjs");
