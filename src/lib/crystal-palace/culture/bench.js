import {createCulture, validateCulture, stepCulture, MEDIA, mix, toggleRotor, transfer} from './model.js';

export const names={
  vial:'Neural vial', tube:'Sample tube', balance:'Balance tube', pipette:'Pipette', waste:'Waste',
  dish:'Dish A', control:'Dish B', ...Object.fromEntries(Object.entries(MEDIA).map(([id,m])=>[id,m.label]))
};
const initial={vial:'rack',balance:'weight',pipette:'tool',waste:'bin',dish:'spare',control:'spare2',
  tube:'tubeStand',support:'b1',matrix:'b2',carrier:'b3'};
const dishes=['dish','control'], loads=['vial','tube','balance'], media=Object.keys(MEDIA);
const deck=['work1','work2','work3','work4'];
const accepts={
  rack:['vial'], warm:['vial'], left:loads, right:loads, weight:loads, tubeStand:loads, tool:['pipette'], bin:['waste'],
  upper:dishes,lower:dishes,spare:dishes,spare2:dishes,scope:dishes, imager:dishes, timeLapse:dishes,
  counter:loads, reader:dishes, cold:media, b1:media,b2:media,b3:media,
  ...Object.fromEntries(deck.map(k=>[k,[...dishes,...loads,...media]]))
};
const access={rack:'cryo',left:'lid',right:'lid',upper:'door',lower:'door'};
const barriers={cryo:'Open the dewar lid',lid:'Open the rotor lid',door:'Open the incubator',sash:'Raise the sash'};
const ok=message=>({ok:true,message}), no=message=>({ok:false,message});
export const ids=Object.keys(initial);
export const slots=Object.keys(accepts);
export function makeBench(){
  return {version:1, model:createCulture(), locations:{...initial},
    flags:{cryo:false,sash:true,light:true,lid:true,door:false}, strokes:0};
}

export function canReach(bench,slot){
  const barrier=access[slot]??(['weight','scope','imager','timeLapse','counter','reader','cold'].includes(slot)?null:'sash');
  return !barrier || bench.flags[barrier] ? ok('') : no(barriers[barrier]);
}

// A gripped item reserves its old seat for an unambiguous cancel, but it is
// absent from the active equipment. Only a successful drop commits a new seat.
export function at(bench,slot,held=[]){
  return ids.find(id=>bench.locations[id]===slot&&!held.includes(id))??null;
}
export function context(bench,held=[]){
  const item=k=>at(bench,k,held);
  return {warming:item('warm'),rotor:[item('left'),item('right')],lidClosed:!bench.flags.lid,
    incubating:bench.flags.door?[]:[item('upper'),item('lower')].filter(Boolean),
    cabinetOn:bench.flags.sash&&bench.flags.light};
}
export function tick(bench,dt,held=[]){
  stepCulture(bench.model,dt,context(bench,held));
}
export function canLift(bench,id,held=[]){
  if(!ids.includes(id)||held.includes(id))return no('Already in hand');
  if(id==='waste')return no('The waste collector stays on the deck');
  if(bench.model.rotor.load.includes(id))return no('Wait for the rotor to stop');
  return canReach(bench,bench.locations[id]);
}
export function canSeat(bench,id,slot){
  if(!slots.includes(slot)||!accepts[slot].includes(id))return no('Choose a matching seat');
  const access=canReach(bench,slot);
  if(!access.ok)return access;
  const occupant=at(bench,slot);
  if(occupant&&occupant!==id)return no('Seat reserved for '+names[occupant]);
  return ok(names[id]+' seated');
}
export function seat(bench,id,slot){
  const allowed=canLift(bench,id);
  if(!allowed.ok)return allowed;
  const result=canSeat(bench,id,slot);
  if(result.ok)bench.locations[id]=slot;
  return result;
}
export function operate(bench,action,held=[]){
  const {model,flags,locations}=bench;
  if(Object.hasOwn(flags,action)){
    if(action==='lid'&&model.rotor.running)return no('Lid locked until the rotor stops');
    const next={...flags,[action]:!flags[action]};
    if(held.some(id=>!canReach({...bench,flags:next},locations[id]).ok))
      return no('Seat the held item before closing');
    flags[action]=next[action];
    return ok(({light:'Work light',sash:'Sash',cryo:'Dewar',door:'Incubator',lid:'Rotor lid'})[action]+
      (action==='light'?(next.light?' on':' off'):(next[action]?' open':' closed')));
  }
  if(action==='run')return toggleRotor(model,context(bench,held));
  if(!flags.sash||!flags.light)return no('Raise the sash and switch on the work light');
  if(action==='mix'){
    const id=at(bench,'work1',held);
    return id?mix(model,id):no('Place the sample on pad 1 to mix');
  }
  if(!held.includes('pipette'))return no('Pick up the pipette');
  if(!ids.includes(action)||action==='pipette'||held.includes(action)||
     ![...deck,'b1','b2','b3','bin','tubeStand','spare','spare2'].includes(locations[action]))
    return no('Use a vessel on the cabinet deck');
  const result=model.vessels.pipette.volume?transfer(model,'pipette',action):transfer(model,action,'pipette');
  if(result.ok)bench.strokes++;
  return result;
}

export function restoreBench(value){
  if(value?.version!==1||!validateCulture(value.model)||!Number.isSafeInteger(value.strokes)||value.strokes<0||
    !value.locations||!value.flags||Object.keys(value.locations).length!==ids.length||
    value.strokes%2!==value.model.vessels.pipette.volume||
    !ids.every(id=>slots.includes(value.locations[id])&&accepts[value.locations[id]].includes(id))||
    new Set(Object.values(value.locations)).size!==ids.length||
    !Object.keys(makeBench().flags).every(k=>typeof value.flags[k]==='boolean')||
    Object.keys(value.flags).length!==5)return null;
  if(value.model.rotor.running&&(value.flags.lid||
    !value.model.rotor.load.every((id,i)=>context(value).rotor[i]===id)))return null;
  return value;
}
