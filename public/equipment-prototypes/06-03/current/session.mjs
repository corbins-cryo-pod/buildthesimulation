// Detached mask arithmetic, not a printing process or calibrated exposure model.
// No instrument commands, material, cells, chemistry, physical fabrication, or dose.
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const clone=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const canonical=x=>JSON.stringify(Array.isArray(x)?x.map(v=>JSON.parse(canonical(v))):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,JSON.parse(canonical(x[k]))])):x);
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
export const KEY='bts.06-03.inert-mask-traveler.v1',SCHEMA=KEY,VERSION='lx-detached-mask-1',CAP=128,MAX_BYTES=180000;
export const GRID=freeze({width:24,height:14,layers:4,coordinate:'dimensionless sample cells; x is column, y is row',origin:'lower-left teaching index'});
export const FLAGS=freeze({documentaryOnly:true,maskArithmeticOnly:true,calibrated:false,physicalOperation:false,materialResponse:false,biologicalOutcome:false,exposureModel:false});
export const SOURCES=freeze({
 direct:{path:'/equipment/06-03/cellink-lumen-x-gen3.glb',bytes:47892,sha:'366472d666703e547a781ceff8b61fd0a35f90bebaf75b23b2b305de16d89de2'},
 history:{path:'/simulations/crystal-palace/working-models/06-03.glb.gz',bytes:35281,sha:'02701f50d97e251369cb72aec56fc8abae888a20cb98e2bd036ed29c8b0daf17'},
 originalSolver:{path:'/equipment/06-03/solver.mjs',bytes:1041,sha:'a3b96300e556e42ad1deba4be40ee83f76c3c738bb98a5165e25beb0183f9405'},
 manifest:{path:'/equipment/06-03/interactions.json',bytes:1375,sha:'1113b86813dc10c19c0dbf126843c640b4b56fada811b86f2cca61dfd2415bc6'}
});
export const HISTORY_DECODED=freeze({bytes:103048,sha:'866df8126c8aa64ced27834bb41a526d897f9e905762ef9d360653739ff511fa'});
export const DESIGNS=freeze(['staircase','aperture']),FILTERS=freeze(['ideal','neighbor']),THRESHOLDS=freeze([25,50,75]),SPACING=freeze([1,2,3]),CARRIERS=freeze(['TRAY-A','TRAY-B']);
const W=GRID.width,H=GRID.height,N=W*H,at=(x,y)=>y*W+x;
const validXY=(x,y)=>int(x,0,W-1)&&int(y,0,H-1);
function maskRect(a,x0,y0,w,h){for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){need(validXY(x,y),'Fixture outside teaching grid');a[at(x,y)]=1}}
// 3 independently declared stair steps. On each layer two bars progress in
// width (2,3,4) and separation (1,2,3); a separate stair-shaped island is
// offset to show layer identity. Fourth layer is intentionally all dark.
export function mask(design,z){
 need(DESIGNS.includes(design)&&int(z,0,3),'Unknown mask');const a=Array(N).fill(0);if(z===3)return a;
 if(design==='staircase'){
  const w=2+z,gap=1+z;
  maskRect(a,2,3,w,8);maskRect(a,2+w+gap,3,w,8);
  maskRect(a,15,2+z,w,2);maskRect(a,15,4+z,w+2,2);maskRect(a,15,6+z,w+4,2);
 }else{
  maskRect(a,3,2,16,10);
  const hole=2+z;for(let y=4;y<10;y++)for(let x=10-hole;x<=10+hole;x++)a[at(x,y)]=0;
 }
 return a;
}
export function scores(a,filter){
 need(Array.isArray(a)&&a.length===N&&Array.from(a).every(v=>v===0||v===1)&&FILTERS.includes(filter),'Invalid binary mask');
 if(filter==='ideal')return a.map(v=>v*100);
 // Pure integer picture-neighbour operator: weights center=60, axial=10.
 // It has no dose, optics, units, or material interpretation.
 return a.map((v,i)=>{const x=i%W,y=Math.floor(i/W);let s=60*v;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(validXY(x+dx,y+dy))s+=10*a[at(x+dx,y+dy)];return s});
}
export function components(a){
 need(Array.isArray(a)&&a.length===N&&Array.from(a).every(v=>v===0||v===1),'Invalid binary occupancy');
 const seen=new Set(),sizes=[];
 for(let i=0;i<N;i++)if(a[i]&&!seen.has(i)){
  const q=[i];seen.add(i);for(let k=0;k<q.length;k++){const j=q[k],x=j%W,y=Math.floor(j/W);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(validXY(x+dx,y+dy)){const n=at(x+dx,y+dy);if(a[n]&&!seen.has(n)){seen.add(n);q.push(n)}}}sizes.push(q.length);
 }
 return sizes.sort((a,b)=>b-a);
}
function rowGap(a,z){const w=2+z,gap=1+z,left=2,right=2+w+gap;const y=7;
 const leftEdge=Array.from({length:right-left},(_,x)=>left+x).filter(x=>a[at(x,y)]).at(-1);
 const rightEdge=Array.from({length:w+3},(_,x)=>right+x-1).find(x=>a[at(x,y)]);
 // Determine the actual zero run in the declared nominal between-bar interval.
 const cells=Array.from({length:gap},(_,k)=>a[at(left+w+k,y)]);
 return {intendedGapCells:gap,emptyGapCells:cells.filter(v=>v===0).length,separated:cells.every(v=>v===0)&&!!a[at(left+w-1,y)]&&!!a[at(right,y)],leftOccupied:leftEdge??null,rightOccupied:rightEdge??null};
}
export function layer(design,filter,threshold,z){
 need(THRESHOLDS.includes(threshold),'Unknown threshold');const input=mask(design,z),score=scores(input,filter),solid=score.map(v=>v>=threshold?1:0);
 const n=a=>a.reduce((s,v)=>s+v,0),occupied=n(solid),expected=n(input);
 const removed=input.reduce((s,v,i)=>s+(v===1&&solid[i]===0?1:0),0),added=solid.reduce((s,v,i)=>s+(v===1&&input[i]===0?1:0),0);
 return {layer:z+1,input,score,solid,expected,occupied,removed,added,exact:removed===0&&added===0,components:components(solid),linePair:design==='staircase'&&z<3?rowGap(solid,z):null,darkControl:z===3};
}
export function evaluate({design,filter,threshold,spacing},completed=4){
 need(DESIGNS.includes(design)&&FILTERS.includes(filter)&&THRESHOLDS.includes(threshold)&&SPACING.includes(spacing)&&int(completed,0,4),'Invalid teaching plan');
 const all=Array.from({length:4},(_,z)=>layer(design,filter,threshold,z));
 return {flags:FLAGS,grid:GRID,design,filter,threshold,spacing,completed,layers:all,occupiedCommitted:all.slice(0,completed).reduce((n,l)=>n+l.occupied,0),idealMatch:all.every(l=>l.exact),darkEmpty:all[3].occupied===0,depthSamples:completed*spacing};
}
export const initial=()=>({phase:'empty',design:'staircase',filter:'ideal',threshold:50,spacing:1,carrier:'TRAY-A',layer:0,point:'P-01',revision:0,output:null});
export function transition(s,a,p=null){
 need(s&&typeof s==='object','Missing state');const t=clone(s),clean=['empty','released'].includes(s.phase);
 if(a==='point'){need(['P-01','P-02','P-03'].includes(p),'Unknown original desk point');t.point=p}
 else if(a==='design'||a==='filter'||a==='threshold'||a==='spacing'||a==='carrier'){
  need(s.phase==='empty','Edit only empty detached tray');
  const list={design:DESIGNS,filter:FILTERS,threshold:THRESHOLDS,spacing:SPACING,carrier:CARRIERS}[a];
  need(list.includes(p)&&p!==s[a],'Unknown or unchanged teaching option');t[a]=p;
 }else{
  need(p===null,'Unexpected action value');
  if(a==='place'){need(s.phase==='empty','Tray already placed');t.phase='placed';t.layer=0;t.output=null}
  else if(a==='begin'){need(s.phase==='placed','Place a detached tray first');t.phase='reviewing'}
  else if(a==='next'){need(s.phase==='reviewing'&&s.layer<4,'No further layer');t.layer++;if(t.layer===4)t.phase='complete'}
  else if(a==='pause'){need(s.phase==='reviewing','Not reviewing');t.phase='paused'}
  else if(a==='resume'){need(s.phase==='paused','Not paused');t.phase='reviewing'}
  else if(a==='release'){need(s.phase==='complete','Complete four images before release');t.phase='released';t.output={carrier:s.carrier,revision:s.revision+1,completed:4,design:s.design,filter:s.filter,threshold:s.threshold,spacing:s.spacing}}
  else if(a==='recover'){need(!clean,'No staged tray');t.phase='empty';t.layer=0;t.output=null}
  else if(a==='clear'){need(s.phase==='released','Release a completed tray first');t.phase='empty';t.layer=0;t.output=null}
  else throw Error('Unknown detached teaching action');
 }
 t.revision=s.revision+1;return t;
}
const emptyDoc=()=>({schema:SCHEMA,station:'06-03',model:VERSION,events:[]});
export function replay(doc){
 need(exact(doc,['schema','station','model','events'])&&doc.schema===SCHEMA&&doc.station==='06-03'&&doc.model===VERSION&&Array.isArray(doc.events)&&doc.events.length<=CAP,'Invalid detached traveler');
 let s=initial();for(let i=0;i<doc.events.length;i++){const e=doc.events[i];need(exact(e,['seq','action','payload'])&&e.seq===i+1&&typeof e.action==='string','Invalid event record');s=transition(s,e.action,e.payload);need(i+1<CAP||['empty','released'].includes(s.phase),'Recovery slot not reserved')}return s;
}
export function parseRaw(raw){
 if(raw===null)return {doc:emptyDoc(),state:initial()};need(typeof raw==='string'&&raw.length<=MAX_BYTES,'Traveler size limit');
 const doc=JSON.parse(raw),state=replay(doc);need(canonical(doc)===raw,'Traveler is not exact canonical JSON');return {doc,state};
}
export function append(raw,action,payload=null){
 const {doc,state}=parseRaw(raw),next=transition(state,action,payload);
 need(doc.events.length<CAP&& (doc.events.length<CAP-1||['empty','released'].includes(next.phase)),'Journal full; reserve terminal recovery');
 const out=canonical({...doc,events:[...doc.events,{seq:doc.events.length+1,action,payload:clone(payload)}]});parseRaw(out);return out;
}
export const blankRaw=()=>canonical(emptyDoc());
export function report(raw){const {state:s}=parseRaw(raw),r=evaluate(s,s.layer);return {schema:'bts.06-03.detached-mask-report.v1',fixture:'LX-TEACHING-MASKS-01',canonicalInput:raw??blankRaw(),state:s,geometry:r,flags:FLAGS,note:'Unitless picture occupancy and spacing only; no printer, material or physical outcome.'}}
export function decodePortable(bytes){need(bytes instanceof Uint8Array&&bytes.length<=MAX_BYTES,'Portable traveler exceeds limit');const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),round=new TextEncoder().encode(raw);need(round.length===bytes.length&&round.every((v,i)=>v===bytes[i]),'Exact UTF-8 required');parseRaw(raw);return raw}
export function encodeUnits(raw){need(typeof raw==='string','No readable raw');const b=new Uint8Array(raw.length*2),v=new DataView(b.buffer);for(let i=0;i<raw.length;i++)v.setUint16(i*2,raw.charCodeAt(i),true);return b}
// One cooperative Web Locks owner. localStorage is not CAS. All public
// observations and mutations reread exact current bytes; captured trusted
// same-area transitions are sticky even if the present raw returns to A.
export function createAuthority({storage,owns=()=>false,onWithdraw=()=>{}}){
 let loaded=false,dead=false,known=false,raw=null,state=null,ready=false,epoch=0,message='No recovered traveler',recoveryOnly=false;const tokens=new WeakSet();
 function withdraw(reason){if(dead)return;dead=true;known=false;state=null;ready=false;epoch++;message=String(reason);onWithdraw(message)}
 function read(){try{const v=storage.getItem(KEY);need(v===null||typeof v==='string','Storage returned invalid type');return v}catch{withdraw('Storage unavailable; reopen.');return undefined}}
 function verify(){if(!loaded||dead||!known)return false;const v=read();if(dead)return false;if(v!==raw){withdraw('External traveler changed; reopen.');return false}return true}
 function snapshot(){return {raw:known?raw:undefined,known,valid:known&&!!state,ready,epoch,message,recoveryOnly,state:known&&state?clone(state):null,authority:known&&!!state&&ready&&owns()&&!dead,repairable:known&&!state&&ready&&owns()&&!dead}}
 function current(){verify();return snapshot()}
 function same(t){return verify()&&t&&t.epoch===epoch&&t.raw===raw}
 function load(){if(loaded)return current();loaded=true;epoch++;const v=read();if(dead)return snapshot();raw=v;known=true;
  try{state=parseRaw(raw).state;recoveryOnly=['placed','reviewing','paused'].includes(state.phase);message=recoveryOnly?'Interrupted detached tray; recover explicitly.':'Traveler recovered.'}
  catch{state=null;message='Unreadable canonical traveler. Export exact UTF-16 units before repair.'}return current()}
 function graphics(v){if(!dead&&ready!==!!v){ready=!!v;epoch++}return current()}
 function fail(e){withdraw(e?.message??e);return snapshot()}
 function check(repair=false){need(verify()&&owns()&&ready&&(repair?!state:!!state),message||'Read only')}
 function commit(next,repair=false){check(repair);const valid=parseRaw(next).state;try{storage.setItem(KEY,next);const after=read();if(dead)return snapshot();if(after!==next){withdraw('Storage changed during commit; reopen.');return snapshot()}
  raw=next;state=valid;known=true;epoch++;recoveryOnly=false;message='Durable detached traveler.';return current()}catch(e){return fail(e)}}
 function act(a,p=null){try{check();need(!recoveryOnly||a==='recover','Recover interrupted tray before operation');return commit(append(raw,a,p))}catch(e){if(!dead)message=e.message;return current()}}
 function observedStorage({trusted,area,key}){if(!trusted||area!=='local'||(key!==KEY&&key!==null))return snapshot();withdraw('External storage transition observed; reopen.');return snapshot()}
 function token(repair=false){check(repair);if(repair)need(typeof raw==='string','No readable damaged raw');else need(['empty','released'].includes(state.phase),'Recover staged tray first');const t=Object.freeze({epoch,raw,repair});tokens.add(t);return t}
 function accept(t,next){try{need(t&&tokens.has(t),'Unrecognized import token');tokens.delete(t);need(same(t)&&owns()&&ready,'Stale import refused');check(t.repair);need(next!==null&&['empty','released'].includes(parseRaw(next).state.phase),'Only explicitly parked or released travelers can be imported');need(next!==raw,'Identical traveler refused');return commit(next,t.repair)}catch(e){if(!dead)message=e.message;return current()}}
 return {load,current,same,graphics,fail,act,observedStorage,token,accept};
}
