import {initLab} from '../interface/state.js';
import {registerProbe} from './device.js';
import {pilotKey,restore} from './model.js';

// User-initiated transfer only. Existing wafers, assembly and reference tile
// retain their own locations. Never borrow their serial or their readings.
export function receiveProbe(s,packet){
  if(!packet?.finished)return {ok:false,message:'Finish the probe before transfer'};
  initLab(s);
  return registerProbe(s,packet);
}
export function probeWear(s,serial){
  try{
    if(!s)s=restore(JSON.parse(localStorage.getItem(pilotKey)));
    const l=s?.lab;
    const p=l?.probe?.serial===serial?l.probe:l?.stowed?.find(x=>x.serial===serial);
    if(p)return {...structuredClone(p.wear),serial,key:p.key};
  }catch{}
  return null;
}
