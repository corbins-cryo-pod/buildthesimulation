// Bind a visit to one installed instrument. Only the shared probe workflow
// can file a step. A completed panel exercise alone cannot change the part.
import {automatic,autoKeys} from './probe-automatic.js';
import {dryConductor} from './physics-ac.js';
import {forecast,view} from './physics.js';
import {processEvidence} from './probe-specimen.js';
import {stage,complete,receipt,guidance} from './probe-state.js';
import {nativeStep,nativeModel,bondPair} from './probe-native-map.js';

const wait=message=>({ok:false,message});
export function stationDriver(line,host,fixtures){
  let pair,phase,meter,reverse=false,actions=[],moving=false,access=null,tip=[false,false],bias=10;
  const immersive=!!host;
  const coupled=()=>info.kind==='native'||info.kind==='fixture'&&['09-02','10-13'].includes(info.id);
  const driver=automatic(line),base=driver.model;
  let info,step,land,root,filed,attached=false,problem='',pending=null,sequence=0;
  let suspended=false,insertion=0,settling=false,checked=false,session=0,lockPending=false,loaded=false;
  function inputs(s){
    const channel=s.physics.channel;
    const {seriesOhm,open}=forecast(line,s).channels[channel-1];
    return {seriesOhm,open:!!open,channel,serial:s.serial,bank:s.bank,pair};
  }
  function detach(){
    if(attached)host.detach();
    suspended=false;attached=false;root=null;filed=null;pending=null;problem='';checked=false;lockPending=false;loaded=false;
  }
  function visit(s,stop){
    // A suspended machine cannot testify to a later visit. Keep the
    // carrier, trims and filed history, but require a new physical lock.
    if(s.running||driver.status(s).mode==='paused'){
      driver.control(s,'manual');
      if(s.running)base.operate(s,'run');
    }
    if(!complete(s)&&!s.physics.down){s.locked=false;s.ack=false;}
    detach();
    step=stage(line,s);land=stop;info=nativeStep(step,stop.station);
    phase=fixtures?.has(info.id)&&info.kind!=='native'&&(info.kind==='fixture'||info.id==='01-01');
    pair=null;reverse=false;
    meter=phase&&info.id==='09-03'?fixtures.makeMeter():null;
    actions=[];moving=false;access=null;tip=[false,false];bias=10;
    insertion=0;settling=false;session++;
    if(!host||phase)return;
    if(info.kind==='record')return;
    attached=true;
    host.attach(info.id,info.title||step.machine,info,inputs(s));
    host.rate(driver.status(s).rate);
    sync(s);
  }
  function failed(s,message){
    problem=message||'Instrument could not complete the action';
    driver.pause(s);
    if(attached)host.pause(true);
    return problem;
  }
  function sync(s){
    if(problem)return problem;
    if(!attached)return '';
    const h=host.status();
    if(h.state==='error'||h.id!==info.id||h.state==='idle')return failed(s,h.message||'Station unavailable');
    if(h.state!=='ready')return 'Loading '+info.id;
    if(!checked){
      checked=true;
      root=nativeModel(step,h.models,land.station);
      if(info.kind==='native'&&(!root||!h.group)){
        return failed(s,'Missing receiver on '+info.id+' · no operation filed');
      }
    }
    if(pending){
      if(h.last?.key!==pending.key||!h.last.ok)return failed(s,h.last?.message||'Instrument interrupted');
      if(!h.last.done)return h.last.message||'Waiting for instrument';
      pending=null;
      if(complete(s))log(s);
    }
    return '';
  }
  function log(s){
    const entry=s.history[s.index],h=attached?host.status():null;
    if(!entry||entry!==filed)return;
    const current=entry.instrument;
    const seated=current?current.seated:immersive&&insertion===1&&info.kind!=='record';
    const commands=(h?.actions??[]).map(({phase,command,caption,input,step,feedback})=>
      ({phase,command,caption,input,step,feedback}));
    // Commit only the immutable delta of this operation. Layer identity and
    // geometry stay with the workpiece, including on an interrupted return.
    let process=current?.process;
    if(info.seat&&!process){
      const {added,removed,forecast,geometry}=processEvidence(line,s,s.index+1);
      process={added,removed,geometry,channel:entry.channel,open:forecast.open,seriesOhm:forecast.seriesOhm,
        flags:forecast.flags,operation:step.title};
    }
    entry.instrument={visit:sessionId(s),station:info.id,kind:info.kind,reason:info.reason,seated,
      exercise:mount(),actions:[...actions,...commands],reading:current?.reading??access,
      ...(info.seat?{receiver:info.seat,process}:{}),
      ...(h?.sweep?{sweep:h.sweep}:{}),
      ...(info.slide?{slide:{...info.slide}}:{}),
      ...(info.adapter?{adapter:{...info.adapter}}:{}),
      ...(pair?{registration:{...pair,basis:'Dry alignment of one selected die pad and modeled board finger. The solver projects all 64 paths.'}}:{})};
  }
  function mount(){
    return info.kind==='record'?'Record':phase?fixtures.label(info.id):
      info.seat?.support??(info.kind==='native'?'Original receiver':'Station adapter');
  }
  function record(s,action,command,caption){
    actions.push({phase:action,command,caption,input:driver.status(s).mode==='manual'?'hand':'automatic',
      step:actions.length+1,serial:s.serial});
  }
  function readPath(s){
    const {c}=view(line,s);
    if(!meter||!dryConductor(c))return null;
    const q=fixtures.dryPath(meter,c.open?null:c.seriesOhm);
    return {...q,status:c.open?'open':'ok',fixture:s.serial+' · CH '+c.channel,saved:meter.saved};
  }
  function reading(s){
    const {model,c,hz,ac}=view(line,s);
    const electrical=dryConductor(c);
    const series=electrical&&!c.open?c.seriesOhm:null;
    const source=meter?readPath(s):null;
    const point=source??(info.id==='05-07'&&electrical?fixtures?.sourcePoint(series,bias,10):null);
    if(source)meter.saved={value:source.value,channel:c.channel};
    return {serial:s.serial,station:step.station,channel:c.channel,kind:c.kind||'electrode',hz,
      basis:'Probe model · endpoint projection at this operation',open:!!c.open,seriesOhm:series,
      impedanceOhm:ac?.point.impedanceOhm??null,phaseDeg:ac?.point.phaseDeg??null,
      signalUv:ac?.transferUv??null,noiseUv:ac?.totalUv??null,
      ...(info.id==='05-01'?{profile:{row:c.detail.row,reverse,
        tips:model.channels.filter(q=>q.detail.row===c.detail.row).map(q=>({
          channel:q.channel,col:q.detail.col,heightUm:q.detail.heightUm,tipDiameterUm:q.detail.tipDiameterUm}))}}:{}),
      flagged:model.alerts,paths:model.channels.length,bridges:model.net.edges.length,
      ...(point?{dc:{biasMv:source?.command??bias,actualMv:point.mv,currentMa:point.ma,
        limitMa:source?.limit??10,limited:point.limited}}:{})};
  }
  function sessionId(s){return s.serial+'/'+s.index+'/'+session;}
  function send(s,phase){
    if(!phase||problem||info.kind==='record'||receipt(step))return;
    if(phase==='load')loaded=true;
    const measurement=phase==='run'||phase==='test';
    if(measurement){
      access=reading(s);
      if(meter||info.id==='05-07')tip=[true,true];
    }
    if(phase==='free')tip=[false,false];
    if(info.kind!=='native'||info.id==='03-07')record(s,phase,measurement?step.effect||step.kind:phase,
      measurement?step.title:mount());
    if(!attached||!coupled()){
      if(complete(s))log(s);
      return;
    }
    const key=sessionId(s)+'/'+(++sequence);
    if(phase==='run'||phase==='test'||phase==='lock')host.input?.(inputs(s));
    const r=host.step(phase,key);
    if(!r.ok){failed(s,r.message);return;}
    pending=r.done?null:{key,phase};
    if(!pending&&complete(s))log(s);
  }
  function idle(s){
    return sync(s)||(moving?'Wait for the mechanism':settling?'Wait for the transfer to finish':'');
  }
  function transition(s,perform){
    const {seat,locked,offset,running}=s,count=s.history.length;
    const result=perform();
    if(result?.ok===false)return result;
    if(s.seat!==seat)send(s,s.seat==='chuck'?'load':'park');
    else if(s.locked!==locked){
      settling=immersive&&info.kind!=='record';
      lockPending=settling&&s.locked;
      if(lockPending&&info.id==='08-02'&&info.kind==='native')
        pair=bondPair(s.physics.channel,s.face);
      if(lockPending&&!loaded)send(s,'load');
      else if(!lockPending)send(s,s.locked?'lock':'free');
    }else if(offset&&!s.offset)send(s,'align');
    else if(!running&&s.running)send(s,step.kind==='test'?'test':'run');
    if(s.history.length!==count){filed=s.history[s.index];log(s);}
    if(problem)return wait(problem);
    return result;
  }
  function control(s,key,held){
    // A failed exercise is retried on a fresh, isolated instrument. Preserve
    // all previously filed history and the same serial and process settings.
    if(problem&&['automatic','autoOnce','panel'].includes(key)){
      driver.control(s,'manual');
      if(s.running)base.operate(s,'run');
      visit(s,land);
      if(key==='panel')return {ok:true,message:'Reloading '+info.id};
    }
    if(key==='panel'){
      if(!attached||!coupled())return base.operate(s,'scope',1,held);

      if(driver.status(s).mode!=='manual')return wait('Choose MAN before operating the instrument');
      return host.panel()?{ok:true,message:'Original operator panel'}:wait('Wait for the instrument');
    }
    const wasRunning=s.running;
    const result=driver.control(s,key,held);
    if(result.ok&&attached){
      if(key==='manual'&&wasRunning&&!s.running)visit(s,land);
      const a=driver.status(s);
      if(key==='manual'||a.mode==='running')host.hands?.(false);
      if(a.mode==='running')host.dismiss?.();
      host.pause(suspended||a.mode==='paused'||!!problem);
      host.rate(a.mode==='manual'?1:a.rate);
    }
    return result;
  }
  function tick(s,dt,held){
    if(!info||suspended||!Number.isFinite(dt)||dt<=0)return;
    const a=driver.status(s);
    if(a.mode==='paused')return;
    const busy=sync(s);
    if(busy||moving||!checked&&attached)return;
    if(settling){
      const end=s.locked?1:0;
      const d=Math.min(.2,dt)*(a.mode==='manual'?1:a.rate)/1.55;
      insertion=end?Math.min(1,insertion+d):Math.max(0,insertion-d);
      settling=insertion!==end;
      if(!settling&&lockPending){
        lockPending=false;send(s,'lock');return;
      }
      // An abandoned registration must not replay old captures for a
      // different channel when the carrier is clamped again.
      if(!settling&&!end&&(pair||info.seat)&&!complete(s)){visit(s,land);return;}
    }
    if(settling)return;
    transition(s,()=>base.tick(s,dt,held));
  }
  function pause(s){
    driver.pause(s);
    if(attached&&driver.status(s).mode==='paused')host.pause(true);
  }
  function suspend(s,on){
    if(suspended===on)return;
    suspended=on;
    if(attached)host.pause(on||driver.status(s).mode==='paused'||!!problem);
  }
  function status(s){
    const a=driver.status(s);
    if(!info)return a;
    const h=attached?host.status():null;
    const kind=mount();
    const prefix=info.id+' · '+kind;
    const task=problem?'Hold · '+problem+' · Retry with AUTO or PANEL':
      a.mode==='paused'?'Paused · AUTO to resume':
      h?.state==='loading'?'Loading instrument':
      pending?h?.last?.message:
      settling?(s.locked?'Seating on fixture':'Withdrawing from fixture'):
      a.phase==='load'?'Transferring workpiece':a.phase==='replay'&&!receipt(step)?'Updating probe model':a.caption;
    return {...a,station:info.id,kind:info.kind,mount:kind,exercise:h?.mode,commands:(h?.actions?.length||0)+actions.length,
      reason:info.reason,problem,caption:prefix+' · '+task};
  }
  const model={...base,tick,
    operate(s,key,dir,held){
      // Changing the selected target after registration would move the
      // board under the lowered tool and misattribute the saved evidence.
      if(pair&&s.locked&&['channel','face'].includes(key))return wait('Release the 64D holder before changing the registered pair');
      if(key.startsWith('tool/')){
        if(driver.status(s).mode!=='manual'||held?.length||idle(s))return wait('Park the workpiece and select MAN');
        const op=key.slice(5);
        if(info.id==='05-01'&&(op==='reverse'||op==='position')){
          if(s.running||s.preview)return wait('Wait for the stylus to retract');
          if(op==='reverse'){
            reverse=!reverse;
            return {ok:true,message:reverse?'Scan from right':'Scan from left'};
          }
          const {model,c}=view(line,s),row=(c.detail.row+10+Math.sign(dir||1))%10;
          const target=model.channels.find(x=>x.detail.row===row&&x.detail.col===c.detail.col);
          if(!target)return wait('No registered row');
          s.physics.channel=target.channel;
          return {ok:true,message:'Profile row '+(row+1)};
        }
        if(op==='abort'&&!s.running)return wait('No active operation');
        if(op==='start'&&s.running)return wait('Cycle already running');
        if(meter&&(op==='source0'||op==='source1')){
          if(s.running)return wait('Wait for the measurement');
          const message=fixtures.turn(meter,op,dir);
          record(s,'dial',op,message);return {ok:true,message};
        }
        if(op==='leftTip'||op==='rightTip'||op==='bias'){
          if(!s.locked||s.running)return wait('Lock the carrier and wait for the slide');
          if(op==='bias'){
            const values=[-100,-50,-10,10,50,100];
            bias=values[(values.indexOf(bias)+Math.sign(dir||1)+6)%6];
          }else{
            const i=Number(op==='rightTip');
            if(info.seat&&info.id==='05-07'){
              if(s.offset)return wait('Align the slide before lowering a tip');
              if(tip[i])return wait('Release LOCK to retract both tips');
              if(i&&!tip[0])return wait('Lower HI first');
              send(s,op);
              if(problem)return wait(problem);
            }
            tip[i]=!tip[i];
          }
          record(s,'contact',op,op==='bias'?bias+' mV':tip.join('/'));
          return {ok:true,message:op==='bias'?bias+' mV':'HI '+(tip[0]?'down':'up')+' · LO '+(tip[1]?'down':'up')};
        }
        if(op==='sweep'&&!tip.every(Boolean))return wait('Lower both arms before SWEEP');
        if(op==='zero'){
          if(!s.locked||s.running)return wait('Lock the carrier before aligning');
          if(receipt(step))return model.operate(s,'align',1,held);
          while(s.offset){const result=model.operate(s,'align',-Math.sign(s.offset),held);if(!result.ok)return result;}
          return {ok:true,message:'Registered'};
        }
        key=['abort','start','sweep'].includes(op)?'run':op;
      }
      if(autoKeys.includes(key)||key==='panel')return control(s,key,held);
      if(key==='run'&&driver.status(s).mode!=='manual'){pause(s);return {ok:true,message:'Paused'};}
      if(s.running&&key==='run'&&!held?.length){
        const r=base.operate(s,key,dir,held);
        if(r.ok)visit(s,land);
        return r;
      }
      const block=idle(s);
      return block?wait(block):transition(s,()=>base.operate(s,key,dir,held));
    },
    place(s,id,to,held,commit){
      const block=idle(s);
      return block?wait(block):transition(s,()=>base.place(s,id,to,held,commit));
    },
    lift(s,...args){const block=idle(s);return block?wait(block):base.lift(s,...args);},
    hint(s,id,held){
      const a=status(s);
      if(a.mode!=='manual'||problem||pending||settling||attached&&!checked)return a.caption;
      if(!s.preview&&!s.locked&&!complete(s)&&(held.length||s.seat==='shelf'))return 'Move the workpiece from the left pad to the right';
      return guidance(line,s,held);
    }};
  return {...driver,model,control,visit,detach,pause,suspend,status,idle,
    ready:s=>driver.ready(s)&&!idle(s),
    travel:(s,why)=>!idle(s)&&driver.travel(s,why),
    motion:busy=>{moving=immersive&&busy;},
    display:()=>({info,step,land,root,pair,insertion,settling,phase,moving,tip,bias,access,meter,readPath,reverse,
      sourcePoint:fixtures?.sourcePoint,group:root&&host.geometry()?.group}),
    pose:(ops,hidden)=>host.pose(ops,hidden),
    occluded:(ray,distance)=>attached&&host.panelDistance?.(ray)<distance,
    manual:s=>attached&&coupled()&&checked&&!problem&&driver.status(s).mode==='manual'&&
      ((!pending&&!s.running&&!settling)||!!host.status().byHand)};
}
