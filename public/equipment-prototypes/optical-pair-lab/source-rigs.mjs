// Both standalone and the host use these exact source rig loaders and action mappings.
import {loadRig,updateRig,drawLCD,nodeAction,SOURCE_SHA} from '../11-05/current/rig.mjs';
import {reading,displayMenu} from '../11-05/current/state.mjs';
import {loadOriginal,createRig,SOURCE} from '../11-07/current/rig.mjs';
export const meterSource=SOURCE_SHA,ledSource=SOURCE.glbSha256;
export async function loadMeterRig(T,fetchAsset=fetch){
 const response=await fetchAsset('/equipment-prototypes/11-05/current/instrument.glb');
 if(!response.ok)throw Error('Archive HTTP '+response.status);
 return loadRig(T,await response.arrayBuffer())
}
export function meterProjection(rig,s){updateRig(rig,s);drawLCD(rig,s,reading(s),displayMenu(s))}
export function meterHit(rig,ray){
 const first=ray.intersectObject(rig.root,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true});
 return first?{name:first.object.name,action:nodeAction(first.object,rig.root),distance:first.distance}:null
}
export async function loadLedRig(T,fetchAsset=fetch){return createRig(T,await loadOriginal(T,fetchAsset))}
export function ledCommand(a,s){
 if(!a)return null;
 if(a.type==='connect')return {action:'connect',value:{name:a.name,seated:!s.connections[a.name]}};
 if(a.type==='knob')return {action:'knob',value:s.knob===null?0:s.knob===100?null:Math.min(100,s.knob+10)};
 if(a.type==='mode')return {action:'mode',value:({CW:'TRIG',TRIG:'MOD',MOD:'CW'})[s.mode]};
 if(a.type==='limit')return {action:'limit',value:s.limit_mA===1000?200:Math.min(1000,s.limit_mA+200)};
 return null
}
export function ledHit(rig,ray,s){return ledCommand(rig.pick(ray),s)}
