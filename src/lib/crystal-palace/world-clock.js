export const hoursAt = (environment, now) => {
  const elapsed = environment.clock ? (now-environment.anchor)/3600000 : 0;
  return ((environment.hour+elapsed)%24+24)%24;
};

// Only the initial public lobby or its sole read-only provenance flag.
export function coldPublicClockEntryAllowed(params) {
  return params.size===0||(params.size===1&&params.get('balancedRenderQA')==='1');
}

// The first public wall-clock view has an authoritative time before it is
// displayed. Do not animate from the provisional loading preset. This
// one-shot gate owns no clock or persisted settings.
export function createColdPublicClockAlignment() {
  let authoritySeen=false,manualEdited=false,pending=false,consumed=false;
  return {
    authoritative({publicNull,clock,beforeReady}) {
      pending=!authoritySeen&&!manualEdited&&!consumed&&publicNull===true&&clock===true&&beforeReady===true;
      authoritySeen=true;
    },
    manualEdit() {manualEdited=true;pending=false;},
    advance(displayed,target,clock,role) {
      const align=!consumed&&pending&&clock===true&&(role==='visitor'||role==='guest')&&
        Number.isFinite(target)&&target>=0&&target<24;
      pending=false;consumed=true;
      return align?target:displayed;
    }
  };
}
