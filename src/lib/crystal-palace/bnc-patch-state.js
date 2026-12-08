// Pure, serializable state for the Crystal Palace virtual BNC cables. Physical
// mating is distinct from electrical compatibility. Default behavior is
// documentary: an undocumented connector does not acquire a signal model.
export const BNC_PATCH_FORMAT = 'crystal-palace/bnc-patch';
export const BNC_PATCH_VERSION = 1;
const MAX_EXPORT_BYTES = 512_000;
const DEFAULT_CABLE_LIMIT = 96;
const TOKEN = /^[a-z0-9][a-z0-9._:-]{0,95}$/i;
const CABLE_ID = /^bnc-([1-9]\d{0,8})$/;
const DIRECTIONS = new Set(['input','output','bidirectional','unknown']);
const SIGNALS = new Set(['analog','trigger','reference','specialized','unknown']);
const GENERIC = new Set(['analog','trigger']);
const WAVEFORMS = new Set(['sine','square','triangle','dc']);
const TAU = Math.PI*2;

const ok = (fields={}) => ({ok:true,...fields});
const failed = (code,message) => ({ok:false,code,message});
const object = x => x!==null&&typeof x==='object'&&!Array.isArray(x);
const finite = n => Number.isFinite(n);
const key = p => JSON.stringify([p.deviceId,p.portId]);
const clonePort = p => p?{deviceId:p.deviceId,portId:p.portId}:null;
const clonePos = p => p?p.slice():null;
const cableNumber = id => Number(CABLE_ID.exec(id)?.[1]??0);
const cableOrder = (a,b) => cableNumber(a.id)-cableNumber(b.id);
const limit = (n,min,max) => finite(n)&&n>=min&&n<=max;

function portRef(input) {
  if(!object(input)||typeof input.deviceId!=='string'||typeof input.portId!=='string'||
    !TOKEN.test(input.deviceId)||!TOKEN.test(input.portId))return null;
  return clonePort(input);
}
function coordinates(input) {
  if(!Array.isArray(input)||input.length!==3)return null;
  for(const axis of input)if(!finite(axis)||Math.abs(axis)>2048)return null;
  return clonePos(input);
}
function mappedPort(input){
  const id=portRef(input);
  if(!id)throw new TypeError('Every mapped BNC port needs a stable deviceId and portId.');
  const signalKinds=[...new Set(Array.isArray(input.signalKinds)?input.signalKinds:[input.signal??'unknown'])];
  if(signalKinds.some(s=>!SIGNALS.has(s)))throw new TypeError('Unrecognized BNC signal class: '+key(id));
  const direction=input.direction??'unknown';
  if(!DIRECTIONS.has(direction))throw new TypeError('Unrecognized BNC direction: '+key(id));
  return {...id,label:typeof input.label==='string'?input.label:id.portId,direction,
    signalKinds:signalKinds.length?signalKinds:['unknown'],routable:input.routable===true};
}
function mappedCollection(ports){
  if(!Array.isArray(ports))throw new TypeError('Pass the documented BNC ports as an array.');
  const result=new Map();
  for(const p of ports){
    const port=mappedPort(p),id=key(port);
    if(result.has(id))throw new TypeError('Duplicate mapped BNC port: '+id);
    result.set(id,port);
  }
  return result;
}
function enabledOutput(port,kind){
  return port?.routable===true&&port.direction==='output'&&GENERIC.has(kind)&&port.signalKinds.includes(kind);
}

/**
 * A visual SETPOINT only, not an inferred voltage, current, impedance or
 * electrical safety decision for the physical instrument. These deliberately
 * limited generic waveforms never invoke specialized or patient hardware.
 */
function testProfile(input) {
  if(!object(input))return null;
  const {kind}=input;
  if(kind==='analog'){
    const {waveform,amplitudeV,frequencyHz,offsetV=0}=input;
    if(!WAVEFORMS.has(waveform)||!limit(amplitudeV,0,5)||!limit(offsetV,-5,5)||
      Math.abs(offsetV)+amplitudeV>5||!limit(frequencyHz,waveform==='dc'?0:.01,waveform==='dc'?0:10000))return null;
    return {kind,waveform,amplitudeV,frequencyHz,offsetV};
  }
  if(kind==='trigger'){
    const {highV,frequencyHz,dutyCycle=.5}=input;
    if(!limit(highV,.01,5)||!limit(frequencyHz,.01,10000)||!limit(dutyCycle,.001,.999))return null;
    return {kind,highV,frequencyHz,dutyCycle};
  }
  return null;
}
/** Deterministic illustrative value for a declared educational test profile. */
export function sampleBncTestSignal(profile,tSeconds) {
  const p=testProfile(profile);
  if(!p||!finite(tSeconds)||Math.abs(tSeconds)>3.2e8)return null;
  const cycles=tSeconds*p.frequencyHz;
  const f=cycles-Math.floor(cycles);
  if(p.kind==='trigger')return f<p.dutyCycle?p.highV:0;
  let unit=0;
  if(p.waveform==='sine')unit=Math.sin(TAU*f);
  else if(p.waveform==='square')unit=f<.5?1:-1;
  else if(p.waveform==='triangle')unit=1-4*Math.abs(f-.5);
  return p.offsetV+p.amplitudeV*unit;
}

function newEnd(port=null,position=null){return {port:clonePort(port),position:clonePos(position)};}
function cloneCable(c){return {id:c.id,ends:c.ends.map(e=>newEnd(e.port,e.position))};}

/** @param {Array} ports flat list of physically documented mapped BNC ports */
export function createBncPatchState(ports,{maxCables=DEFAULT_CABLE_LIMIT}={}){
  if(!Number.isInteger(maxCables)||maxCables<1||maxCables>1024)throw new RangeError('Invalid BNC cable limit.');
  const registry=mappedCollection(ports);
  let cables=new Map(),occupants=new Map(),sources=new Map(),nextId=1,pending=null;

  function validatePort(ref){
    const r=portRef(ref);
    return r?registry.get(key(r))??null:null;
  }
  function available(r){
    return occupants.has(key(r))?
      failed('occupied','This BNC jack already has a cable. Unpatch it first.'):null;
  }
  function locate(id,index){
    if(index!==0&&index!==1)return failed('invalid-end','A BNC cable has only two ends.');
    const cable=cables.get(id);
    return cable?ok({cable,end:cable.ends[index]}):failed('unknown-cable','This BNC cable is not present.');
  }
  function snapshot(){
    const output=Array.from(cables.values(),cloneCable).sort(cableOrder);
    const testSources=Array.from(sources.entries()).sort(([a],[b])=>a<b?-1:a>b?1:0)
      .map(([k,p])=>({port:clonePort(registry.get(k)),profile:{...p}}));
    return {format:BNC_PATCH_FORMAT,version:BNC_PATCH_VERSION,cables:output,testSources};
  }
  function describeCable(id){
    const c=cables.get(id);if(!c)return null;
    const [a,b]=c.ends.map(e=>e.port&&registry.get(key(e.port)));
    const physical={status:a&&b?'connected':a||b?'dangling':'loose',connectedEnds:Number(Boolean(a))+Number(Boolean(b))};
    const d=(status,reason,fields={})=>({status,reason,kind:null,from:null,to:null,profile:null,...fields});
    let signal;
    if(!a||!b)signal=d('unpatched','Both cable ends must be attached before a signal can be assessed.');
    else if(a.direction==='unknown'||b.direction==='unknown'||a.signalKinds.includes('unknown')||b.signalKinds.includes('unknown'))
      signal=d('unknown','A mapped physical jack has an undocumented role or signal class.');
    else if(a.direction==='output'&&b.direction==='output')
      signal=d('conflict','Both documented ports are outputs. No virtual signal is transferred.');
    else if(a.direction==='input'&&b.direction==='input')
      signal=d('incompatible','Both documented ports are inputs. There is no source.');
    else if(a.direction==='bidirectional'||b.direction==='bidirectional')
      signal=d('unknown','Connector direction depends on hardware mode. No mode is inferred.');
    else {
      const [from,to]=a.direction==='output'?[a,b]:[b,a];
      const dirs={from:clonePort(from),to:clonePort(to)};
      const shared=from.signalKinds.filter(s=>to.signalKinds.includes(s));
      const generic=shared.filter(s=>GENERIC.has(s));
      if(!shared.length)signal=d('incompatible','The documented ports have different signal classes.',dirs);
      else if(!from.routable||!to.routable||!generic.length)
        signal=d('unsupported','This physical path is recorded, but it has no generic virtual electrical model.',{...dirs,kind:shared.length===1?shared[0]:null});
      else {
        const profile=sources.get(key(from));
        if(profile&&!generic.includes(profile.kind))signal=d('incompatible','The chosen virtual test signal is not accepted by the receiving jack.',dirs);
        else if(profile)signal=d('active','Illustrative virtual test signal only. No real output limits or receiver response are asserted.',{...dirs,kind:profile.kind,profile:{...profile}});
        else signal=d('ready','The documented roles allow a generic virtual patch. No virtual test source has been set.',{...dirs,kind:generic.length===1?generic[0]:null});
      }
    }
    return {...cloneCable(c),physical,signal};
  }
  function create(a,b){
    if(cables.size>=maxCables||nextId>999999999)return failed('capacity','The virtual cable limit has been reached.');
    const id='bnc-'+nextId++;
    const c={id,ends:[newEnd(a),newEnd(b)]};
    cables.set(id,c);
    for(let i=0;i<2;i++)if(c.ends[i].port)occupants.set(key(c.ends[i].port),{cableId:id,endIndex:i});
    return ok({id,cable:describeCable(id)});
  }
  function connect(aRef,bRef){
    const a=validatePort(aRef),b=validatePort(bRef);
    if(!a||!b)return failed('unknown-port','Only physically mapped BNC jacks can be patched.');
    if(key(a)===key(b))return failed('same-port','Both ends cannot share the same BNC jack.');
    return available(a)??available(b)??create(a,b);
  }
  function startCable(ref=null,position=null){
    const port=ref===null?null:validatePort(ref);
    if(ref!==null&&!port)return failed('unknown-port','This BNC jack is not mapped.');
    const point=position===null?null:coordinates(position);
    if(position!==null&&!point)return failed('invalid-position','A free cable end needs a finite world position.');
    const made=(port&&available(port))??create(port,null);
    if(!made.ok)return made;
    if(point){cables.get(made.id).ends[1].position=point;made.cable=describeCable(made.id);}
    return made;
  }
  function attachEnd(id,index,ref){
    const event=locate(id,index);if(!event.ok)return event;
    const port=validatePort(ref);
    if(!port)return failed('unknown-port','This BNC jack is not mapped.');
    if(event.end.port){
      if(key(event.end.port)===key(port))return ok({id,cable:describeCable(id)});
      return failed('end-attached','Unpatch this cable end before moving it.');
    }
    const conflict=available(port);
    if(conflict)return conflict;
    event.cable.ends[index]=newEnd(port);
    occupants.set(key(port),{cableId:id,endIndex:index});
    if(pending?.id===id&&pending.index===index)pending=null;
    return ok({id,cable:describeCable(id)});
  }
  function detachEnd(id,index,position=null){
    const event=locate(id,index);if(!event.ok)return event;
    const point=position===null?null:coordinates(position);
    if(position!==null&&!point)return failed('invalid-position','A free cable end needs a finite world position.');
    if(event.end.port)occupants.delete(key(event.end.port));
    event.cable.ends[index]=newEnd(null,point??event.end.position);
    return ok({id,cable:describeCable(id)});
  }
  function setFreeEnd(id,index,position){
    const event=locate(id,index);if(!event.ok)return event;
    if(event.end.port)return failed('end-attached','Only a free cable end can be moved.');
    const point=position===null?null:coordinates(position);
    if(position!==null&&!point)return failed('invalid-position','A free cable end needs a finite world position.');
    event.end.position=point;
    return ok({id,cable:describeCable(id)});
  }
  function disconnect(id){
    const cable=cables.get(id);
    if(!cable)return failed('unknown-cable','This BNC cable is not present.');
    for(const end of cable.ends)if(end.port)occupants.delete(key(end.port));
    cables.delete(id);
    if(pending?.id===id)pending=null;
    return ok({id});
  }
  function attach(ref){
    if(pending)return attachEnd(pending.id,pending.index,ref);
    const event=startCable(ref);
    if(event.ok)pending={id:event.id,index:1};
    return event;
  }
  function cancelPending(){
    return pending?disconnect(pending.id):ok();
  }
  function getPending(){return pending?{...pending}:null;}
  function setSource(ref,input){
    const port=validatePort(ref);
    if(!port)return failed('unknown-port','This BNC source jack is not mapped.');
    if(input===null){sources.delete(key(port));return ok({port:clonePort(port),profile:null});}
    const profile=testProfile(input);
    if(!profile)return failed('invalid-source','Use a bounded analog or logic test profile.');
    if(!enabledOutput(port,profile.kind))return failed('unsupported-source','No documented virtual source of this class is available on that jack.');
    sources.set(key(port),profile);
    return ok({port:clonePort(port),profile:{...profile}});
  }
  function trace(ref){
    const port=validatePort(ref);if(!port)return null;
    const match=occupants.get(key(port));
    return {port:clonePort(port),attachment:match?{...match}:null,
      cable:match?describeCable(match.cableId):null};
  }
  function valueAt(ref,tSeconds){
    const m=trace(ref),signal=m?.cable?.signal;
    if(signal?.status!=='active'||key(m.port)!==key(signal.to))return null;
    return sampleBncTestSignal(signal.profile,tSeconds);
  }
  function importJSON(input){
    let data=input;
    if(typeof input==='string'){
      if(input.length>MAX_EXPORT_BYTES)return failed('invalid-import','The BNC patch file is too large.');
      try{data=JSON.parse(input);}catch{return failed('invalid-import','The BNC patch is not valid JSON.');}
    }
    if(!object(data)||data.format!==BNC_PATCH_FORMAT||data.version!==BNC_PATCH_VERSION||
      !Array.isArray(data.cables)||data.cables.length>maxCables||
      !Array.isArray(data.testSources)||data.testSources.length>registry.size)
      return failed('invalid-import','Unsupported or oversized BNC patch format.');
    const newCables=new Map(),newOccupants=new Map(),newSources=new Map();
    let highest=0;
    for(const raw of data.cables){
      const n=object(raw)&&typeof raw.id==='string'?cableNumber(raw.id):0;
      if(!n||newCables.has(raw.id)||!Array.isArray(raw.ends)||raw.ends.length!==2)
        return failed('invalid-import','A cable record is invalid or duplicated.');
      const ends=[];
      for(let i=0;i<2;i++){
        const end=raw.ends[i];
        if(!object(end))return failed('invalid-import','A cable end is malformed.');
        const port=end.port===null?null:validatePort(end.port);
        if(end.port!==null&&!port)return failed('unknown-port','The saved patch references an unmapped BNC jack.');
        const position=end.position===null?null:coordinates(end.position);
        if(end.position!==null&&!position||port&&position)
          return failed('invalid-import','An end cannot have both a jack and a free world position.');
        if(port){
          const id=key(port);
          if(newOccupants.has(id))return failed('occupied','The saved patch uses a BNC jack more than once.');
          newOccupants.set(id,{cableId:raw.id,endIndex:i});
        }
        ends.push(newEnd(port,position));
      }
      newCables.set(raw.id,{id:raw.id,ends});highest=Math.max(highest,n);
    }
    for(const raw of data.testSources){
      if(!object(raw))return failed('invalid-import','A virtual test source record is malformed.');
      const port=validatePort(raw.port),profile=testProfile(raw.profile);
      if(!port||!profile||!enabledOutput(port,profile.kind)||newSources.has(key(port)))
        return failed('invalid-source','A virtual test source is invalid, duplicated, or unsupported on its jack.');
      newSources.set(key(port),profile);
    }
    // Never apply a partial save; public callers retain the current patch on error.
    cables=newCables;occupants=newOccupants;sources=newSources;nextId=highest+1;pending=null;
    return ok({snapshot:snapshot()});
  }
  return {snapshot,exportJSON:()=>JSON.stringify(snapshot()),importJSON,connect,disconnect,
    startCable,attachEnd,detachEnd,setFreeEnd,attach,cancelPending,getPending,setSource,
    describeCable,trace,valueAt};
}
