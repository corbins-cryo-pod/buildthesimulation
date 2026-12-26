// Assign each day-90 well to the first screen it failed. This is a display
// projection of the active run. No probabilities are recomputed here.
import {exclusions} from './array-signal.js';
import {columns} from './array-geometry.js';

export const losses = [
  ['lost', 'Cell loss', '#41494a', 'The cell did not survive until day 90.'],
  ['unreached', 'No entry', '#789093', 'The graft did not enter tissue or the host did not reach the receiver.'],
  ['distant', 'No approach', '#bf9060', 'No host–graft encounter was recorded within 8 µm.'],
  ['unassigned', 'No mature link', '#cd6a46', 'A close approach did not produce a mature assumed link.'],
  ['multiple', 'Many partners', '#815e8f', 'This well has more than one mature partner.'],
  ['shared', 'Shared parent', '#9e4056', 'The only partner is also linked to another well.'],
  ['transfer', 'Input test', '#3d79a4', 'The receiver failed one or both input tests.'],
  ['drive', 'Local drive', '#416257', 'A unique link survived the earlier screens, but the local pulse screen failed.'],
  ['pass', 'All screens', '#00ad89', 'The well passes every modeled screen. Functional transfer in tissue remains untested.']
];

export function classify(run) {
  const {cfg,n,host,death,state} = run;
  const degree = new Uint32Array(n);
  const partner = new Int32Array(n).fill(-1);
  const index = new Uint8Array(n);
  const copy = new Uint8Array(n);
  for (const link of host.contacts) {
    if (link.day>90 || !link.assigned || link.ready>90 || death[link.i]<=90) continue;
    degree[link.i]++;
    partner[link.i] = link.j;
    copy[link.i] = Number(link.copy);
  }
  const groups = losses.map(() => []);
  for (let i=0; i<n; i++) {
    const level = state[i*91+90];
    const code = level<4 ? level : level===4 ? (degree[i]>1 ? 4 : 5) :
        level===5 ? (!cfg.out && !copy[i] ? 6 : 7) : 8;
    index[i] = code;
    groups[code].push(i);
  }
  const totals = exclusions(n,cfg.out,run.series[90]);
  const agrees = losses.every(([key],i)=>groups[i].length===totals[key]);
  return {index,groups,degree,partner,agrees,cols:cfg.out ? columns(cfg) : 64};
}
