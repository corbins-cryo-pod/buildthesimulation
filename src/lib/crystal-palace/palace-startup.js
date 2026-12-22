// The Palace and its real instrument targets are still required. On a direct
// probe visit the exterior and HDR lighting can wait for a trip off the bench.
export function createPalaceStartup(params, {model, lighting, stopped, report, onScenery}) {
  const direct = params.get('route') === 'probes' &&
    !['benchmark','location','experiment','construction','graphics','review','anatomy'].some(key => params.has(key));
  let scenery = direct ? 'deferred' : 'loaded';
  async function load(ids) {
    const missing = [];
    for (const id of ids) {
      if (stopped()) break;
      try {
        // Decompress one model at a time on standalone headsets.
        if (id === 'lighting') await lighting();
        else await model(id);
      } catch (error) {
        if (!stopped()) { report(id,error); missing.push(id); }
      }
    }
    return missing;
  }
  return {
    direct,
    initial: () => load(direct ? ['machines'] : ['lighting','machines','forest']),
    ready: loaded => loaded.has('palace') && loaded.has('machines') && (direct || loaded.has('forest')),
    // Extend the same live scene once. A failed request can be retried
    // explicitly without re-entering a route or moving the player.
    async restore({retry = false} = {}) {
      if (stopped() || (scenery !== 'deferred' && !(retry && scenery === 'failed'))) return;
      scenery = 'loading';
      onScenery(scenery);
      const missing = await load(['lighting','forest']);
      if (stopped()) return;
      scenery = missing.length ? 'failed' : 'loaded';
      onScenery(scenery);
    },
  };
}

export function probeWorkbenchURL(params) {
  return '/simulations/foundry/bench/?probe=' + encodeURIComponent(params.get('probe') || '03');
}

// The operator may have changed kits since the deep link. Keep the current
// kit, leave automatic playback paused, and offer a choice of destinations.
export function recoverProbeGraphics(root, current, culture, dispose) {
  const workbench = probeWorkbenchURL(current.searchParams);
  try {
    culture?.pauseProbe();
    if (culture?.active) culture.save();
  } catch (error) { console.warn('Palace route save',error); }
  // Abort in-flight downloads and end XR before showing the recovery links.
  try { dispose(); } catch (error) { console.warn('Palace graphics cleanup',error); }
  root.innerHTML = `<div class="palace-stage">
    <div class="palace-fallback-intro palace-recovery" role="alert">
      <strong>The laboratory lost its graphics connection.</strong>
      <p>The smaller workbench uses the same probe and your last local save.</p>
      <a data-resume-probe>Open workbench only</a>
      <a data-reload-palace data-astro-reload>Reload laboratory</a>
    </div></div>`;
  const resume = root.querySelector('[data-resume-probe]');
  resume.href = workbench;
  root.querySelector('[data-reload-palace]').href = current.href;
  resume.focus({preventScroll:true});
}
