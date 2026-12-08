// Non-modal, keyboard-operable desktop companion to the Palace's 3D BNC
// selector. The topology owns all mutations; this view does not infer ports.
const key=p=>JSON.stringify([p.deviceId,p.portId]);
const directionName={input:'Input',output:'Output',bidirectional:'Mode-dependent',unknown:'Direction unknown'};
const kindName={analog:'analog',trigger:'trigger',reference:'reference',specialized:'specialized',unknown:'signal unknown'};
const physicalName={loose:'Loose',dangling:'One end attached',connected:'Connected'};
const signalName={unpatched:'Unpatched',unknown:'Unknown',conflict:'Output conflict',incompatible:'Mismatch',
  unsupported:'Not modeled',ready:'Compatible, no test source',active:'Virtual test signal'};
const ZERO_SRC={
  analog:{kind:'analog',waveform:'sine',amplitudeV:.2,frequencyHz:20,offsetV:0},
  trigger:{kind:'trigger',highV:1,frequencyHz:2,dutyCycle:.5},
};
const stem=(p,names)=>{
  let pick;
  if(typeof names==='function')pick=names(p.deviceId);
  else if(names instanceof Map)pick=names.get(p.deviceId);
  else if(names&&Object.hasOwn(names,p.deviceId))pick=names[p.deviceId];
  return String(p.deviceName??p.instrumentName??pick?.name??pick?.title??pick??p.deviceId);
};
const kinds=p=>Array.isArray(p.signalKinds)&&p.signalKinds.length?p.signalKinds:[p.signal??'unknown'];
const compare=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
function evidenceOf(p){
  const raw=[p.placementConfidence,p.positionConfidence,
    p.evidence?.placement,p.placement?.confidence,p.confidence,p.verification,p.status]
    .map(v=>typeof v==='string'?v.toLowerCase():null).filter(Boolean);
  if(raw.some(s=>/^(inferred|approximate|estimated|proxy|model-proxy)$/.test(s)))return 'inferred';
  if(raw.includes('reconstructed'))return 'reconstructed';
  if(raw.some(s=>/^(verified|documented|confirmed|exact|asset-matched|model-matched)$/.test(s)))return 'verified';
  // A source link documents the jack, not the registration in this room.
  return p.stationPosition?'inferred':'unknown';
}
export function summarizeBncCoverage(ports) {
  const out={verified:0,reconstructed:0,inferred:0,unknown:0,mapped:0,devices:0};
  const devices=new Set();
  for(const port of ports){
    out[evidenceOf(port)]++;
    out.mapped++;
    devices.add(port.deviceId);
  }
  out.devices=devices.size;
  return out;
}

/** Choose a free conventional demo path without changing existing cabling or test sources. */
export function chooseBncDemo(ports,snapshot) {
  const inUse=new Set(snapshot.cables.flatMap(c=>c.ends.map(e=>e.port&&key(e.port)).filter(Boolean)));
  const configured=new Map(snapshot.testSources.map(s=>[key(s.port),s.profile]));
  const candidates=ports.filter(p=>p.routable===true&&!inUse.has(key(p)));
  const sort=(a,b)=>compare(a.deviceId,b.deviceId)||compare(a.portId,b.portId);
  const rankOf=p=>/^generator-(?:output|sync)$/.test(p.supportedFixture??'')?0:
    /^scope-(?:input|trigger)$/.test(p.supportedFixture??'')?0:p.stationPosition?1:2;
  const ranked=(a,b)=>rankOf(a)-rankOf(b)||sort(a,b);
  const outputs=candidates.filter(p=>p.direction==='output'&&!/clamp|neural|stimulation/i.test(p.supportedFixture??'')).sort(ranked);
  const inputs=candidates.filter(p=>p.direction==='input').sort(ranked);
  // A visible inter-instrument run demonstrates more than two ends on the same box.
  for(const preferSeparate of [true,false])for(const kind of ['analog','trigger'])for(const out of outputs){
    if(!kinds(out).includes(kind))continue;
    const existing=configured.get(key(out));
    if(existing&&existing.kind!==kind)continue;
    const input=inputs.find(p=>kinds(p).includes(kind)&&(!preferSeparate||p.deviceId!==out.deviceId));
    if(input)return {out,input,profile:{...(existing??ZERO_SRC[kind])},existing:Boolean(existing)};
  }
  return null;
}
const pretty=(value,precision=3)=>String(Number(value.toPrecision(precision)));
function traceTimebase(profile) {
  if(profile.waveform==='dc'||!(profile.frequencyHz>0))return .1;
  const twice=2/profile.frequencyHz, power=10**Math.floor(Math.log10(twice));
  return Math.min(200,power*([1,2,2.5,5,10].find(d=>d*power>=twice*(1-1e-9))??10));
}

/** Sample only the receiver's active virtual signal. Never draw an inferred trace. */
export function buildBncSignalPreview(state,cable) {
  const signal=cable?.signal;
  if(signal?.status!=='active'||!signal.profile||!signal.to||typeof state?.valueAt!=='function')return null;
  const {profile,to}=signal,duration=traceTimebase(profile);
  const points=Array.from({length:161},(_,i)=>{
    const seconds=duration*i/160;
    return [seconds,state.valueAt(to,seconds)];
  });
  if(points.some(([,volts])=>!Number.isFinite(volts)))return null;
  const values=points.map(([,v])=>v);
  const recordedLow=Math.min(...values),recordedHigh=Math.max(...values);
  const range=Math.max(.02,recordedHigh-recordedLow);
  let low=recordedLow-range*.19,high=recordedHigh+range*.19;
  if(profile.kind==='trigger')low=0;
  if(recordedLow===recordedHigh){low=recordedLow-.05;high=recordedHigh+.05;}
  const step=profile.kind==='trigger'||profile.waveform==='square';
  const timeUnit=duration>=1?'s':duration<.002?'µs':'ms';
  const timeMultiplier=timeUnit==='s'?1:timeUnit==='ms'?1000:1000000;
  return {points,duration,low,high,recordedLow,recordedHigh,step,timeUnit,timeMultiplier,profile:{...profile}};
}

let unique=0;
export function createBncPatchPanel({host,state,ports=[],deviceNames,coverage,
  onChange=()=>{},onClose=()=>{},isPortRendered=null}={}){
  if(!host?.ownerDocument||!state)throw new TypeError('BNC panel needs a host and patch state.');
  const doc=host.ownerDocument;
  const panelId='cp-bnc-'+(++unique);
  const ordered=[...ports].sort((a,b)=>compare(stem(a,deviceNames),stem(b,deviceNames))||compare(a.label??a.portId,b.label??b.portId));
  const mapped=new Map(ordered.map(p=>[key(p),p]));
  const name=p=>stem(p,deviceNames);
  const full=x=>{
    if(!x)return 'Free end';
    const p=mapped.get(key(x))??x;
    return name(p)+' / '+(p.label??p.portId);
  };
  const info=(tag,text='',className='')=>{
    const n=doc.createElement(tag);
    if(text)n.textContent=text;
    if(className)n.className=className;
    return n;
  };
  function button(text,act,fn){
    const node=info('button',text);node.type='button';node.dataset.bncAction=act;
    node.addEventListener('click',fn);return node;
  }

  const root=info('section','','cp-bnc-panel');
  root.hidden=true;root.id=panelId;
  root.setAttribute('aria-labelledby',panelId+'-title');
  const header=info('header','','cp-bnc-head');
  const headingBlock=info('div');
  const tag=info('p','Crystal Palace / Virtual instrument controls','cp-bnc-kicker');
  const heading=info('h2','BNC patch panel');heading.id=panelId+'-title';
  headingBlock.append(tag,heading);
  const close=button('Close','close',()=>userClose());
  close.setAttribute('aria-label','Close BNC patch panel');
  header.append(headingBlock,close);
  const content=info('div','','cp-bnc-body');
  const disclaimer=info('p','Virtual patching only. Connections don’t control real instruments or establish real electrical compatibility.','cp-bnc-note');
  const pickers=info('div','','cp-bnc-pickers');
  const picks=[];
  for(const letter of ['A','B']){
    const field=info('div','','cp-bnc-picker');
    const title=info('label','Endpoint '+letter);
    const select=info('select');select.id=panelId+'-pick'+letter;title.htmlFor=select.id;
    select.setAttribute('aria-describedby',panelId+'-readout'+letter);
    const placeholder=info('option','Choose an instrument jack');placeholder.value='';select.append(placeholder);
    const sections=new Map();
    for(const port of ordered){
      let group=sections.get(port.deviceId);
      if(!group){
        group=info('optgroup');
        group.label=name(port)+(name(port)===port.deviceId?'':' · '+port.deviceId);
        sections.set(port.deviceId,group);
        select.append(group);
      }
      const label=port.label??port.portId, direction=directionName[port.direction]??directionName.unknown;
      const option=info('option',label+' · '+direction);option.value=key(port);group.append(option);
    }
    const readout=info('span','','cp-bnc-readout');
    readout.id=panelId+'-readout'+letter;
    field.append(title,select,readout);pickers.append(field);
    select.value='';
    select.addEventListener('change',()=>updateControls());
    picks.push({select,readout});
  }
  const [A,B]=picks;
  const actions=info('div','','cp-bnc-actions');
  const patch=button('Patch A ↔ B','patch',()=>performPatch());
  const demo=button('Try a virtual test signal','demo',()=>performDemo());
  actions.append(patch,demo);
  const pendingBox=info('div','','cp-bnc-pending');
  const pendingLabel=info('p');
  const finish=button('Attach free end to B','finish',()=>finishPending());
  const cancel=button('Cancel pending cable','cancel',()=>cancelPending());
  const pendingActions=info('div','','cp-bnc-actions');pendingActions.append(finish,cancel);
  pendingBox.append(pendingLabel,pendingActions);pendingBox.hidden=true;
  const status=info('p','','cp-bnc-status');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
  const cableHeading=info('h3','Cables');
  const empty=info('p','No virtual cables yet.','cp-bnc-note');
  const list=info('ul','','cp-bnc-cables');
  list.setAttribute('role','list');
  const summary=info('details','','cp-bnc-coverage');
  const summaryHeading=info('summary','What’s mapped?');
  const summaryText=info('p'), summaryExtra=info('p');
  summary.append(summaryHeading,summaryText,summaryExtra);
  content.append(disclaimer,pickers,actions,pendingBox,status,cableHeading,empty,list,summary);
  root.append(header,content);
  host.append(root);

  let dead=false,returnFocus=null,cachedSignature='';
  function notify(message){status.textContent=message;}
  function changed(kind,id){
    refresh();
    onChange({kind,cableId:id??null,snapshot:state.snapshot()});
  }
  function pick(which){return mapped.get(which.select.value)??null;}
  function updateControls(){
    for(const pair of picks){
      const port=pick(pair), direction=directionName[port?.direction]??directionName.unknown;
      if(port){
        const occupied=state.trace(port)?.attachment;
        const visible=typeof isPortRendered==='function'&&isPortRendered(port)===true?' · 3D jack available':'';
        const proof={verified:'Model-aligned position',reconstructed:'Reconstructed jack · Detailed only',inferred:'Inferred position',unknown:'Position confidence unknown'}[evidenceOf(port)];
        pair.readout.textContent=full(port)+' · '+direction+' · '+kinds(port).map(k=>kindName[k]??'signal unknown').join(' / ')+' · '+proof+(occupied?' · In use':'')+visible;
      }else pair.readout.textContent='No jack selected';
    }
    const a=pick(A),b=pick(B), waiting=state.getPending();
    patch.disabled=!a||!b||key(a)===key(b)||Boolean(state.trace(a)?.attachment||state.trace(b)?.attachment);
    demo.disabled=!chooseBncDemo(ordered,state.snapshot());
    pendingBox.hidden=!waiting;
    if(waiting){
      const cable=state.describeCable(waiting.id);
      pendingLabel.textContent='Pending '+waiting.id+' · '+full(cable?.ends[1-waiting.index]?.port)+'.';
      finish.disabled=!b||Boolean(state.trace(b)?.attachment);
    }
  }
  function performPatch(){
    const a=pick(A),b=pick(B);if(!a||!b)return;
    const r=state.connect(a,b);
    if(r.ok){notify('Patched '+r.id+'. '+r.cable.signal.reason);changed('connect',r.id);}
    else notify(r.message);
  }
  function finishPending(){
    const waiting=state.getPending(),b=pick(B);if(!waiting||!b)return;
    const r=state.attachEnd(waiting.id,waiting.index,b);
    if(r.ok){notify('Attached '+r.id+'. '+r.cable.signal.reason);changed('attach',r.id);}
    else notify(r.message);
  }
  function cancelPending(){
    const waiting=state.getPending();if(!waiting)return;
    const r=state.cancelPending();if(r.ok){notify('Pending cable canceled.');changed('cancel',waiting.id);}
    else notify(r.message);
  }
  function performDemo(){
    const chosen=chooseBncDemo(ordered,state.snapshot());
    if(!chosen){notify('No free documented input and output share a conventional virtual signal.');return;}
    const {out,input,profile,existing}=chosen;
    const r=state.connect(out,input);
    if(!r.ok){notify(r.message);refresh();return;}
    const signal=existing?{ok:true}:state.setSource(out,profile);
    if(!signal.ok){
      state.disconnect(r.id);refresh();notify(signal.message);return;
    }
    A.select.value=key(out);B.select.value=key(input);
    notify('Running an illustrative '+profile.kind+' test signal from '+full(out)+' to '+full(input)+'.');
    changed('demo',r.id);
  }
  function updateCoverage(){
    const supplied=typeof coverage==='function'?coverage():coverage;
    const local=summarizeBncCoverage(ordered);
    summaryText.textContent=local.mapped+' mapped jacks on '+local.devices+' instruments. Position evidence: '+local.verified+' model-aligned, '+local.reconstructed+' reconstructed, '+local.inferred+' inferred, '+local.unknown+' unknown.';
    const visible=typeof isPortRendered==='function'?ordered.filter(p=>isPortRendered(p)===true).length:null;
    const audit=Number.isSafeInteger(supplied?.verified)&&Number.isSafeInteger(supplied?.unknown)?
      ' Register audit: '+supplied.verified+' instruments with verified BNC ports; '+supplied.unknown+' unresolved.' : '';
    summaryExtra.textContent=(visible===null?'Mapped jacks may not have loaded 3D markers.':visible+' marked in the current 3D view.')+
      audit+' Unmapped equipment is not assumed to have no BNC ports.';
  }
  function traceFigure(cable){
    const model=buildBncSignalPreview(state,cable);
    if(!model)return null;
    const fig=info('figure','','cp-bnc-figure');
    const caption=info('figcaption');
    caption.append(info('strong','Virtual receiver trace'),info('span',full(cable.signal.to)));
    const v=(tag,attrs={})=>{
      const el=doc.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
      return el;
    };
    const X=46,R=313,Y=11,B=109,W=R-X,H=B-Y;
    const graph=v('svg',{viewBox:'0 0 324 146',role:'img'});
    graph.setAttribute('aria-label','Virtual receiver voltage at '+full(cable.signal.to)+
      ', 0 to '+pretty(model.duration*model.timeMultiplier)+' '+model.timeUnit+
      ', sampled range '+pretty(model.recordedLow)+' to '+pretty(model.recordedHigh)+' volts.');
    const x=t=>X+W*t/model.duration, y=u=>B-H*(u-model.low)/(model.high-model.low);
    const line=(x1,y1,x2,y2,cls)=>v('line',{x1,y1,x2,y2,class:cls});
    function text(label,x,y,anchor='start',cls=''){
      const glyph=v('text',{x,y,'text-anchor':anchor,class:cls});glyph.textContent=label;return glyph;
    }
    graph.append(v('rect',{x:X,y:Y,width:W,height:H,class:'cp-bnc-plot-bg'}));
    for(let i=0;i<=4;i++){
      const t=model.duration*i/4,px=x(t);
      graph.append(line(px,Y,px,B,'cp-bnc-plot-grid'),
        text(pretty(t*model.timeMultiplier),px,125,i===4?'end':i===0?'start':'middle'));
    }
    const vertical=[model.low,(model.low+model.high)/2,model.high];
    for(const value of vertical){
      const py=y(value);graph.append(line(X,py,R,py,'cp-bnc-plot-grid'),text(pretty(value),X-5,py+3.5,'end'));
    }
    if(model.low<0&&model.high>0){
      const py=y(0);graph.append(line(X,py,R,py,'cp-bnc-plot-zero'));
    }
    graph.append(text('V',10,11,'start','cp-bnc-axis-label'),text('Time ('+model.timeUnit+')',R,141,'end','cp-bnc-axis-label'));
    let d='';
    for(const [i,[t,value]] of model.points.entries()){
      const px=x(t).toFixed(2),py=y(value).toFixed(2);
      d+=i===0?'M'+px+' '+py:model.step?'H'+px+'V'+py:'L'+px+' '+py;
    }
    graph.append(v('path',{d,class:'cp-bnc-plot-trace'}));
    fig.append(caption,graph);return fig;
  }
  function refresh(){
    if(dead)return;
    updateControls();updateCoverage();
    const cables=state.snapshot().cables;
    const records=cables.map(c=>state.describeCable(c.id)).filter(Boolean);
    const signature=JSON.stringify(records);
    empty.hidden=cables.length!==0;cableHeading.textContent='Cables'+(cables.length?' · '+cables.length:'');
    if(signature===cachedSignature)return;
    cachedSignature=signature;
    const previous=doc.activeElement?.dataset?.bncCable;
    const items=[];
    for(const c of records){
      const entry=info('li','','cp-bnc-cable');
      const name=info('p',full(c.ends[0].port)+' ↔ '+full(c.ends[1].port),'cp-bnc-cable-name');
      const meta=info('p','','cp-bnc-cable-meta');
      const body=info('span','Physical: '+(physicalName[c.physical.status]??'Unknown'),'cp-bnc-badge');
      const signal=info('span','Signal: '+(signalName[c.signal.status]??'Unknown'),'cp-bnc-badge');
      signal.dataset.bncSignal=c.signal.status;
      meta.append(body,signal);
      let explanation=c.signal.reason;
      if(c.signal.profile){
        const p=c.signal.profile, {from,to}=c.signal;
        const magnitude=p.kind==='analog'?p.amplitudeV+' V peak '+p.waveform:p.highV+' V logic';
        explanation=full(from)+' → '+full(to)+'. Virtual setting: '+magnitude+' at '+p.frequencyHz+' Hz.';
      }
      const why=info('p',explanation,'cp-bnc-note');
      const remove=button('Disconnect','disconnect',()=>{
        const r=state.disconnect(c.id);
        if(r.ok){notify('Disconnected '+c.id+'.');changed('disconnect',c.id);}
        else notify(r.message);
      });
      remove.dataset.bncCable=c.id;
      remove.setAttribute('aria-label','Disconnect '+c.id+': '+full(c.ends[0].port)+' to '+full(c.ends[1].port));
      entry.append(name,meta,why);
      const preview=traceFigure(c);if(preview)entry.append(preview);
      entry.append(remove);items.push(entry);
    }
    list.replaceChildren(...items);
    if(previous){
      Array.from(list.querySelectorAll('button')).find(n=>n.dataset.bncCable===previous)?.focus();
      if(doc.activeElement?.dataset?.bncCable!==previous)A.select.focus();
    }
  }
  function show({focusPort,opener,focus=true}={}){
    if(dead)return;
    if(root.hidden)returnFocus=opener??doc.activeElement;
    root.hidden=false;
    if(focusPort&&mapped.has(key(focusPort)))A.select.value=key(focusPort);
    refresh();
    if(focus)A.select.focus({preventScroll:true});
  }
  function hide({restoreFocus=true}={}){
    if(dead||root.hidden)return;
    root.hidden=true;
    if(restoreFocus&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
    returnFocus=null;
  }
  function userClose(){hide();onClose();}
  root.addEventListener('keydown',e=>{
    // Native focus and select controls own keys while looking up a jack.
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();userClose();}
    else if(e.key!=='Tab')e.stopPropagation();
  });
  function dispose(){if(dead)return;hide({restoreFocus:false});dead=true;root.remove();}
  refresh();
  return {show,hide,refresh,dispose,element:root};
}
