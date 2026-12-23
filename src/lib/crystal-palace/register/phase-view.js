import {Group,Vector3} from 'three';
import {createPilot} from '../pilot/interaction.js';
import {createFoundry} from '../foundry/runtime.js';

// Use the live scene factories and control registration in an isolated frame.
// The archive keeps only one instrument. Never mount a second running lab.
export function phaseView(id,visit){
  const root=new Group();
  const build=visit.group==='Phase I'?createPilot:createFoundry;
  const api=build({root,inspection:{id,route:visit.key},cover(){},tell(){},
    view:()=>({eye:new Vector3(0,1.4,1),direction:new Vector3(0,0,-1),xr:false})});
  const {part,entries}=api;
  api.dispose();
  part.removeFromParent();
  return {part,entries,rest:root};
}
