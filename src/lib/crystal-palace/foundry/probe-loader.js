// Resolve the entire module graph from the publication selected by Astro.
// Embedders without an Astro host can still provide the regular static files.
export function loadProbeKit(stage){
  const root=stage.closest?.('[data-probe-runtime]')?.dataset.probeRuntime??'/simulations/foundry/';
  const url=root+'probe-bench.js';
  return import(/* @vite-ignore */ url);
}
