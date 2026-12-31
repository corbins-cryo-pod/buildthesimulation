// Build-only manifest. The Palace, workbench, guide and sweep worker must
// all see the same version even when a client retains earlier public JS.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {licensed64DArtwork,masmanidisNotice} from './masmanidis-publication.mjs';

const root=join(process.cwd(),'public','simulations','foundry');
const stems=[
  'probe-palace','probe-receivers','probe-station','probe-native-map','probe-transport','cleanroom-workpiece-3d',
  'probe-bench','probe-automatic','probe-state','probe-catalog','probe-checks',
  'probe-gaps','probe-register','probe-solids','probe-specimen','probe-drawer','probe-adapter',
  'physics','physics-64d','physics-ac','physics-display','physics-films','physics-hardware',
  'physics-peripheral','physics-silicon','physics-worker',
  'cleanroom-64d-artwork','cleanroom-64d-pcb-artwork','cleanroom-64d-pcb-plan','cleanroom-64d-pcb-mesh',
  'cleanroom-64d-die-artwork','cleanroom-64d-die-mesh',
  'cleanroom-data','cleanroom-device-profiles-3d','cleanroom-flex',
  'cleanroom-models','cleanroom-peripheral','cleanroom-retinal-3d','cleanroom-retinal',
  'cleanroom-silicon','cleanroom-utah-3d'
];
export const modules=new Map(stems.map(name=>{
  const source=readFileSync(join(root,name+'.js'),'utf8');
  return [name,name==='cleanroom-64d-artwork'?licensed64DArtwork(source,masmanidisNotice()):source];
}));
const hash=createHash('sha256');
for(const [name,source] of modules)hash.update(name+'\0').update(source).update('\0');
export const revision=hash.digest('hex').slice(0,16);
export const probeRuntime='/simulations/foundry/runtime/'+revision+'/';
