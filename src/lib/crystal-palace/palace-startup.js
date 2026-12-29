// The actual Palace and its instruments are always required. A direct
// probe visit or an explicitly Fast Bond & seal visit may defer only the
// distant exterior and HDR until the operator asks for them or leaves.
const special=['benchmark','location','experiment','construction','review','anatomy'];
export function createPalaceStartup(params, {model, lighting, stopped, report, onScenery}) {
  const direct = params.get('route') === 'probes' &&
    ![...special,'graphics'].some(key => params.has(key));
  const fastBond = params.get('route') === 'bond' && params.get('graphics') === 'fast' &&
    !special.some(key => params.has(key));
  const deferred=direct||fastBond;
  let scenery = deferred ? 'deferred' : 'loaded';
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
    direct,fastBond,deferred,
    get scenery(){return scenery;},
    initial: () => load(deferred ? ['machines'] : ['lighting','machines','forest']),
    ready: loaded => !stopped()&&loaded.has('palace')&&loaded.has('machines')&&(deferred||loaded.has('forest')),
    restoreOnRoute: id=>fastBond?id!=='bond':id!=='probes',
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

// Voluntary recovery link only. The interrupted ordinary route never
// navigates automatically or silently changes the person's graphics mode.
export function offerFastBondRecovery(status,current){
  if(!status||current.searchParams.get('route')!=='bond'||
     current.searchParams.get('graphics')==='fast'||special.some(key=>current.searchParams.has(key)))return false;
  const target=new URL(current.href);
  target.searchParams.set('graphics','fast');
  const link=status.ownerDocument.createElement('a');
  link.href=target.href;link.dataset.astroReload='';
  link.textContent='Open Fast Bond & seal (garden and reflections deferred)';
  status.append(' ',link);
  return true;
}

export function resumeNativeAfterPageShow(event,interrupted,resume){
  if(event?.persisted!==true||interrupted)return false;
  resume();
  return true;
}

// In the actual layout the recovery status is a sibling outside the
// scene. Lock the ordinary interrupted stage (including its direct DOM
// route and instrument controls); the user-selected reload link stays usable.
export function showInterruptedPalace(stage,status,current){
  if(stage.contains(status))stage.after(status);
  stage.inert=true;
  status.textContent='The graphics context was interrupted. Reload this page to restart the walkthrough.';
  return offerFastBondRecovery(status,current);
}
