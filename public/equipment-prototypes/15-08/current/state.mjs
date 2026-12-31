// Iconeus One: independent lower-cart geometry and detached authored Doppler arithmetic.
// No machine, ultrasound acquisition, tissue, biological or measured inference.
export const STATION='15-08',HTML_SHA='24b296d92990a2022946e4f46f26f1f01c691456ed1275ad8aac2f3903085f38',SOURCE_SHA='3a72e75b61240c236d04ec715765858a5dd686773e924c59b18d9fa2049cdece';
export const SCHEMA='bts.iconeus-cold-study.v2',ROUTE='bts.iconeus-cart-route.v1',PD='bts.iconeus-authored-doppler.v1',MAX_RAW=2000000,MAX_EVENTS=2048,RESERVE=12;
export function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const keys=(o,a)=>plain(o)&&Reflect.ownKeys(o).length===a.length&&a.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
const dense=a=>Array.isArray(a)&&Reflect.ownKeys(a).length===a.length+1&&Array.from({length:a.length},(_,i)=>Object.getOwnPropertyDescriptor(a,String(i))).every(d=>d&&Object.hasOwn(d,'value'));
const num=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(x);
const nz=x=>x===0?0:x, assert=(c,m)=>{if(!c)throw Error(m)};
const parsed=(v,n=64000)=>{if(typeof v==='string'){assert(v.length<=n,'Input exceeds bounded size.');return JSON.parse(v)}return v};
const round=x=>nz(Math.round(x*1e9)/1e9);
export function route(v){
 v=parsed(v,24000);assert(keys(v,['schema','provenance','routeId','revision','corridorWidthMm','footprint','lateralOffsetMm','poses'])&&v.schema===ROUTE&&v.provenance==='authored-synthetic','Only the exact authored-synthetic cart-route v1 schema is supported.');
 assert(id(v.routeId)&&int(v.revision,0,2147483647),'Invalid route identity.');
 // Bounded display domain of this current teaching scene, not a machine specification.
 assert(v.corridorWidthMm===null||num(v.corridorWidthMm,1,6000),'Wall width must be 1–6000 mm or null (unknown).');
 assert(keys(v.footprint,['widthMm','lengthMm'])&&num(v.footprint.widthMm,1,3000)&&num(v.footprint.lengthMm,1,3000),'Authored footprint must be 1–3000 mm in each axis.');
 assert(num(v.lateralOffsetMm,-2000,2000),'Fixed authored lateral offset must be within ±2000 mm.');
 assert(dense(v.poses)&&v.poses.length>=2&&v.poses.length<=32,'Supply 2–32 pose knots.');
 let last=-1;const poses=v.poses.map(p=>{assert(keys(p,['tick','longitudinalMm','yawDeg'])&&int(p.tick,0,1000000)&&p.tick>last&&num(p.longitudinalMm,-6000,6000)&&num(p.yawDeg,-720,720),'Invalid or unordered pose knot; bounded ±6000 mm, ±720° unwrapped yaw.');last=p.tick;return {tick:nz(p.tick),longitudinalMm:nz(p.longitudinalMm),yawDeg:nz(p.yawDeg)}});
 return freeze({schema:ROUTE,provenance:'authored-synthetic',routeId:v.routeId,revision:v.revision,corridorWidthMm:v.corridorWidthMm,footprint:{widthMm:v.footprint.widthMm,lengthMm:v.footprint.lengthMm},lateralOffsetMm:nz(v.lateralOffsetMm),poses});
}
const mk=(suffix,revision,width,offset=0,deg=90)=>route({schema:ROUTE,provenance:'authored-synthetic',routeId:'CART-15-08-'+suffix,revision,corridorWidthMm:width,footprint:{widthMm:810,lengthMm:974},lateralOffsetMm:offset,poses:[{tick:0,longitudinalMm:-600,yawDeg:0},{tick:90,longitudinalMm:600,yawDeg:deg}]});
export const ROUTES=freeze({nominal:mk('01',1,1100),narrow:mk('NARROW',2,850),grazing:mk('GRAZE',3,Math.hypot(810,974)),offset:mk('OFFSET',4,1100,100),unknown:mk('UNKNOWN',5,null),wide:mk('WIDE',6,1400),reverse:mk('REVERSE',7,1400,0,-180)});
const lerp=(a,b,u)=>({tick:a.tick+(b.tick-a.tick)*u,longitudinalMm:a.longitudinalMm+(b.longitudinalMm-a.longitudinalMm)*u,yawDeg:a.yawDeg+(b.yawDeg-a.yawDeg)*u});
export function poseAt(r,tick){
 assert(num(tick,r.poses[0].tick,r.poses.at(-1).tick),'Tick outside authored route.');
 for(let i=1;i<r.poses.length;i++){const a=r.poses[i-1],b=r.poses[i];if(tick===a.tick)return a;if(tick===b.tick)return b;if(tick<b.tick)return {...lerp(a,b,(tick-a.tick)/(b.tick-a.tick)),tick}}
 throw Error('Tick outside route.');
}
const D=Math.PI/180, trig=d=>{switch((d%360+360)%360){case 0:return [1,0];case 90:return[0,1];case 180:return[-1,0];case 270:return[0,-1]}return [Math.cos(d*D),Math.sin(d*D)]};
const margin=x=>Math.abs(x)<=1e-8?0:round(x),status=(l,r)=>l===null||r===null?'unresolved':Math.min(l,r)<0?'overlap':Math.min(l,r)>0?'clear':'grazing';
export function observation(r,p){
 const {widthMm:w,lengthMm:l}=r.footprint,[c,s]=trig(p.yawDeg),x=r.lateralOffsetMm,z=p.longitudinalMm,projectedWidthMm=Math.abs(c)*w+Math.abs(s)*l;
 const total=r.corridorWidthMm===null?null:r.corridorWidthMm-projectedWidthMm,left=total===null?null:margin(total/2+x),right=total===null?null:margin(total/2-x);
 return freeze({tick:round(p.tick),yawDeg:round(p.yawDeg),longitudinalMm:round(z),lateralOffsetMm:x,cornersMm:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[round(x+c*a*w/2+s*b*l/2),round(z-s*a*w/2+c*b*l/2)]),projectedWidthMm:round(projectedWidthMm),totalMarginMm:total===null?null:margin(total),leftMarginMm:left,rightMarginMm:right,status:status(left,right)});
}
export function sweep(r){
 const points=[],alpha=Math.atan2(r.footprint.lengthMm,r.footprint.widthMm)/D;
 for(let i=1;i<r.poses.length;i++){const a=r.poses[i-1],b=r.poses[i];points.push(a);if(a.yawDeg===b.yawDeg)continue;
  const lo=Math.min(a.yawDeg,b.yawDeg),hi=Math.max(a.yawDeg,b.yawDeg),set=new Set();
  for(const [origin,period] of [[0,90],[alpha,180],[-alpha,180]])for(let k=Math.ceil((lo-origin)/period);k<=Math.floor((hi-origin)/period);k++){const y=origin+k*period;if(y>lo&&y<hi)set.add(y)}
  points.push(...Array.from(set,yawDeg=>({...lerp(a,b,(yawDeg-a.yawDeg)/(b.yawDeg-a.yawDeg)),yawDeg})).sort((x,y)=>x.tick-y.tick));
 }
 points.push(r.poses.at(-1));const criticalSamples=points.map(p=>observation(r,p));
 const pick=key=>{if(r.corridorWidthMm===null)return null;let best=criticalSamples[0];for(const p of criticalSamples)if(p[key]<best[key]-1e-8)best=p;return {marginMm:best[key],tick:best.tick,yawDeg:best.yawDeg}};
 const minimum={total:pick('totalMarginMm'),left:pick('leftMarginMm'),right:pick('rightMarginMm')};
 return freeze({schema:'bts.iconeus-cart-clearance.v1',deviceId:STATION,provenance:'simulated-geometry-of-authored-synthetic-cart-route',source:r,routeId:r.routeId,revision:r.revision,method:'parallel-wall-rectangular-sweep-v1; endpoints, interior extrema, cardinal cusps; 1e-8 mm zero tolerance',timeline:r.poses.map(p=>observation(r,p)),criticalSamples,minimum,status:status(minimum.left?.marginMm??null,minimum.right?.marginMm??null)});
}
// Deterministic visual wheel witness: integrated fixed 32 chord substeps per authored knot.
// Analytic tangent for swivel. Not no-slip rolling physics or measured caster geometry.
const foot=(p,x,z)=>{const[c,s]=trig(p.yawDeg);return [c*x+s*z,p.longitudinalMm/1000-s*x+c*z]};
export function casterWitness(r,tick,x,z,radius=.043){
 let distance=0,dir=0,current=poseAt(r,tick);
 for(let i=1;i<r.poses.length;i++){const a=r.poses[i-1],b=r.poses[i];if(tick<=a.tick)break;
  const end=Math.min(1,(tick-a.tick)/(b.tick-a.tick));let prev=foot(a,x,z);
  for(let j=1;j<=32;j++){const u=Math.min(end,j/32),p=lerp(a,b,u),q=foot(p,x,z);distance+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;if(u===end)break;}
  const d=(b.yawDeg-a.yawDeg)*D,[c,s]=trig(current.yawDeg),dx=(-s*x+c*z)*d,dz=(b.longitudinalMm-a.longitudinalMm)/1000+(-c*x-s*z)*d;
  if(Math.hypot(dx,dz)>1e-12)dir=Math.atan2(dx,dz)-current.yawDeg*D;
  if(tick<=b.tick)break;
 }
 return {rollRad:distance/radius,swivelRad:dir};
}
export function sourceStack(v){
 v=parsed(v);assert(keys(v,['schema','provenance','id','revision','shape','baselineMs','eventMs','roiA','roiB','frames'])&&v.schema===PD&&v.provenance==='authored-synthetic'&&id(v.id)&&int(v.revision,0,2147483647),'Exact authored synthetic Doppler schema required.');
 const sh=v.shape;assert(dense(sh)&&sh.length===2&&int(sh[0],1,8)&&int(sh[1],1,8),'Grid bound 1–8 × 1–8 pixels.');const n=sh[0]*sh[1];
 const roi=(q)=>{assert(dense(q)&&q.length>0&&q.length<=n&&q.every(x=>int(x,0,n-1))&&new Set(q).size===q.length,'ROI must have unique pixel indices.');return [...q].sort((a,b)=>a-b)};
 const A=roi(v.roiA),B=roi(v.roiB);assert(A.every(x=>!B.includes(x)),'ROI masks overlap.');
 assert(dense(v.baselineMs)&&v.baselineMs.length===2&&v.baselineMs.every(x=>int(x,0,1000000))&&v.baselineMs[0]<=v.baselineMs[1]&&int(v.eventMs,0,1000000)&&v.eventMs>v.baselineMs[1],'Baseline window must precede experiment event.');
 assert(dense(v.frames)&&v.frames.length>=2&&v.frames.length<=24,'Supply 2–24 authored frames.');let last=-1;
 const frames=v.frames.map(f=>{assert(keys(f,['timeMs','power'])&&int(f.timeMs,0,1000000)&&f.timeMs>last&&dense(f.power)&&f.power.length===n&&f.power.every(x=>x===null||int(x,0,1000000)),'Invalid frame, ordered time or nonnegative authored integer power.');last=f.timeMs;return {timeMs:f.timeMs,power:[...f.power]}});
 assert(frames.some(f=>f.timeMs>=v.baselineMs[0]&&f.timeMs<=v.baselineMs[1])&&frames.some(f=>f.timeMs>=v.eventMs),'Provide frames in baseline window and at/after event.');
 return freeze({schema:PD,provenance:'authored-synthetic',id:v.id,revision:v.revision,shape:[...sh],baselineMs:[...v.baselineMs],eventMs:v.eventMs,roiA:A,roiB:B,frames});
}
export const PHANTOM=sourceStack({schema:PD,provenance:'authored-synthetic',id:'POWER-PHANTOM-15-08',revision:1,shape:[4,2],baselineMs:[0,1000],eventMs:2000,roiA:[0,1],roiB:[2,3],frames:[
 {timeMs:0,power:[100,100,100,100,0,null,80,90]},{timeMs:1000,power:[100,100,100,100,0,null,80,90]},{timeMs:2000,power:[110,110,100,100,20,10,76,99]},{timeMs:3000,power:[115,115,100,100,20,10,76,81]},{timeMs:4000,power:[100,100,100,100,20,10,null,90]}]});
export function analyzeStack(f){
 const n=f.shape[0]*f.shape[1],baseFrames=f.frames.filter(p=>p.timeMs>=f.baselineMs[0]&&p.timeMs<=f.baselineMs[1]),sums=Array.from({length:n},(_,i)=>baseFrames.every(p=>p.power[i]!==null)?baseFrames.reduce((a,p)=>a+p.power[i],0):null);
 const roi=(map,ids)=>{const valid=ids.map(i=>map[i]).filter(x=>x!==null);return {meanPercent:valid.length?round(valid.reduce((a,b)=>a+b,0)/valid.length):null,supported:valid.length,total:ids.length}};
 const frames=f.frames.map(p=>{const map=p.power.map((v,i)=>v===null||!sums[i]?null:round(100*(v*baseFrames.length-sums[i])/sums[i]));return {timeMs:p.timeMs,eventOffsetMs:p.timeMs-f.eventMs,mapPercent:map,roiA:roi(map,f.roiA),roiB:roi(map,f.roiB)}});
 return freeze({schema:'bts.iconeus-authored-doppler-receipt.v1',source:f,method:'100 * (power−mean valid baseline)/mean baseline per pixel; all baseline samples required; zero or missing baseline/current => null; ROI mean of supported pixel percentages',baselineSampleCount:baseFrames.length,baselineMean:sums.map(x=>x===null?null:round(x/baseFrames.length)),frames,physical:false,measured:false,calibrated:false,acquisitionCreated:false,neuralActivityMeasured:false,biologicalInferenceValidated:false,materialRevisionChanged:false,operationQualified:false});
}
const identity=(f,k)=>k==='route'?f.routeId+':'+f.revision:f.id+':'+f.revision;
const initial=()=>({route:ROUTES.nominal,tick:0,routeEpoch:1,hold:false,checked:null,stack:PHANTOM,frame:0,pdEpoch:1,analysis:null,seenRoutes:[[identity(ROUTES.nominal,'route'),JSON.stringify(ROUTES.nominal)]],seenStacks:[[identity(PHANTOM,'stack'),JSON.stringify(PHANTOM)]]});
export const safeTerminal=s=>!s.hold&&s.tick===s.route.poses[0].tick;
const simple=new Set(['HOME','STEP','TURN','CHECK','HOLD','RESUME','ANALYZE','PD_NEXT','PD_PREV']);
function command(c){assert(plain(c)&&Object.hasOwn(Object.getOwnPropertyDescriptor(c,'type')??{},'value')&&typeof c.type==='string','Typed command required.');
 if(simple.has(c.type)){assert(keys(c,['type']),'Unexpected command field.');return {type:c.type}}
 if(c.type==='SEEK'){assert(keys(c,['type','tick'])&&num(c.tick,0,1000000),'Finite authored tick required.');return {type:c.type,tick:nz(c.tick)}}
 if(c.type==='LOAD'){assert(keys(c,['type','route']),'Typed route required.');return {type:c.type,route:route(c.route)}}
 if(c.type==='LOAD_PD'){assert(keys(c,['type','stack']),'Typed stack required.');return {type:c.type,stack:sourceStack(c.stack)}}
 throw Error('Unknown command. No machine/acquisition command exists.');
}
const remember=(list,f,k)=>{const key=identity(f,k),bytes=JSON.stringify(f),old=list.find(v=>v[0]===key);assert(!old||old[1]===bytes,'Conflicting source data for identical identity/revision.');return old?list:[...list,[key,bytes]]};
function reduce(s,c,sequence){
 const start=s.route.poses[0].tick,end=s.route.poses.at(-1).tick;
 if(c.type==='HOLD'){assert(s.tick!==start&&!s.hold,'No displaced cart to hold.');return {...s,hold:true}}
 if(c.type==='RESUME'){assert(s.hold,'No durable hold to clear.');return {...s,hold:false}}
 assert(!s.hold,'Inspect and clear durable hold first.');
 if(c.type==='LOAD'){assert(safeTerminal(s),'Return the current cart to route start before loading a route.');return {...s,route:c.route,tick:c.route.poses[0].tick,routeEpoch:s.routeEpoch+1,checked:null,seenRoutes:remember(s.seenRoutes,c.route,'route')}}
 if(c.type==='LOAD_PD'){assert(safeTerminal(s),'Return cart to route start before replacing detached input.');return {...s,stack:c.stack,frame:0,pdEpoch:s.pdEpoch+1,analysis:null,seenStacks:remember(s.seenStacks,c.stack,'stack')}}
 if(c.type==='CHECK')return {...s,checked:{sequence,result:sweep(s.route)}};
 if(c.type==='ANALYZE')return {...s,analysis:{sequence,result:analyzeStack(s.stack)}};
 if(c.type==='PD_NEXT'||c.type==='PD_PREV'){const f=s.frame+(c.type==='PD_NEXT'?1:-1);assert(int(f,0,s.stack.frames.length-1),'Already at authored frame endpoint.');return {...s,frame:f}}
 const tick=c.type==='HOME'?start:c.type==='STEP'?Math.min(end,s.tick+(end-start)/6):c.type==='TURN'?end:c.type==='SEEK'?c.tick:NaN;poseAt(s.route,tick);assert(tick!==s.tick,'Already at chosen pose.');return {...s,tick};
}
const auth=new WeakSet();
const make=(events,state)=>{const q=freeze({schema:SCHEMA,station:STATION,sourceSha256:SOURCE_SHA,events,state});auth.add(q);return q};
export const fresh=()=>make([],initial());
export function step(s,c){try{assert(auth.has(s),'Unrecognized session.');const a=freeze(command(c)),n=s.events.length;assert(n<MAX_EVENTS,'Journal hard capacity reached.');
 if(n>=MAX_EVENTS-RESERVE)assert(['HOLD','RESUME','HOME'].includes(a.type),'Journal reserve permits return home only.');
 if(n>=MAX_EVENTS-3)assert(a.type!=='HOLD'||MAX_EVENTS-n>=3,'Reserved recovery tail required.');
 const next=freeze(reduce(s.state,a,n+1)),e=freeze({sequence:n+1,command:a}),q=make([...s.events,e],next);const bytes=serialized(q);if(!['HOLD','RESUME','HOME'].includes(a.type))assert(bytes.length<=MAX_RAW-600,'Journal byte reserve permits recovery only.');return {accepted:true,session:q,reason:'Saved '+a.type.toLowerCase()+'.'};
 }catch(e){return {accepted:false,session:s,reason:e.message}}}
export function serialized(s){assert(auth.has(s),'Unrecognized session.');const t=JSON.stringify({schema:SCHEMA,station:STATION,sourceSha256:SOURCE_SHA,events:s.events})+'\n';assert(t.length<=MAX_RAW,'Journal size bound exceeded.');return t}
export function restore(raw){assert(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal bound exceeded.');const obj=JSON.parse(raw);assert(keys(obj,['schema','station','sourceSha256','events'])&&obj.schema===SCHEMA&&obj.station===STATION&&obj.sourceSha256===SOURCE_SHA&&dense(obj.events)&&obj.events.length<=MAX_EVENTS,'Journal schema/source mismatch.');let q=fresh();for(const e of obj.events){assert(keys(e,['sequence','command'])&&e.sequence===q.events.length+1,'Invalid sequence.');const r=step(q,e.command);assert(r.accepted,'Replay refused: '+r.reason);q=r.session}assert(serialized(q)===raw,'Noncanonical journal bytes.');return q}
export function routeReceipt(s){assert(auth.has(s)&&s.state.checked&&!s.state.hold,'Check current route and clear hold before export.');return freeze({...s.state.checked.result,schema:'bts.iconeus-cart-clearance-observation.v2',sourceSchema:'bts.iconeus-cart-clearance.v1',sourceModelSha256:SOURCE_SHA,routeEpoch:s.state.routeEpoch,checkedSequence:s.state.checked.sequence,physical:false,measured:false,calibrated:false,operationQualified:false,collisionValidated:false,materialRevisionChanged:false})}
export function pdReceipt(s){assert(auth.has(s)&&s.state.analysis&&!s.state.hold,'Analyze current source and clear hold before export.');return freeze({...s.state.analysis.result,sourceModelSha256:SOURCE_SHA,analysisSequence:s.state.analysis.sequence,sourceEpoch:s.state.pdEpoch})}
