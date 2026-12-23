// Logical experiment state is independent of rendered equipment and XR sessions.
import {createFilm,restoreFilm,stepFilm,filmAction,atFilm,canSeatFilm,seatFilm,canLiftFilm,probeReading} from './film.js';
import {createSignal,restoreSignal,stepSignal,signalAction,atSignal,canSeatSignal,seatSignal,canLiftSignal} from './signal.js';

export const pilotKey='palace.pilot.1';
export const stationIds=['16-11','03-03','05-01','05-06','16-13','09-06','09-05'];
export const names={reference:'REF',blank:'C–01',plugA:'Cable A',plugB:'Cable B'};
export const isPlug=id=>id==='plugA'||id==='plugB';
export const isJack=id=>['hookA','hookB','parkGen','parkScope','out1','ch1','ext'].includes(id);
export const isPilot=route=>['pilot','film','signal'].includes(route?.id);
export const createBench=()=>({version:1,film:createFilm(),signal:createSignal()});
export function restore(raw){
  if(raw?.version!==1)return null;
  const film=restoreFilm(raw.film),signal=restoreSignal(raw.signal);
  return film&&signal?{version:1,film,signal}:null;
}
export function connectSignal(s,signal){s.signal=restoreSignal(signal);}
export const stateFor=(s,id)=>isPlug(id)?s.signal:s.film;
export const home=(s,id)=>stateFor(s,id).locations[id];
export const lift=(s,id,busy)=>isPlug(id)?canLiftSignal(s.signal,id,busy):canLiftFilm(s.film,id,busy);
export function place(s,id,slot,held,commit=false){
  if(slot==='small')return {ok:false,message:'75 mm recess · requires a 100 mm seat'};
  if(isPlug(id))return (commit?seatSignal:canSeatSignal)(s.signal,id,slot,held);
  return (commit?seatFilm:canSeatFilm)(s.film,id,slot,held);
}
export function tick(s,dt,held){
  stepFilm(s.film,dt,held);
  stepSignal(s.signal,dt);
}
export function operate(s,id,step,held){
  const f=s.film;
  if(['output','hz','vpp','wave','load','sweep','scale','trigger','slope'].includes(id))
    return signalAction(s.signal,id,step,held);
  const turn=(list,old)=>list[(list.indexOf(old)+list.length+(step??1))%list.length];
  const value=id==='duration'?turn([10,20,30,40],f.deposition.seconds):
    id==='position'?turn(['edge','bare','film'],f.scan.position):
    id==='current'?turn([1,5,10],f.probe.currentMa):undefined;
  return filmAction(f,id,value,held);
}

export function hint({film:f,signal:s},station,held){
  const carrying=held.find(id=>!isPlug(id)),lead=held.some(isPlug);
  const at=slot=>atFilm(f,slot,held),jack=slot=>atSignal(s,slot,held);
  const d=f.deposition,a=f.scan,p=f.probe;
  switch(station){
    case '16-11':
      if(carrying)return carrying==='reference'?'REF is protected · skip to the stylus':'Carry C–01 to the sputter station';
      if(f.locations.blank.startsWith('rack'))return f.coupons.blank.nm?'Take C–01 to a detector or add a second layer':'Lift C–01 from nest '+f.locations.blank.slice(-1)+' · REF stays as a control';
      return 'C–01 at '+f.locations.blank+' · carry REF to compare';
    case '03-03':
      if(d.running)return 'Coating · '+Math.floor(d.progress*100)+'%';
      if(!d.open)return d.progress===1?'Open chamber and lift C–01':at('chamber')?'Set duration and start the run':'Open the chamber';
      if(at('chamber'))return d.progress===1?'Lift C–01 and move to the stylus':'Close the chamber with the handle';
      return carrying?(f.coupons[carrying].nm?'Next stop for a scan, or reseat to add a layer':'Seat C–01 on the open tray'):'Bring C–01 from the rack';
    case '05-01':
      if(!a.open&&!a.running)return 'Raise the stylus hood';
      if(a.running)return 'Scanning · '+Math.floor(a.progress*100)+'%';
      if(at('stylus'))return a.heightNm===null?'Select EDGE and press SCAN':'Step '+a.heightNm.toFixed(1)+' nm · lift for the four-point probe';
      return carrying?'Place the carrier under the stylus':'Bring a coupon to the stylus';
    case '05-06':{
      if(!p.open&&!p.down)return 'Raise the shield';
      if(!at('probe'))return 'Seat the coupon under the four tips';
      if(!p.down)return 'Lower the probe head with its lever';
      const r=probeReading(f,held);
      return r.ok?r.sheetOhms.toFixed(3)+' Ω/□ · reverse current or break one contact':r.message;
    }
    default:
      if(carrying)return 'Fit '+names[carrying]+' into the green FILM seat below the scope';
      if(lead)return !jack('out1')?'Seat the free end in OUT 1':'Seat the free end in CH 1';
      if(!jack('out1')||!jack('ch1'))return !jack('out1')?'Take one plug to OUT 1':'Connect the other plug to CH 1';
      if(!s.output)return 'Enable OUT 1 on the generator';
      if(at('shunt'))return 'Film connected · adjust V/div or lift the coupon to compare';
      return 'Live · try the FILM seat below the scope or change load';
  }
}
