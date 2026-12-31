// Source-pinned HM 325 inert geometry. Integer nanometers, no physical sectioning.
export const STATION='13-14',HTML_SHA='690f5a8fcd92e5802f028fb5dba10aa696b8a6c7add112cbf1fabc5050e9430b',SOURCE_SHA='0de9ccbeb521efad590a71b9d1c64741a9fc5387c3f82cb3caf9e5d3ac33a5d5';
export const SCHEMA='bts.hm325-inert-index-journal.v2',FIXTURE='bts.hm325-inert-fixture.v1',RECEIPT='bts.hm325-inert-serial-stack.v2';
export const MAX_RAW=2000000, MAX_EVENTS=4096, RESERVE=24;
export const PITCHES=Object.freeze([.5,1,2,5,10,20,30,60]);
export function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o}
function assert(x,m){if(!x)throw Error(m)}
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const keys=(o,a)=>plain(o)&&Object.keys(o).length===a.length&&a.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
const int=(x,l,h)=>Number.isSafeInteger(x)&&x>=l&&x<=h;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(x);
function nm(x,l,h){assert(typeof x==='number'&&Number.isFinite(x)&&int(Math.round(x*1000),l,h)&&x===Math.round(x*1000)/1000,'Value must be within the authored 0.001 µm grid.');return Math.round(x*1000)}
export function fixture(v){if(typeof v==='string'){assert(v.length<=16000,'Fixture is too large.');v=JSON.parse(v)}
 assert(keys(v,['schema','fixtureId','sample','pitchUm','startIndex'])&&v.schema===FIXTURE,'Exact inert fixture v1 schema required.');
 const s=v.sample;assert(keys(s,['id','revision','depthUm'])&&id(v.fixtureId)&&id(s.id)&&int(s.revision,0,2147483647)&&int(v.startIndex,0,999999999),'Invalid fixture identity, revision, or start index.');
 const d=nm(s.depthUm,1,2000000),p=nm(v.pitchUm,500,60000);
 return freeze({schema:FIXTURE,fixtureId:v.fixtureId,sample:{id:s.id,revision:s.revision,depthUm:d/1000},pitchUm:p/1000,startIndex:v.startIndex})
}
const mk=(suffix,depthUm,pitchUm=10,startIndex=7)=>fixture({schema:FIXTURE,fixtureId:'HM325-FIXTURE-'+suffix,sample:{id:'HM-INERT-'+suffix,revision:0,depthUm},pitchUm,startIndex});
export const NOMINAL=mk('030',30),REMAINDER=mk('032',32),THIN=mk('004',4);
const identity=f=>f.sample.id+':'+f.sample.revision;
const makeState=(f,run,seen,runStartSeq=1)=>freeze({fixture:f,run,runStartSeq,custody:'rack',locked:true,hold:false,phaseDeg:0,turns:0,pitchNm:nm(f.pitchUm,500,60000),usedNm:0,remainingNm:nm(f.sample.depthUm,1,2000000),intervals:[],owners:[],seen});
const start=()=>makeState(NOMINAL,1,[[identity(NOMINAL),nm(NOMINAL.sample.depthUm,1,2000000)]]);
export const safeTerminal=s=>s.custody!=='mounted'&&s.locked&&s.phaseDeg===0&&!s.hold;
export function kinematics(phase){assert(int(phase,0,360),'Valid wheel phase required.');return {phaseDeg:phase%360,carriageDropMm:32*(1-Math.cos(phase*Math.PI/180))}}
const noargs=new Set(['MOUNT','UNLOCK','LOCK','RECOVER','HOLD','RESUME']);
function normalize(c){assert(plain(c)&&Object.hasOwn(c,'type')&&Object.hasOwn(Object.getOwnPropertyDescriptor(c,'type'),'value')&&typeof c.type==='string','Typed command required.');
 if(noargs.has(c.type)){assert(keys(c,['type']),'Unexpected command field.');return freeze({type:c.type})}
 if(c.type==='PITCH'){assert(keys(c,['type','pitchUm']),'Pitch command malformed.');return freeze({type:c.type,pitchUm:nm(c.pitchUm,500,60000)/1000})}
 if(c.type==='ADVANCE'){assert(keys(c,['type','degrees'])&&int(c.degrees,1,360),'Choose an integer 1–360 degree motion.');return freeze({type:c.type,degrees:c.degrees})}
 if(c.type==='LOAD'){assert(keys(c,['type','fixture']),'Load command malformed.');return freeze({type:c.type,fixture:fixture(c.fixture)})}
 throw Error('Unknown command. No physical process or material command exists.')
}
function reduce(s,c,sequence){
 if(c.type==='HOLD'){assert(s.custody==='mounted'&&!s.hold,'No mounted active run to hold.');return {...s,hold:true}}
 if(c.type==='RESUME'){assert(s.hold,'No durable hold to clear.');return {...s,hold:false}}
 assert(!s.hold,'Inspect and clear recovery hold first.');
 if(c.type==='LOAD'){assert(safeTerminal(s),'Recover the present inert parent before loading a fixture.');
  const f=c.fixture,k=identity(f),d=nm(f.sample.depthUm,1,2000000),v=s.seen.find(x=>x[0]===k);
  assert(!v||v[1]===d,'Conflicting depth for the same parent identity and revision.');
  return makeState(f,s.run+1,v?s.seen:[...s.seen,[k,d]],sequence)}
 if(c.type==='MOUNT'){assert(s.custody==='rack'&&s.locked&&s.phaseDeg===0,'Mount requires the rack and a locked wheel at home.');return {...s,custody:'mounted',owners:[...s.owners,{sequence,from:'rack',to:'mounted'}]}}
 assert(s.custody==='mounted'||c.type==='PITCH'&&s.custody==='rack','No mounted parent in this run.');
 if(c.type==='UNLOCK'){assert(s.locked&&s.phaseDeg===0,'Unlock at home from locked state.');return {...s,locked:false}}
 if(c.type==='LOCK'){assert(!s.locked&&s.phaseDeg===0,'Lock only at home after completing the current revolution.');return {...s,locked:true}}
 if(c.type==='RECOVER'){assert(s.locked&&s.phaseDeg===0,'Lock the wheel at home before recovery.');return {...s,custody:'recovered',owners:[...s.owners,{sequence,from:'mounted',to:'recovered'}]}}
 if(c.type==='PITCH'){assert(s.locked&&s.phaseDeg===0,'Set teaching pitch at locked home.');const p=nm(c.pitchUm,500,60000);assert(p!==s.pitchNm,'Pitch already selected.');return {...s,pitchNm:p}}
 assert(c.type==='ADVANCE','Unsupported command.');assert(!s.locked,'Wheel locked.');
 const total=s.phaseDeg+c.degrees,complete=total>=360,phase=total%360,needed=s.pitchNm*((complete&&phase>0)?2:1);
 assert(s.remainingNm>=needed,complete&&phase>0&&s.remainingNm>=s.pitchNm?'Finish at home without crossing into an unavailable interval.':'Remaining authored depth is smaller than one complete interval at this pitch.');
 if(!complete)return {...s,phaseDeg:phase};
 const lo=s.usedNm,hi=lo+s.pitchNm,p=s.fixture.sample,index=s.fixture.startIndex+s.turns;
 const record={id:[p.id,'r'+p.revision,s.fixture.fixtureId,'run'+s.run,index,lo+'-'+hi+'nm'].map(encodeURIComponent).join('/'),index,parentId:p.id,parentRevision:p.revision,zMinNm:lo,zMaxNm:hi,centerTwiceNm:lo+hi,pitchNm:s.pitchNm,sequence};
 return {...s,phaseDeg:phase,turns:s.turns+1,usedNm:hi,remainingNm:s.remainingNm-s.pitchNm,intervals:[...s.intervals,record]}
}
const cap=(s,c,n)=>{assert(n<MAX_EVENTS,'Journal hard capacity reached.');
 if(n>=MAX_EVENTS-RESERVE){const recovery=noargs.has(c.type)&&['HOLD','RESUME','LOCK','RECOVER'].includes(c.type)||c.type==='ADVANCE'&&s.phaseDeg!==0&&c.degrees===360-s.phaseDeg;assert(recovery,'Journal reserve: finish at home, lock, then recover only.')}
 // Prevent repeated operator holds from exhausting the minimum terminal tail.
 if(n>=MAX_EVENTS-5){const tail=s.custody==='mounted'?(s.hold?1:0)+(s.phaseDeg?1:0)+(!s.locked?1:0)+1:0;
  assert(c.type!=='HOLD'||MAX_EVENTS-n>=tail+2,'Journal reserve must preserve recovery tail.')}
};
const auth=new WeakSet();
const make=(events,state)=>{const q=freeze({schema:SCHEMA,station:STATION,sourceSha256:SOURCE_SHA,events,state});auth.add(q);return q};
export const fresh=()=>make([],start());
export function step(session,command){try{assert(auth.has(session),'Unrecognized session.');const c=normalize(command),n=session.events.length;
 cap(session.state,c,n);const s=freeze(reduce(session.state,c,n+1)),event=freeze({sequence:n+1,command:c});return {accepted:true,session:make([...session.events,event],s),reason:c.type==='ADVANCE'&&s.phaseDeg!==0?'Partial rotation saved; no interval until a full revolution.':'Saved '+c.type.toLowerCase()+'.'}}
 catch(e){return {accepted:false,session,reason:e.message}}}
export function serialized(session){assert(auth.has(session),'Unrecognized session.');const t=JSON.stringify({schema:SCHEMA,station:STATION,sourceSha256:SOURCE_SHA,events:session.events})+'\n';assert(t.length<=MAX_RAW,'Journal size bound exceeded.');return t}
export function restore(raw){assert(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal size bound exceeded.');const obj=JSON.parse(raw);assert(keys(obj,['schema','station','sourceSha256','events'])&&obj.schema===SCHEMA&&obj.station===STATION&&obj.sourceSha256===SOURCE_SHA&&Array.isArray(obj.events)&&obj.events.length<=MAX_EVENTS,'Journal schema or source mismatch.');let q=fresh();for(const e of obj.events){assert(keys(e,['sequence','command'])&&e.sequence===q.events.length+1,'Invalid event sequence.');const r=step(q,e.command);assert(r.accepted,'Replay refused: '+r.reason);q=r.session}assert(serialized(q)===raw,'Noncanonical journal bytes.');return q}
export function receipt(session){assert(auth.has(session),'Unrecognized session.');const s=session.state;assert(safeTerminal(s)&&s.custody==='recovered'&&s.turns>0,'Recover a locked at-home parent with at least one complete interval before export.');
 return freeze({schema:RECEIPT,equipmentId:STATION,sourceModelSha256:SOURCE_SHA,run:s.run,fixtureId:s.fixture.fixtureId,parent:{...s.fixture.sample},classification:'analytic-inert-geometric-intervals',coordinateFrame:'z=0 declared authored face; +z into authored depth. No material changed.',units:{z:'nm',pitch:'nm',centerTwice:'2 × nm',phase:'deg'},startIndex:s.fixture.startIndex,initialPitchNm:nm(s.fixture.pitchUm,500,60000),finalPitchNm:s.pitchNm,completedTurns:s.turns,depthUsedNm:s.usedNm,remainingNm:s.remainingNm,intervals:s.intervals,custody:s.owners,physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,materialModified:false,sectionCreated:false,tissueProcessed:false,events:session.events.filter(e=>e.sequence>=s.runStartSeq)})}
