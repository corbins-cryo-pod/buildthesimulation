// Commands address original panel buttons (element IDs or data attributes)
// or transfer workpiece data through the exhibit's own form, file reader
// or optical plan. Its dry exercises, example coupons and training signals
// never become measurements of the travelling probe.
import {nativeControls} from './instrument-panel.js';
import {stepMs} from './instrument-session.js';

const phases=['load','lock','align','run','free','park'];
const visits={
  '01-01':{mode:'review',run:'drc issue'},
  '01-05':{mode:'review',run:'run audit'},
  '02-01':{load:'tools holder mask vacuum holder clamp next start next slide wafer',
    lock:'slide next',align:'jog.x.plus jog.y.minus jog.theta.plus jog.focus.plus',
    run:'next',free:'slide wafer',park:'slide next'},
  '02-03':{load:'act-loadJob act-loadPos act-window act-aid act-place',
    lock:'act-vacuum act-aid act-check act-window',align:'act-continue act-continue',
    run:'act-start',free:'act-unloadPos act-window act-vacuum act-remove',park:'act-window'},
  '02-06':{load:'cover reticle wafer',lock:'cover confirmLoad',
    align:'mark.A mark.B jog.x- jog.y+ jog.y+ register',
    run:'step observe step observe step observe step observe',
    free:'park cover wafer reticle',park:'cover finish'},
  '02-07':{load:'release lid load',lock:'select vacuum lid',run:'dispense runMode start',
    free:'vacuum release lid unload',park:'take lid'},
  '02-12':{load:'b-power b-load',lock:'b-lamp1',
    align:'b-coarse1 b-coarse1 b-coarse1 b-coarse1 b-fine1 b-fine1 b-fine1 b-fine1 b-fine1',
    run:'b-capture',free:'b-coarse-1 b-coarse-1 b-coarse-1 b-coarse-1 b-load',park:'b-power'},
  '03-01':{mode:'witness',load:'release lid transfer seat',lock:'transfer',run:'inspect',
    free:'transfer offload take',park:'transfer lid'},
  '03-02':{mode:'witness',load:'latch release lift swing holder seat',lock:'holder',run:'inspect',
    free:'holder offload take',park:'holder swing lift latch'},
  '03-03':{mode:'witness',load:'release door index cover holder load',lock:'gauge holder cover',
    run:'turn',free:'cover holder unload take',park:'holder cover door'},
  '03-07':{mode:'witness',load:'proof left right head inspect',park:'left right head'},
  '03-08':{mode:'witness',load:'authorize lid observe',lock:'lid cover',run:'inspect',free:'cover lid',park:'lid'},
  '03-12':{mode:'witness',load:'inspect-window visor',lock:'visor',run:'check',free:'visor',park:'visor'},
  '04-01':{mode:'witness',load:'permit hoist observe',lock:'hoist jaws',run:'measure',free:'jaws'},
  '04-02':{mode:'witness',load:'permit lid observe',lock:'lid feeler',run:'check',free:'feeler'},
  '04-03':{mode:'witness',load:'permit lid observe',lock:'lid plate',run:'check',free:'plate'},
  '04-06':{mode:'witness',load:'review turn',run:'try',free:'lift',park:'zero'},
  '04-07':{mode:'witness',load:'review',run:'check'},
  '04-08':{mode:'witness',load:'review',run:'check'},
  '04-09':{mode:'witness',load:'review',run:'check'},
  '05-01':{load:'power up hood park coupon',lock:'park hood',align:'null',run:'scan',
    free:'up hood park coupon',park:'park hood'},
  '05-02':{load:'stage.load place',lock:'stage.inspect check.clearance',
    align:'intensity focus.up focus.up focus.up level.x',run:'measure',free:'check.clearance stage.load remove'},
  '05-07':{load:'a-lever a-shield a-lock a-drawer a-load',
    lock:'a-vacuum a-drawer a-lock a-shield a-lever',
    align:'a-tipselect0 a-xy a-land a-tipselect1 a-xy a-land',
    run:'a-connect a-energy a-run',
    free:'a-energy a-raise a-tipselect0 a-raise a-lever a-shield a-lock a-drawer a-vacuum a-load',
    park:'a-drawer a-lock a-shield'},
  '06-07':{mode:'witness',load:'review',align:'angle60',run:'read'},
  '08-02':{mode:'witness',load:'a-power-0-0 a-seat-0-1 a-light-0-2',lock:'pair/64d',
    align:'aim/A a-lifter-0-4 a-record-1-5 a-lifter-0-4 aim/B a-lifter-0-4 a-record-1-5 a-lifter-0-4',
    run:'a-evaluate-2-0',free:'a-centre-0-3 a-seat-0-1',park:'a-power-0-0'},
  '08-04':{mode:'witness',load:'a-enable-0-0 a-carrier-0-1 a-die-0-2',
    lock:'a-air-0-3 a-air-0-3',align:'a-measure-0-4 a-apply-0-5',
    run:'a-optics-1-0 a-arm-1-1 a-record-1-2',free:'a-arm-1-1 a-optics-1-0 a-die-0-2 a-carrier-0-1'},
  '08-10':{mode:'witness',load:'a-seat-0-0',align:'a-center-0-1',
    run:'a-dose-1-0 a-play-1-2',free:'a-park-0-2',park:'a-seat-0-0'},
  '09-01':{load:'power cable',lock:'lock',align:'lead:WE lead:WS lead:RE lead:CE',
    run:'run',free:'lead:CE lead:RE lead:WS lead:WE lock',park:'cable power'},
  '09-02':{load:'wireIV',lock:'power',run:'hi lo lid run',free:'lid hi lo',park:'power remove'},
  '09-03':{load:'force_hi force_lo power',align:'armSweep',run:'output trigger',free:'output',
    park:'power force_hi force_lo'},
  '09-12':{load:'lead:WE lead:RE lead:CE',run:'run',free:'lead:CE lead:RE lead:WE'},
  '10-13':{mode:'review',load:'shield lever plug',lock:'lever shield',run:'run'},
  '12-01':{lock:'stage.origin',align:'stage.right zoom.next coarse.down',
    run:'stage.left fine.down fine.down',free:'stage.origin zoom.prev',park:'coarse.up fine.up fine.up'},
  '16-09':{mode:'witness',align:'0',run:'issue'},
  '16-11':{mode:'witness',load:'MARK-100-A',lock:'pick',run:'stage100'},
  '16-13':{mode:'witness',load:'seat',free:'release'}
};

// Native simulation time. Leave the previous control visible while actual
// model motion, electrical acquisition and optical scans advance in the host.
const delays={
  '02-01':{holder:1000,slide:1000,next:3000},
  '02-03':{'act-window':1300,'act-loadPos':2000,'act-continue':2000,'act-start':8000,'act-unloadPos':2000},
  '02-06':{step:1800,park:1800},
  '02-07':{start:12000},
  '03-01':{release:2900,lid:1350,transfer:2800},
  '03-08':{lid:1200,cover:1000},
  '03-12':{visor:1100},
  '04-06':{try:1100,lift:1100},
  '03-02':{release:2900,lift:1800,swing:2000,holder:2800},
  '03-03':{holder:1600,turn:2200},
  '04-01':{hoist:1500,jaws:1400},
  '05-01':{null:1600,scan:6000},
  '05-02':{measure:6000},
  '05-07':{'a-lever':1100,'a-shield':1200,'a-lock':900,'a-drawer':1400,'a-xy':1400,'a-land':1400,'a-raise':1400,'a-run':1600},
  '08-02':{'a-lifter-0-4':1200},
  '08-04':{'a-arm-1-1':1500,'a-optics-1-0':1500},
  '08-10':{'a-seat-0-0':1800,'a-center-0-1':1800,'a-dose-1-0':1600,'a-play-1-2':4000,'a-park-0-2':1800},
  '16-11':{pick:1500,stage100:1700},'16-13':{seat:1600,release:1600},
  '09-01':{run:2000},'09-02':{run:3000},'09-03':{trigger:2000},'09-12':{run:2000}
};

function feedback(doc){
  const el=doc?.querySelector('#message,#msg,#feedback,#notice,#status')||doc?.querySelector('[role=status]');
  const result=doc?.querySelector('#result:not(button)')?.textContent;
  return (result&&el?.id==='note'?result:el?.textContent||'').trim().replace(/\s+/g,' ').slice(0,210);
}
// Set only the supported dimensions/site numbers, through the original
// number inputs. The receiving exhibit still validates every transfer.
function setNumber(doc,key,value){
  const el=doc.getElementById(key);
  if(!el||el.type!=='number'||el.disabled||!Number.isFinite(value)||
      el.min!==''&&value<Number(el.min)||el.max!==''&&value>Number(el.max))
    throw Error('Invalid instrument input '+key);
  el.valueAsNumber=value;
  for(const type of ['input','change'])el.dispatchEvent(new doc.defaultView.Event(type,{bubbles:true}));
  if(el.valueAsNumber!==value)throw Error('Instrument rejected '+key);
}
// Only the netlist is replaced. Both original tip contacts, drawer guards,
// voltage sweep, current limit and numerical solver belong to the exhibit.
export function summitPath({serial,channel,seriesOhm,open}){
  if(!serial||!Number.isInteger(channel)||channel<1||typeof open!=='boolean'||
      !open&&!(Number.isFinite(seriesOhm)&&seriesOhm>0))throw Error('Invalid dry path for Summit');
  const sampleId=serial+'-CH'+channel;
  return {sampleId,channel,ohm:open?null:seriesOhm,
    resistors:open?[]:[{id:'R1',a:'a',b:'b',ohm:seriesOhm}],
    provenance:{kind:'Selected series path on a two-pad adapter',serial,channel}};
}

// Acknowledging an original button is insufficient if travel was rejected.
// Read the actuator itself at the end of each guarded phase, before allowing
// insertion, filing or withdrawal. Coordinates are local to the pinned model.
export function receiverReady(id,phase,models){
  const get=name=>models.map(m=>m.getObjectByName(name)).find(Boolean);
  const access=phase==='load'||phase==='free';
  if(!access&&phase!=='lock'&&phase!=='run'&&phase!=='test')return true;
  const near=(v,target)=>Math.abs(v-target)<.00015;
  if(id==='03-01'){
    const p=get('carrier')?.position;
    return near(p?.x,access?.565:.34)&&near(p?.z,access?.153:-.07)&&near(p?.y,access?.936:.963);
  }
  if(id==='03-08')return near(get('Removable_empty_lid_pivot_Y')?.position.y,access?1.416:1.248);
  if(id==='03-12')return near(get('Independent_ruler_visor_hinge_X')?.rotation.x,access?-102*Math.PI/180:0);
  if(id==='04-06'){
    const tile=get('Detached_proxy_metric_pose_XZ_Y');
    return near(tile?.rotation.y,Math.PI/2)&&near(tile?.position.y,phase==='run'?.8195:.894);
  }
  if(id==='05-07'){
    const drawer=get('drawer'),bridge=get('platen_lift');
    return near(drawer?.position.z,access?.2715:.0215)&&near(bridge?.position.y,access?.008:0);
  }
  return true;
}

function dryDisc(info){
  const {sizeMm,thicknessMm}=info;
  if(info.shape!=='round'||sizeMm!==101.6||!(thicknessMm>0))throw Error('Unsupported dry holder dimensions');
  return {command:'diameter/height',caption:sizeMm+' × '+thicknessMm+' mm · centred witness',
    apply(doc){
      for(const [field,value] of Object.entries({diameter:sizeMm,height:thicknessMm,x:0,z:0}))
        setNumber(doc,field,value);
    }};
}

// The B1500A study has a documented two-terminal cartridge reader. The
// selected path's series resistance is the entire passive witness. A DC
// resistor cannot represent the interface impedance or a transistor curve.
function resistor({serial,channel,seriesOhm,open}){
  if(open||!Number.isFinite(seriesOhm)||seriesOhm<100||seriesOhm>1e5||
    !Number.isInteger(channel)||channel<=0||!serial)
    throw Error('09-02 requires a closed path from 100 Ω to 100 kΩ for the passive witness.');
  const sampleId=String(serial).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,44)+'-CH'+channel;
  const packet={schema:'bts.two-terminal-fixture.v1',kind:'resistor',sampleId,revision:1,
    contacts:[{id:'PAD_A',role:'HI'},{id:'PAD_B',role:'LO'}],value:seriesOhm,unit:'ohm',
    provenance:'Probe model · selected path series resistance only'};
  return {command:'file',caption:sampleId+' · series resistance '+seriesOhm+' Ω',
    async apply(doc){
      const input=doc.getElementById('file'),win=doc.defaultView;
      if(input?.type!=='file'||input.disabled||!input.onchange)throw Error('Cartridge reader unavailable');
      const transfer=new win.DataTransfer();
      transfer.items.add(new win.File([JSON.stringify(packet)],sampleId+'.json',{type:'application/json'}));
      input.files=transfer.files;
      // Await the authored async File.text() handler before landing a tip.
      await input.onchange({target:input});
      const message=feedback(doc);
      if(!message.includes(sampleId))throw Error(message||'Cartridge was not accepted.');
    }};
}
function replaySite({channel}){
  if(!Number.isInteger(channel)||channel<1||channel>960)throw Error('Choose a site from 1 to 960.');
  // Probe channel is a 1-based global site. The native geometry groups are
  // zero-based blocks of 384, 384 and 192, independent of the review window.
  const site=channel-1,bank=Math.floor(site/384),local=site%384;
  return [{command:'bank'+bank},{command:'channel',caption:'Site '+channel+' · group '+bank+' / '+local,
    apply:doc=>setNumber(doc,'channel',local)}];
}

// The original bonder can register one pad pair at a time. Its optical
// plan rounds stage motion to 5 µm. Send the routed span through its own
// dimensions form and aim through the native canvas, leaving the capture,
// travel limits, pad tolerances and lifter interlocks to the exhibit.
function bondControl(command,{serial,channel,pair}={}){
  const span=pair?.spanUm;
  if(!serial||!Number.isInteger(channel)||channel<1||channel>64||channel!==pair?.channel||
    !Number.isFinite(span)||span<250||span>2000)throw Error('No 64D die and board pair registered.');
  const sample=serial+'-CH'+channel;
  if(command==='pair/64d')return {
    caption:sample+' · dry span '+span.toFixed(1)+' µm',
    apply(doc){
      const form=doc.getElementById('dimensions'),field=doc.getElementById('c-sampleId');
      if(!form?.requestSubmit||!field||field.disabled)throw Error('Bonder geometry form unavailable.');
      field.value=sample;
      setNumber(doc,'c-spanUm',span);
      // Remove the exercise's unrelated block. This is a dry XY witness,
      // never evidence of the actual wire material or its vertical profile.
      setNumber(doc,'c-blockHeightUm',0);
      form.requestSubmit();
      if(field.value!==sample||doc.getElementById('c-spanUm').valueAsNumber!==span||
        doc.getElementById('c-blockHeightUm').valueAsNumber!==0)
        throw Error('Bonder rejected the selected pair.');
    }};
  const side=command==='aim/A'?-1:1;
  return {caption:sample+(side<0?' · register die pad':' · register board finger'),
    apply(doc){
      const plan=doc.getElementById('plan'),rect=plan?.getBoundingClientRect();
      if(!plan?.onclick||!rect?.width||!rect.height||plan.width!==740||plan.height!==305||
        doc.getElementById('c-sampleId')?.value!==sample||doc.getElementById('c-spanUm')?.valueAsNumber!==span)
        throw Error('Dry alignment plan unavailable or registration changed.');
      const scale=550/(Math.max(500,span)+240);
      plan.onclick({clientX:rect.x+rect.width*(370+side*span*scale/2)/740,
        clientY:rect.y+rect.height*165/305});
    }};
}

export function commandsFor(id){
  if(!Object.hasOwn(visits,id))return [];
  const visit=visits[id];
  return phases.flatMap((phase,index)=>(visit[phase]?.split(' ')||[]).map(command=>({
    command,phase,index,steps:Math.ceil((id==='02-01'&&phase==='run'?5200:delays[id]?.[command]??520)/stepMs)
  })));
}

// Keep route handling in the mirror. Save and restore the host transforms
// within this call so its controller always advances its own original scene.
function withPose(run,draw){
  const restore=[];
  try {
    for(const [node,op] of run.probePose||[]){
      restore.push([node,node.position.clone(),node.quaternion.clone(),node.visible]);
      if(op.position)node.position.set(...op.position);
      if(op.rotation)node.rotation.set(...op.rotation);
      if(op.visible!==undefined)node.visible=op.visible;
    }
    run.host.scene.updateMatrixWorld(true);
    draw();
  }finally{
    for(const [node,position,rotation,visible] of restore){
      node.position.copy(position);node.quaternion.copy(rotation);node.visible=visible;
    }
    if(restore.length)run.host.scene.updateMatrixWorld(true);
  }
}

export function createProbeOperator({acquire,release,open,controls=nativeControls}){
  let run=null,id=null,error='',paused=false,speed=1,plan=[],cursor=0;
  let actions=[],last=null,pending=null,until=0,inputs=null,configured=false;
  let byHand=false,requested=null;
  const owns=r=>!!r&&run===r;
  function detach(){
    byHand=false;requested=null;
    const previous=run;
    run=null;id=null;error='';paused=false;plan=[];cursor=0;
    pending=null;last=null;actions=[];until=0;inputs=null;configured=false;
    if(previous)release(previous);
  }
  function fail(r,reason){
    if(!owns(r))return;
    requested=null;
    error=reason?.message||String(reason);
    if(last&&!last.done)Object.assign(last,{ok:false,done:true,message:error});
    pending=null;
  }
  function attach(station,title,info,params){
    if(id===station&&run&&!error)return status();
    detach();id=station;
    if(!Object.hasOwn(visits,id))error='No verified instrument exercise for '+id;
    else try{
      // An added holder uses the installed housing only. A legacy
      // exercise on its own example must never run on behalf of this part.
      plan=info?.kind==='fixture'&&!['09-02','10-13'].includes(id)?null:commandsFor(id);
      inputs=params;
      if(id==='03-03'&&info?.kind==='native'){
        const i=plan.findIndex(op=>op.command==='load');
        plan.splice(i,0,{...plan[i],...dryDisc(info)});
      }
      // Split Summit alignment at the two landings so the HI and LO
      // levers can advance it separately. RUN can assist both operations.
      if(id==='05-07'&&info?.seat){
        let index=2.25;
        for(const op of plan.filter(x=>x.phase==='align')){
          op.index=index;
          if(op.command==='a-land')index=2.5;
        }
      }
      if(id==='03-01'&&info?.seat){
        const i=plan.findIndex(op=>op.command==='seat');
        const {diameterMm,thicknessMm}=info.adapter;
        plan.splice(i,0,{...plan[i],command:'insert',caption:'Pocket 1 · '+diameterMm+' mm insert',
          apply(doc){setNumber(doc,'diameter',diameterMm);setNumber(doc,'thickness',thicknessMm);}});
      }
      run=acquire(id,title||id);
      run.guardedSeat=!!info?.seat;
      if(id==='05-07'&&info?.seat)run.host.probePath=summitPath(params);
    }catch(reason){error=reason.message;}
    return status();
  }
  function geometry(){
    if(!run?.ready||error)return null;
    const {group,bounds}=run.detail;
    return {group,bounds,models:run.host.models};
  }
  function status(){
    const state=error?'error':!run?'idle':run.ready?'ready':'loading';
    return {id,state,sweep:run?.host.probeSweep,mode:visits[id]?.mode||(run?'fixture':null),actions,last,paused,byHand,requested:requested?.key,
      message:error||last?.message||(run?.ready?feedback(run.host.doc):run?'Loading '+run.title:''),
      ...geometry()};
  }
  function panel(){
    if(!run||error||!plan)return false;
    open({stationId:id,label:run.title,recall:true});
    return true;
  }
  function pose(nodeOps=[],hideNodes=[]){
    if(!run?.ready||error)return;
    if(!nodeOps.length&&!hideNodes.length&&!run.probePose?.size)return;
    const key=JSON.stringify([nodeOps,hideNodes]);
    if(run.poseKey===key)return;
    run.poseKey=key;
    const ops=run.probePose=new Map();
    const cache=run.poseNodes??=new Map();
    for(const op of [...nodeOps,...hideNodes.map(name=>({name,visible:false}))]){
      if(!cache.has(op.name))cache.set(op.name,run.host.models.map(model=>model.getObjectByName(op.name)).find(Boolean));
      const node=cache.get(op.name);
      if(node)ops.set(node,{...ops.get(node),...op});
    }
    run.mirroredStep=null;
  }
  // Direct contact and an operator-panel press must credit the same action
  // exactly once. Wait for release, native promises and mechanical travel.
  function hands(on){
    byHand=!!on;
    if(!byHand)requested=null;
  }
  function accept(r,token){
    if(!owns(r)||!byHand)return true;
    return !!requested&&!!token&&(token===requested.key||token===requested.command);
  }
  function completePress(r,token,cancelled=false){
    if(cancelled||!owns(r)||!requested||!accept(r,token))return;
    const {caption}=requested;
    requested=null;
    settle(r,plan[cursor],caption,'hand');
  }
  function settle(r,next,caption,input,task){
    const entry={key:last.key,phase:next.phase,command:next.command,caption,input,step:r.clock.step};
    r.mirroredStep=null;
    actions.push(entry);last.message=caption;last.skipped=false;
    until=r.clock.step+next.steps;
    const pressed=pending={entry,settled:false};
    const done=task?task.then(()=>r.host.settled()):r.host.settled();
    done.then(()=>{pressed.settled=true;},reason=>fail(r,reason));
  }
  function advance(r){
    if(!owns(r)||error||!r.ready||paused||requested||!last||last.done||r.pressed.size)return;
    if(pending){
      if(!pending.settled||r.clock.step<until)return;
      const entry=pending.entry;
      entry.feedback=feedback(r.host.doc);
      if(id==='05-07'&&entry.command==='a-run'&&r.host.probePath){
        const {probePath:path,probeSweep:result}=r.host;
        if(result?.sampleId!==path.sampleId||
            (path.ohm===null?result.dutOhm!==null:!Number.isFinite(result.dutOhm)||Math.abs(result.dutOhm-path.ohm)>1e-9*Math.max(1,path.ohm))||
            result.contacts?.length!==2||!result.contacts.every(c=>c.status==='contact')||
            !result.rows?.length||!result.rows.every(q=>Number.isFinite(q.currentA)&&Number.isFinite(q.terminalV)))
          return fail(r,'Summit sweep did not confirm both contacts on '+path.sampleId);
        entry.feedback=path.sampleId+' · '+result.topology+' · '+result.rows.length+' voltage points';
      }
      last.message=entry.caption+(entry.feedback?' · '+entry.feedback:'');
      if(/^Blocked:/i.test(entry.feedback)||id==='08-02'&&r.host.doc.getElementById('status')?.dataset?.error==='true')
        return fail(r,last.message);
      pending=null;cursor++;
    }
    const next=plan[cursor];
    if(!next||next.index>last.target){
      if(r.guardedSeat&&!receiverReady(id,last.phase,r.host.models))
        return fail(r,id+' · receiver did not reach its '+last.phase+' position');
      last.done=true;
      if(last.skipped)last.message='No additional panel operation for '+last.phase;
      return;
    }
    try{
      // Re-read every time. Some touchscreens replace their buttons after
      // power-on. Never bypass a disabled control or dispatch into hidden UI.
      let task,caption=next.caption;
      const transfer=id==='08-02'&&['pair/64d','aim/A','aim/B'].includes(next.command)?
        bondControl(next.command,inputs):next.apply?next:null;
      if(transfer){caption=transfer.caption;task=transfer.apply(r.host.doc);}
      else{
        const item=controls(r.host.doc).find(({el})=>el.tagName==='BUTTON'&&
          (el.id||Object.values(el.dataset).join(';'))===next.command);
        if(!item||item.el.disabled)throw Error(id+' · '+next.command+' unavailable. '+feedback(r.host.doc));
        caption=item.caption;
        if(byHand){
          requested={key:item.key??'id/'+next.command,command:next.command,caption};
          last.message='Operate · '+caption;
          return;
        }
        const end=item.run(0);
        end?.(false);
      }
      settle(r,next,caption,transfer?'transfer':'assisted',task);
    }catch(reason){fail(r,reason);}
  }
  function step(phase,key){
    if(!plan)return {ok:false,done:false,message:'Use the installed workpiece fixture'};
    const target=id==='05-07'&&phase==='leftTip'?2.25:id==='05-07'&&phase==='rightTip'?2.5:
      phases.indexOf(phase==='test'?'run':phase);
    if(error||!run?.ready||target<0||key==null)return {ok:false,done:false,
      message:error||(!run?.ready?'Instrument is not ready':'Unknown instrument phase')};
    if(last&&last.key===key)return last;
    if(last&&!last.done)return {ok:false,done:false,message:'Wait for '+last.phase};
    // A restored carrier may enter in the middle of this visit. Reconstruct
    // the necessary earlier button presses, once, on the fresh host.
    last={phase,key,target,ok:true,done:false,skipped:true,message:'Waiting for '+phase};
    // On cancellation, reopen access before withdrawing the article. Do
    // not perform a missing run, arm a source, or archive a dry result.
    if(target>3&&plan[cursor]?.index<=3){
      if(phase!=='free'||!['03-01','03-08','03-12','04-06','05-07'].includes(id)){
        last.message='Exercise not run';last.done=true;return last;
      }
      const safe={
        '03-01':['transfer','offload','take'],
        '03-08':['cover','lid'],'03-12':['visor'],'04-06':[],
        '05-07':['a-tipselect1','a-raise','a-tipselect0','a-raise','a-lever','a-shield','a-lock','a-drawer','a-vacuum','a-load']
      };
      const ops=safe[id].map(command=>({command,index:4,phase:'free',steps:Math.ceil((delays[id]?.[command]??520)/stepMs)}));
      plan.splice(cursor,plan.length-cursor,...ops);
    }
    if(target===3&&!configured&&inputs){
      try{
        if(id==='05-07'&&run.host.probePath){
          run.host.probePath=summitPath(inputs);run.host.probeSweep=null;
        }
        const extra=id==='09-02'?[resistor(inputs)]:id==='10-13'?replaySite(inputs):[];
        if(extra.length)plan.splice(plan.findIndex(op=>op.index===3),0,
          ...extra.map(op=>({phase:'run',index:3,steps:13,...op})));
        configured=true;
      }catch(reason){fail(run,reason);return last;}
    }
    advance(run);
    return last;
  }
  return {attach,detach,step,status,geometry,pose,panel,hands,accept,completePress,
    input(params){inputs=params;},
    pause(value){paused=!!value;},rate(value){speed=[1,2,4].includes(value)?value:1;},
    owns,advance,fail,withPose,tempo:r=>owns(r)?(paused?0:speed):1,get id(){return id;}};
}
