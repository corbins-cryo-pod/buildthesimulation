// One conserved set of parts. A grip reserves the last committed seat until
// release. Composite parts keep the child in the ledger but take over its mesh.
import {makePattern,defaultDesign} from '../foundry/pattern.js';
import {createMeters,operateMeter} from './network.js';

export const names={trainer:'Practice wafer',die:'Die',pkg:'Carrier',lid:'Lid',board:'Board',hi:'HI',lo:'LO',scopeProbe:'10× probe'};
const homes={trainer:'tray',die:'cut',pkg:'socket',lid:'lidPark',board:'stock',hi:'restHI',lo:'restLO',scopeProbe:'scopeRest'};
const tools=['04-07',...Array.from({length:12},(_,i)=>'08-'+String(i+1).padStart(2,'0'))];
const saw='04-07',welder='08-08',router='08-11',mount='08-12';
const covers=[saw,welder,router],attach=['08-04','08-05'],bonders=['08-01','08-02','08-03'];
const ports=['open1','open2','load1','load2','short1','short2','tp1','tp2','tp3','tp4'];
const owner={cut:saw,chip04:'08-04',chip05:'08-05',cap:welder,mount};
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
export const isLead=id=>['hi','lo','scopeProbe'].includes(id);
export const isJack=id=>ports.includes(id)||['restHI','restLO','scopeRest','scopeCH1'].includes(id);
export const onRoute=route=>['package','bond','bench'].includes(route);
export const matches=id=>id.startsWith('cell:')||id.startsWith('bench:')||tools.includes(id.split(':')[1]);
export function initAssembly(s,n=1,archive=[]){
  const pattern=makePattern(defaultDesign());
  s.wafers.trainer={id:'trainer',serial:'TRAIN',rev:1,stage:'finished',nm:pattern.nm,pattern,design:pattern.design};
  Object.assign(s.locations,homes);
  s.assembly={serial:'PKG-'+String(n).padStart(2,'0'),n,archive,rev:1,source:null,pattern:null,cutTurn:0,
    attached:false,bonds:[null,null,null,null],pull:null,activated:false,sealed:false,seam:-1,checks:[],leak:null,coated:false,
    routed:false,mounted:false,meters:createMeters(),cell:{we:false,ce:false,re:false,down:false},
    tools:Object.fromEntries(tools.map(id=>[id,{open:true,running:false,progress:0,x:0,y:0,turn:0,
      pad:-1,net:-1,height:2,auto:false,wire:0,force:2,side:0}]))};
  return s;
}
function record(s,op,fields={}){
  const {serial,rev}=s.assembly;
  s.history.push({seq:s.history.length+1,kind:'assembly',op,serial,rev,...fields});
}
export function consumed(s,id){
  const p=s.assembly;
  return !!p&&(id===p.source||id==='die'&&(!p.source||p.attached)||id==='lid'&&p.sealed||id==='pkg'&&p.mounted);
}
const seated=(s,id,loc,held)=>s.locations[id]===loc&&!held.includes(id);
function access(s,loc,held){
  const p=s.assembly,id=owner[loc]??loc,t=p.tools[id];
  if(t?.running)return no('Wait for the cycle or press abort');
  if(t&&!t.open)return no('Open the cover first');
  if(loc==='09-12'&&p.cell.down)return no('Raise the immersion arm first');
  if(loc==='09-03'&&[s.locations.hi,s.locations.lo].some(k=>k.startsWith('tp')))
    return no('Park both test leads before lifting the board');
  return ok('Ready');
}
export function lift(s,id,held=[]){
  if(held.includes(id)||consumed(s,id))return no('Part already in use');
  return access(s,s.locations[id],held);
}
function fit(s,id,loc,held){
  const p=s.assembly;
  if(loc===homes[id])return ok('Parked');
  if(id==='scopeProbe'&&loc==='scopeCH1')return ok('Channel 1');
  if((id==='hi'||id==='lo')&&ports.includes(loc)){
    if(loc.startsWith('tp')&&!seated(s,'board','09-03',held)&&!seated(s,'rec-probe','09-03',held))return no('Seat board in the test jig');
    return ok('Contact');
  }
  if(['a','b','trainer'].includes(id)&&loc===saw)
    return !p.source&&s.wafers[id].stage==='finished'&&s.wafers[id].pattern?ok('Chuck'):no('Use a finished wafer and an empty saw');
  if(id==='die'&&['chip04','chip05'].includes(loc))
    return seated(s,'pkg',owner[loc],held)?ok('Aligned nest'):no('Seat the carrier first');
  if(id==='lid'&&loc==='cap')return ok('Lid loaded');
  if(id==='board'){
    if(loc===router&&!p.mounted)return ok('Panel clamped');
    if(loc===mount&&p.routed)return ok('Board ready');
    if(loc==='09-03'||loc==='09-12')return p.mounted?ok('Board seated'):no('Mount package at 08-12');
    if(loc===mount)return no('Route the board at 08-11 first');
  }
  if(id==='pkg'){
    if(attach.includes(loc))return ok('Carrier seated');
    if(!p.attached)return no('Attach a die at 08-04 or 08-05');
    if(loc==='mount')return p.sealed&&seated(s,'board',mount,held)?ok('On board'):no('Fit a sealed part and routed board');
    if([...bonders,'08-06','08-07'].includes(loc))return p.sealed?no('Open for rework at 08-08'):ok('Package seated');
    if(loc===welder)return ok('Package seated');
    if(loc==='08-09'||loc==='08-10')return p.sealed?ok('Seated'):no('Seal at 08-08 first');
  }
  return no('Incompatible fixture');
}
export function place(s,id,slot,held=[],commit=true){
  const from=s.locations[id];
  if(!Object.hasOwn(names,id)&&!['a','b'].includes(id))return no('Use the correct tool');
  const before=lift(s,id);if(!before.ok)return before;
  const after=access(s,slot,held);if(!after.ok)return after;
  if(from===slot)return ok('Returned to seat');
  if(Object.values(s.locations).includes(slot))return no('Seat reserved');
  const result=fit(s,id,slot,held);
  if(commit&&result.ok){
    s.locations[id]=slot;
    const t=s.assembly.tools[owner[slot]??slot];if(t)t.progress=0;
    record(s,'seat',{id,from,slot});
  }
  return result;
}
function validate(s,id,held){
  const p=s.assembly,t=p.tools[id],at=(part,loc=id)=>seated(s,part,loc,held);
  if(covers.includes(id)&&t.open)return no('Close the cover');
  if(id===saw){
    if(p.source)return no('Die already cut · start another package from Plan');
    if(!['a','b','trainer'].some(k=>at(k)))return no('Seat a finished wafer');
  }else if(id===router){
    if(p.routed)return no('Board already routed');
    if(!at('board'))return no('Load blank board');
  }else if(id===mount){
    if(p.mounted)return no('Package already mounted');
    if(!at('board')||!at('pkg','mount'))return no('Load routed board then sealed package');
  }else if(!at('pkg'))return no('Seat the carrier');
  if(attach.includes(id)){
    if(p.attached)return no('Die already attached');
    if(!at('die','chip'+id.slice(-2)))return no('Place the die in the pickup');
  }
  if(id===mount||id===saw||attach.includes(id)){
    if(Math.max(Math.abs(t.x),Math.abs(t.y))>4)return no('Centre both marks within 4 µm');
    if(id!==saw&&(t.turn+(attach.includes(id)?p.cutTurn:0))%4)return no('Rotate to match pin 1');
  }
  if(bonders.includes(id)){
    if(t.auto){
      if(p.bonds.every(b=>b&&!b.broken))return no('No empty or broken wires');
    }else{
      if(t.pad<0||t.net<0)return no('Touch a pad and a terminal');
      if(p.bonds[t.pad]&&!p.bonds[t.pad].broken)return no('Remove the existing wire first');
    }
  }
  if(id==='08-06'&&(!p.bonds[t.wire]||p.bonds[t.wire].broken))return no('Select an intact bond');
  if(id===welder&&!p.sealed&&!at('lid','cap'))return no('Load the lid first');
  if(id==='08-10'&&p.coated)return no('Already coated');
  return ok('Cycle started');
}
function finish(s,id){
  const p=s.assembly,t=p.tools[id];
  if(!t?.running||!validate(s,id,[]).ok)return false;
  if(id===saw){
    p.source=['a','b','trainer'].find(k=>s.locations[k]===id);
    const w=s.wafers[p.source];
    p.pattern=w.pattern;p.cutTurn=t.turn;p.wafer=w.serial;p.drawing=w.rev;
  }
  if(attach.includes(id)){p.attached=true;p.attach={id,x:t.x,y:t.y,turn:t.turn};}
  if(bonders.includes(id)){
    for(const pad of t.auto?[0,1,2,3]:[t.pad]){
      if(p.bonds[pad]&&!p.bonds[pad].broken)continue;
      const net=t.auto?pad:t.net;
      const strength=8-Math.abs(2-t.height)-(pad===net?0:1)-(id==='08-01'?1:0);
      p.bonds[pad]={pad,net,strength,height:t.height,broken:false,type:id};
    }
    t.pad=t.net=-1;p.pull=null;
  }
  if(id==='08-06'){
    const {wire,force}=t,b=p.bonds[wire];
    b.broken=force>=b.strength;
    p.pull={wire,force,strength:b.strength,broken:b.broken};
  }
  if(id==='08-07')p.activated=true;
  if(id===welder){
    if(p.sealed)p.seam=-1;
    p.sealed=true;p.checks=[];p.leak=null;
  }
  if(id==='08-09'){
    const failed=t.side===p.seam;
    p.leak={side:t.side,failed,rate:failed?1e-6:1e-10};
    p.checks[t.side]=p.leak;
  }
  if(id==='08-10')p.coated=true;
  if(id===router)p.routed=true;
  if(id===mount)p.mounted=true;
  t.running=false;t.progress=1;
  if(id!=='08-09'&&(id!=='08-06'||p.pull.broken))p.rev++;
  record(s,'complete',{id,reading:id==='08-09'?p.leak:id==='08-06'?p.pull:undefined});
  return true;
}
const cycle=(v,delta,n)=>((v+delta)%n+n)%n;
function action(s,control,dir,held){
  const [op,id,k]=control.split(':'),p=s.assembly,t=p.tools[id];
  if(op==='bench')return operateMeter(s,control,dir,held);
  if(op==='cell'&&Object.hasOwn(p.cell,id)){
    if(id==='down'&&!p.cell.down&&held.includes('board'))return no('Release the board first');
    p.cell[id]=!p.cell[id];
    return ok(id==='down'?(p.cell.down?'Immersed':'Raised'):id.toUpperCase()+(p.cell[id]?' connected':' disconnected'));
  }
  if(!t)return no('Unknown control');
  if(t.running){
    if(op!=='abort')return no('Cycle in progress');
    t.running=false;t.progress=0;return ok('Cycle cancelled');
  }
  const has=(part,loc=id)=>seated(s,part,loc,held);
  if(op==='door'&&covers.includes(id)){
    if(t.open&&held.some(q=>(owner[s.locations[q]]??s.locations[q])===id))return no('Return the held part first');
    t.open=!t.open;return ok(t.open?'Open':'Closed');
  }
  if(op==='run'){
    const result=validate(s,id,held);
    if(result.ok){t.running=true;t.progress=0;}
    return result;
  }
  if(id===saw||attach.includes(id)||id===mount){
    if(op==='zero'){
      t.turn=attach.includes(id)?cycle(0,-p.cutTurn,4):0;t.x=t.y=0;
      return ok('Registered to pin 1');
    }
    if(op==='turn'){t.turn=cycle(t.turn,dir,4);return ok(90*t.turn+'°');}
    if(op==='x'||op==='y'){
      t[op]=Math.max(-20,Math.min(20,t[op]+dir*2));return ok(op.toUpperCase()+' · '+t[op]+' µm');
    }
  }
  if(bonders.includes(id)){
    if(['pad','net'].includes(op)&&/^[0-3]$/.test(k)){
      t.auto=false;t[op]=Number(k);return ok((op==='pad'?'P':'N')+(1+t[op]));
    }
    if(op==='height'){t.height=1+cycle(t.height-1,dir,3);return ok('Loop '+t.height);}
    if(op==='auto'&&id==='08-03'){t.auto=!t.auto;t.pad=t.net=-1;return ok(t.auto?'Fill missing wires':'Single wire');}
    if(op==='remove'){
      if(!has('pkg')||!p.bonds[t.pad])return no('Select an occupied pad on this carrier');
      p.bonds[t.pad]=null;p.pull=null;p.rev++;return ok('Wire removed');
    }
  }
  if(id==='08-06'&&op==='force'){t.force=2+2*cycle(t.force/2-1,dir,5);return ok(t.force+' g simulated');}
  if(id==='08-06'&&op==='wire'){t.wire=cycle(t.wire,dir,4);return ok('P'+(1+t.wire));}
  if(id===welder){
    if(op==='fault'&&!p.sealed){p.seam=cycle(p.seam+1,dir,5)-1;return ok(p.seam<0?'Sound seam':'Fault on side '+(1+p.seam));}
    if(op==='unseal'&&has('pkg')&&p.sealed){
      if(!t.open)return no('Open the cover first');
      p.sealed=p.activated=p.coated=false;p.seam=-1;p.checks=[];p.leak=null;p.rev++;
      return ok('Lid released for rework');
    }
  }
  if(id==='08-09'&&op==='side'){t.side=cycle(t.side,dir,4);return ok('Side '+(t.side+1));}
  if(id===mount&&op==='remove'&&has('board')&&p.mounted){
    p.mounted=false;p.rev++;return ok('Package released');
  }
  return no('Control unavailable');
}
export function operate(s,control,dir,held){
  const result=action(s,control,dir,held);
  if(result.ok){
    const [,id,k]=control.split(':');
    const reading=k==='key'?s.assembly.meters[id]?.saved:undefined;
    record(s,'control',{control,dir,...(held.length?{held:[...held]}:{}),reading});
  }
  return result;
}
export function tick(s,dt){
  for(const [id,t] of Object.entries(s.assembly.tools)){
    if(!t.running)continue;
    const duration=bonders.includes(id)||id==='08-06'?1:2;
    t.progress=Math.min(1,t.progress+dt/duration);
    if(t.progress>=1-1e-9)finish(s,id);
  }
}
export function restart(s,sample){
  const {archive,n,tools:_,...result}=s.assembly;
  const source=result.source;
  // An aborted saw cycle leaves its input intact. Return an uncut wafer
  // to the original CAD nest before freeing the fixture for the new run.
  for(const k of ['a','b'])if(s.locations[k]===saw)s.locations[k]=k==='a'?'nestA':'nestB';
  if(source==='a'||source==='b'){
    const w=s.wafers[source];s.archive.push(w);
    s.wafers[source]=sample(source,w.n+1);
  }
  archive.push(result);
  initAssembly(s,n+1,archive);
  record(s,'new');
}
export function replay(s,e,sample){
  if(e.op==='control')return operate(s,e.control,e.dir,e.held??[]).ok;
  if(e.op==='seat')return e.from===s.locations[e.id]&&place(s,e.id,e.slot).ok;
  if(e.op==='complete')return finish(s,e.id);
  if(e.op==='new'){restart(s,sample);return true;}
  return false;
}
export function hint(s,id,held){
  const p=s.assembly,t=p.tools[id];
  if(t?.running)return 'Cycle · '+Math.round(t.progress*100)+'%';
  if(t&&!t.open&&covers.includes(id))return t.progress===1?'Open cover to unload':'Run or open cover';
  if(id===saw)return p.source?'Take die to attach · empty carrier at 08-04':
    [s.locations.a,s.locations.b,s.locations.trainer].includes(id)?'Line up marks · close and run':'Load practice wafer or bring finished A or B';
  if(attach.includes(id))return p.attached?'Carry to a wire bonder':s.locations.pkg===id?'Seat die · register · run':'Seat the empty carrier first';
  if(bonders.includes(id))return p.bonds.every(b=>b&&!b.broken)?'Check wiring then carry to pull test':t.auto?'Run to fill empty pads':'Select P then N · run once per wire';
  if(id==='08-06')return p.pull?.broken?'Broken · return to bonder or test open':'Choose wire and force · run pull test';
  if(id==='08-07')return 'Seat open package · run activation';
  if(id===welder)return p.sealed?'Unload or release lid for rework':'Seat package and lid · close and run';
  if(id==='08-09')return p.leak?.failed?'Leak · return for a second weld':'Turn to each side · test all four';
  if(id==='08-10')return 'Seat sealed part and run';
  if(id===router)return p.routed?'Carry board to 08-12':'Load blank · close and run';
  if(id===mount)return p.mounted?'Take board to 09-03':'Seat routed board then package · run';
  if(id==='01-01')return 'Carry a finished wafer to Package';
  if(id==='09-12')return 'Seat board · WE, RE, CE · lower arm';
  if(id==='09-01')return 'Sweep impedance · turn Hz and Plot';
  if(id==='09-04'&&s.locations.scopeProbe!=='scopeCH1')return 'Plug probe into CH 1';
  return id==='09-03'?'HI and LO to N1–N2 or reference pair':'Patch at 09-03 · dial and store';
}
export function inventory(s,held){
  const p=s.assembly;
  return ['die','pkg','lid','board'].filter(k=>!consumed(s,k)).map(k=>
    names[k]+' '+(held.includes(k)?'HAND':owner[s.locations[k]]??s.locations[k])).join('  /  ')+'  ·  '+p.serial;
}
