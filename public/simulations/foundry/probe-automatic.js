// One operator for both doorways. No timer, click synthesis or alternative
// fabrication engine. Only the manual model can seat, file or test a tray.
// A saved carrier never acquires permission to move after a reload.
import {workflow,stage,complete,finished,receipt,advance,nextIssue} from './probe-state.js';
import {hold,forecast} from './physics.js';

const result=(ok,message)=>({ok,message});
const blocked=message=>result(false,message);
const directions={
  load:'Moving carrier to center',lock:'Closing the clamp',align:'Registering the carrier',
  accept:'Accepting a reference record only',file:'Filing a reference only',start:'Checking interlocks',
  replay:'Replaying the fixture',check:'Inspecting the filed result',contact:'Lowering TEST',
  read:'Recording the selected response',lift:'Lifting TEST',free:'Opening the clamp',
  park:'Returning carrier to shelf',travel:'Moving to the next stop',settle:'Reading the work order'
};
export const autoKeys=['automatic','autoOnce','autoRate','manual'];
const fresh=()=>({mode:'manual',phase:'',rate:1,goal:0,note:'',time:0,duration:0});
export function automatic(line){
  const base=workflow(line),states=new WeakMap();
  function state(s){
    if(!states.has(s))states.set(s,fresh());
    return states.get(s);
  }
  function status(s){
    const a=state(s),{mode,phase,rate,goal}=a;
    const task=phase==='replay'&&receipt(stage(line,s))?directions.file:directions[phase];
    const caption=task?(mode==='paused'?'Paused':goal===line.total?'Auto':'One stop')+' · '+task:
      a.note||'Manual';
    return {mode,rate,phase,goal,caption,portion:a.duration?Math.min(1,a.time/a.duration):0};
  }
  function stop(s,note=''){
    const a=state(s);
    Object.assign(a,fresh(),{rate:a.rate,note});
  }
  function holdHere(s,message){
    stop(s,message);return blocked(message);
  }
  function phase(s,key,seconds){
    Object.assign(state(s),{phase:key,time:0,duration:seconds});
  }
  function pause(s){
    if(state(s).mode==='running')state(s).mode='paused';
  }
  function inspect(s){
    const x=stage(line,s);
    if(!s.locked)return phase(s,'lock',.45);
    if(receipt(x)&&!s.ack)return phase(s,'accept',1.1);
    if(s.offset)return phase(s,'align',.34);
    phase(s,receipt(x)?'file':'start',.55);
  }
  function unload(s){
    if(s.locked)return phase(s,'free',.48);
    if(s.seat==='chuck')return phase(s,'park',1.28);
    if(finished(line,s)){
      const n=forecast(line,s).alerts;
      s.physics.page=2;
      stop(s,'Complete · '+n+' flagged paths · CHANGES for details');
    }else if(s.history.length>=state(s).goal)stop(s,'Stop filed · ONE or AUTO to continue');
    else phase(s,'travel',.55);
  }
  function begin(s){
    s.page=0;s.physics.page=0;
    if(complete(s))return unload(s);
    if(s.seat==='shelf')return phase(s,'load',1.28);
    inspect(s);
  }
  function control(s,key,held=[]){
    const a=state(s);
    if(key==='autoRate'){
      a.rate=a.rate===4?1:a.rate*2;
      return result(true,'Playback ×'+a.rate);
    }
    if(key==='manual'){
      if(a.mode!=='manual'&&s.running)base.operate(s,'run');
      stop(s);
      return result(true,s.physics.down?'Manual · lift TEST to save the reading':'Manual control · filed steps retained');
    }
    if(!['automatic','autoOnce'].includes(key))return blocked('Unknown playback control');
    if(a.mode==='running'&&key==='automatic'){
      pause(s);return result(true,'Paused · resume or choose MAN');
    }
    if(held.length)return blocked('Release the controls and park the carrier first');
    if(a.mode==='manual'){
      if(s.preview)return blocked('Return the example with BACK first');
      if(s.running)return blocked('Finish or stop the manual replay first');
      if(s.physics.down)return blocked('Raise TEST to save your reading first');
      if(s.fault)return blocked('Clear the missing ID with FAULT first');
      if(finished(line,s)&&s.seat==='shelf')return blocked('Complete · use Plan to start a new carrier');
      a.goal=line.total;a.note='';begin(s);
    }
    if(key==='autoOnce')a.goal=Math.min(line.total,s.history.length+1);
    a.mode='running';
    return result(true,status(s).caption);
  }
  function operate(s,key,dir,held=[]){
    if(autoKeys.includes(key))return control(s,key,held);
    const a=state(s);
    if(a.mode!=='manual'){
      if(key==='run'){pause(s);return result(true,'Paused · choose MAN for manual control');}
      return blocked('Choose MAN to take over the fixture');
    }
    a.note='';
    return base.operate(s,key,dir,held);
  }
  function tick(s,dt,held=[]){
    const a=state(s);
    if(a.mode==='manual')return base.tick(s,dt,held);
    if(a.mode==='paused'||!Number.isFinite(dt)||dt<=0)return;
    if(held.length){pause(s);return;}
    // Camera and contact settling cannot be accelerated past their travel.
    const delta=Math.min(dt,.25);
    const speed=['settle','lift'].includes(a.phase)?1:a.rate;
    a.time+=delta*speed;
    if(a.time<a.duration)return;
    function act(key,dir=1){
      const r=base.operate(s,key,dir,held);
      if(!r.ok)holdHere(s,r.message);
      return r.ok;
    }
    switch(a.phase){
      case 'settle':return begin(s);
      case 'load':
      case 'park':{
        const loading=a.phase==='load';
        const r=base.place(s,'probe',loading?'chuck':'shelf',held,true);
        if(!r.ok)return holdHere(s,r.message);
        return loading?inspect(s):unload(s);
      }
      case 'lock':if(act('lock'))inspect(s);return;
      case 'align':
      case 'accept':if(act('align',s.offset>0?-1:1))inspect(s);return;
      case 'file':
      case 'start':
        if(act('run'))phase(s,'replay',0);
        return;
      case 'replay':
        base.tick(s,delta*speed,held);
        if(s.running)return;
        if(!complete(s))return holdHere(s,hold(line,s)||'No record filed · check the fixture');
        s.history.at(-1).recordedBy='automatic';
        phase(s,'check',.9);return;
      case 'check':return finished(line,s)?phase(s,'contact',.4):unload(s);
      case 'contact':if(act('contactTest'))phase(s,'read',2.4);return;
      case 'read':
        if(act('contactTest')){
          s.physics.tests.at(-1).recordedBy='automatic';
          phase(s,'lift',.27);
        }
        return;
      case 'lift':return unload(s);
      case 'free':if(act('lock'))unload(s);return;
      // Travel is authorized by the room after it checks the physical aisle.
      case 'travel':return;
    }
  }
  function ready(s){
    const a=state(s);
    return a.mode==='running'&&a.phase==='travel'&&a.time>=a.duration;
  }
  function travel(s,obstruction=''){
    if(!ready(s))return false;
    const reason=obstruction||nextIssue(line,s,false);
    if(reason||!advance(line,s,false)){holdHere(s,reason||'Check the next fixture');return false;}
    phase(s,'settle',.68);
    return true;
  }
  const model={...base,tick,operate,
    lift:(s,...args)=>state(s).mode==='manual'?base.lift(s,...args):blocked('Choose MAN to lift the tray'),
    hint:(s,...args)=>state(s).phase||state(s).note?status(s).caption:base.hint(s,...args)};
  return {model,control,status,ready,travel,pause};
}
