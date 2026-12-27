// One generator, lead and scope serve the witness and device paths. The
// waveform and load are recalculated against whichever specimen is present.
// Each ordinary experiment save contains a pointer in time (rackRevision).
// There is no independent third save that could resurrect a discarded patch.
import {restoreSignal} from './signal.js';

export function sharedRack(readOther){
  let latest,revision=0;
  const valid=n=>Number.isSafeInteger(n)&&n>0&&n<Number.MAX_SAFE_INTEGER?n:0;
  const physical=s=>JSON.stringify({...s,phase:0});
  function accept(signal,n){
    const next=restoreSignal(signal);
    if(next&&valid(n)>revision){latest=next;revision=n;}
  }
  function stage(bench){
    const signal=restoreSignal(bench.signal);
    if(!signal)throw Error('Invalid signal rack');
    const next=revision+Number(!latest||physical(signal)!==physical(latest));
    // No rack state changes until the active experiment has been written.
    return {revision:next,commit(){latest=signal;revision=next;return next;}};
  }
  return {
    stage,
    enter(key,bench,local,connect){
      if(!latest){
        accept(bench.signal,local);
        const other=readOther(key,revision);
        if(other)accept(other.signal,other.revision);
      }
      if(!latest){latest=restoreSignal(bench.signal);revision=1;}
      if(physical(bench.signal)!==physical(latest))connect(bench,latest);
      bench.signal.phase=latest.phase;
      return revision;
    },
    publish(bench){return stage(bench).commit();}
  };
}
