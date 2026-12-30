// Geometric lattice teaching model only. No exposure, resin, optics or device calibration.
export const VERSION='gt2-geometry-1', KEY='bts.equipment.06-01.voxel.v1', LOCK=KEY, CAP=128;
export const GRID=Object.freeze({stepUm:.5,nx:32,ny:32,nz:16,originUm:Object.freeze([-8,-8,0])});
const N=32*32*16, SCHEMA='bts.gt2.geometry-journal.v1', DSchema='bts.gt2.box-volume.v1';
const clone=x=>JSON.parse(JSON.stringify(x));
const ordered=x=>Array.isArray(x)?x.map(ordered):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x;
const canonical=x=>JSON.stringify(ordered(x));
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===[...k].sort().join('|');
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const vec=(v,n,f)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(f);
const idx=(x,y,z)=>x+32*(y+32*z);
const coords=i=>[i%32,Math.floor(i/32)%32,Math.floor(i/1024)];
export const centerUm=(x,y,z)=>[-8+(x+.5)*.5,-8+(y+.5)*.5,(z+.5)*.5];
const box=(min,max)=>({minUm:min,maxUm:max});
export function rods(spacingUm=3){
 if(![1,2,3,4,5].includes(spacingUm))throw Error('Choose center spacing 1–5 µm');
 return {schema:DSchema,id:'parallel-'+spacingUm,boxes:[box([-5,-3,2],[5,-2.5,2.5]),box([-5,-3+spacingUm,2],[5,-2.5+spacingUm,2.5])],transform:{quarterTurns:0,offsetCells:[0,0,0]}};
}
export function scaffold(){
 return {schema:DSchema,id:'scaffold-cross',boxes:[box([-5,-4,1],[5,-3,2]),box([-5,3,1],[5,4,2]),box([-4,-4,1],[-3,4,2]),box([3,-4,1],[4,4,2]),box([-4,-4,2],[-3,-3,5]),box([3,3,2],[4,4,5])],transform:{quarterTurns:0,offsetCells:[0,0,0]}};
}
const validEdge=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b&&v*2===Math.round(v*2);
export function validateDesign(d){
 if(!keys(d,['schema','id','boxes','transform'])||d.schema!==DSchema||typeof d.id!=='string'||!/^[-a-zA-Z0-9_]{1,48}$/.test(d.id)||!Array.isArray(d.boxes)||d.boxes.length<1||d.boxes.length>8)throw Error('Expected bounded box-volume JSON (1–8 axis-aligned cells).');
 if(!keys(d.transform,['quarterTurns','offsetCells'])||!int(d.transform.quarterTurns,0,3)||!vec(d.transform.offsetCells,3,v=>int(v,-2,2)))throw Error('Transform must use exact quarter-turn and ±2 lattice-cell translation.');
 for(const b of d.boxes){
  if(!keys(b,['minUm','maxUm'])||!vec(b.minUm,3,Number.isFinite)||!vec(b.maxUm,3,Number.isFinite)||!b.minUm.every((v,i)=>validEdge(v,i===2?0:-8,8)&&validEdge(b.maxUm[i],i===2?0:-8,8)&&v<b.maxUm[i]))throw Error('Boxes require finite half-micrometre edges, positive extent, inside the nominal grid.');
 }
 return clone(d);
}
export const DEFAULT_KERNEL=Object.freeze({xyRadiusCells:2,zRadiusCells:3,hatchStride:1,sliceStride:1});
export function validateKernel(k){
 if(!keys(k,['xyRadiusCells','zRadiusCells','hatchStride','sliceStride'])||!int(k.xyRadiusCells,1,3)||!int(k.zRadiusCells,1,4)||!int(k.hatchStride,1,2)||!int(k.sliceStride,1,2))throw Error('Invalid synthetic geometry envelope.');
 return clone(k);
}
function transform([x,y,z],t){
 for(let j=0;j<t.quarterTurns;j++) [x,y]=[31-y,x];
 return [x+t.offsetCells[0],y+t.offsetCells[1],z+t.offsetCells[2]];
}
const inside=([x,y,z])=>int(x,0,31)&&int(y,0,31)&&int(z,0,15);
export function compile(design,kernel){
 const d=validateDesign(design),k=validateKernel(kernel), target=new Uint8Array(N), lines=[];
 for(let z=0;z<16;z++)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const u=centerUm(x,y,z);
  if(!d.boxes.some(b=>u.every((v,i)=>v>=b.minUm[i]&&v<b.maxUm[i])))continue;
  const a=transform([x,y,z],d.transform);
  if(!inside(a))throw Error('Transformed design leaves the lattice.');
  target[idx(...a)]=1;
 }
 for(let z=0;z<16;z+=k.sliceStride)for(let y=0;y<32;y+=k.hatchStride){
  const points=[];
  for(let x=0;x<32;x++) if(target[idx(x,y,z)])points.push([x,y,z]);
  if(points.length){if((Math.floor(y/k.hatchStride)+Math.floor(z/k.sliceStride))%2)points.reverse();lines.push(points);}
 }
 if(!lines.length)throw Error('No modeled scan points at this geometric stride.');
 const offsets=[];
 for(let dz=-k.zRadiusCells;dz<=k.zRadiusCells;dz++)for(let dy=-k.xyRadiusCells;dy<=k.xyRadiusCells;dy++)for(let dx=-k.xyRadiusCells;dx<=k.xyRadiusCells;dx++){
  // Integer comparison: exact ellipsoid without arbitrary floating epsilon.
  const a=k.xyRadiusCells**2,b=k.zRadiusCells**2;
  if((dx*dx+dy*dy)*b+dz*dz*a<=a*b)offsets.push([dx,dy,dz]);
 }
 const layers=[...new Set(lines.map(row=>row[0][2]))];
 return {target,lines,offsets,layers,k};
}
export function components(voxels){
 if(!(voxels instanceof Uint8Array)||voxels.length!==N)throw Error('Invalid grid');
 const visited=new Uint8Array(N),out=[];
 for(let i=0;i<N;i++)if(voxels[i]&&!visited[i]){
  const q=[i];visited[i]=1;let sum=[0,0,0];
  for(let j=0;j<q.length;j++){
   const c=coords(q[j]),u=centerUm(...c);sum=sum.map((v,k)=>v+u[k]);
   for(let k=0;k<3;k++)for(const d of [-1,1]){
    const a=[...c];a[k]+=d;if(!inside(a))continue;
    const n=idx(...a);if(voxels[n]&&!visited[n]){visited[n]=1;q.push(n);}
   }
  }
  out.push({count:q.length,centroidUm:sum.map(v=>v/q.length)});
 }
 return out.sort((a,b)=>a.centroidUm[1]-b.centroidUm[1]||a.centroidUm[0]-b.centroidUm[0]);
}
export function simulate(design,kernel,layerCount=Infinity){
 const c=compile(design,kernel),voxels=new Uint8Array(N);let outside=false,paths=0,last=null;
 const chosen=new Set(c.layers.slice(0,layerCount));
 for(const line of c.lines)if(chosen.has(line[0][2]))for(const p of line){
  paths++;last=p;for(const o of c.offsets){
   const a=p.map((v,i)=>v+o[i]);if(inside(a))voxels[idx(...a)]=1;else outside=true;
  }
 }
 const solids=[],targetPoints=[];let missed=0,extra=0;
 for(let i=0;i<N;i++){if(voxels[i])solids.push(coords(i));if(c.target[i])targetPoints.push(coords(i));if(c.target[i]&&!voxels[i])missed++;if(!c.target[i]&&voxels[i])extra++;}
 const comps=components(voxels),separationUm=comps.length===2?Math.hypot(...comps[0].centroidUm.map((v,i)=>v-comps[1].centroidUm[i])):null;
 return {voxels,solids,targetPoints,lines:c.lines,layers:c.layers,paths,last,metrics:{cells:solids.length,volumeUm3:solids.length*.125,componentCount:comps.length,components:comps,separationUm,missedTargetCells:missed,expandedCells:extra,unresolved:comps.length!==components(c.target).length||missed>0||outside,clipped:outside}};
}
export const initial=()=>({phase:'empty',design:rods(),kernel:clone(DEFAULT_KERNEL),layer:0,revision:0,result:null});
export function transition(state,action,payload=null){
 const s=clone(state), require=(v,m)=>{if(!v)throw Error(m)};
 if(action==='design'||action==='kernel'){
  require(s.phase==='empty','Remove the virtual carrier before editing geometry.');
  if(action==='design')s.design=validateDesign(payload);else s.kernel=validateKernel(payload);
  compile(s.design,s.kernel);s.result=null;s.layer=0;return s;
 }
 require(payload===null,'Unexpected event payload');
 switch(action){
 case 'mount':require(s.phase==='empty','Carrier already present.');compile(s.design,s.kernel);s.phase='mounted';s.layer=0;s.result=null;break;
 case 'begin':require(s.phase==='mounted','Place the carrier first.');s.phase='writing';break;
 case 'step':{
  require(s.phase==='writing','No active geometric path.');const c=compile(s.design,s.kernel);s.layer++;
  require(s.layer<=c.layers.length,'Unexpected layer');
  if(s.layer===c.layers.length){s.phase='complete';s.revision++;s.result=simulate(s.design,s.kernel,s.layer).metrics;}
  break;
 }
 case 'hold':require(s.phase==='writing','Only an active path can stop.');s.phase='held';break;
 case 'recover':require(s.phase!=='empty','No carrier to recover.');s.phase='empty';s.layer=0;s.result=null;break;
 case 'eject':require(s.phase==='mounted'||s.phase==='complete','Stop or complete the active path first.');s.phase='empty';s.layer=0;break;
 default:throw Error('Unknown action');
 }
 return s;
}
const emptyDoc=()=>({schema:SCHEMA,station:'06-01',model:VERSION,events:[]});
export function replay(doc){
 if(!keys(doc,['schema','station','model','events'])||doc.schema!==SCHEMA||doc.station!=='06-01'||doc.model!==VERSION||!Array.isArray(doc.events)||doc.events.length>CAP)throw Error('Invalid GT2 geometry traveler');
 let state=initial();
 for(let i=0;i<doc.events.length;i++){
  const e=doc.events[i];if(!keys(e,['seq','action','payload'])||e.seq!==i+1||typeof e.action!=='string')throw Error('Invalid event record');
  state=transition(state,e.action,e.payload);
  if(i+1>=CAP&&state.phase!=='empty')throw Error('Recovery slot not reserved');
 }
 return state;
}
export function parseRaw(raw){
 if(raw===null)return {doc:emptyDoc(),state:initial()};
 if(typeof raw!=='string'||raw.length>180000)throw Error('Traveler byte limit exceeded');
 const doc=JSON.parse(raw),state=replay(doc);
 if(canonical(doc)!==raw)throw Error('Traveler is not canonical exact JSON');return {doc,state};
}
export function append(raw,action,payload=null){
 const {doc,state}=parseRaw(raw),next=transition(state,action,payload);
 if(doc.events.length>=CAP||doc.events.length===CAP-1&&next.phase!=='empty')throw Error('Journal full; reserve one terminal recovery event.');
 const out=canonical({...doc,events:[...doc.events,{seq:doc.events.length+1,action,payload:clone(payload)}]});
 parseRaw(out);return out;
}
// One cooperative Web Locks owner. A noncooperative localStorage writer is not
// atomic CAS: reread before/after writes and before every public observation.
export function createAuthority({storage,owns=()=>false,onWithdraw=()=>{}}){
 let raw=null,known=false,valid=false,ready=false,epoch=0,recoveryOnly=false,loaded=false,blocked=false,nativeLossSeen=false,graphicsRetired=false,nativeLossEligible=false,cached=null,message='No active writer';
 function withdraw(reason){
  if(blocked)return;blocked=true;known=false;valid=false;ready=false;cached=null;epoch++;message=String(reason);
  // Synchronous UI withdrawal and lease retirement occur before any getter returns.
  onWithdraw(message);
 }
 function read(){try{const v=storage.getItem(KEY);if(v!==null&&typeof v!=='string')throw Error('Invalid storage value');return v;}catch{withdraw('Storage read unavailable; reopen to inspect.');return undefined;}}
 function verify(){
  if(!loaded||blocked||!known)return false;const v=read();
  if(blocked)return false;
  if(v!==raw){withdraw('External data changed; reopen to inspect.');return false;}
  return true;
 }
 function snapshot(){
  return {raw:known?raw:undefined,rawKnown:known,status:known?(valid?'valid':'corrupt'):'unknown',state:known&&valid?clone(cached):null,valid,ready,epoch,recoveryOnly,message,authority:known&&valid&&ready&&owns()&&!blocked,repairable:known&&!valid&&ready&&owns()&&!blocked};
 }
 function current(){verify();return snapshot();}
 function same(t){return verify()&&t&&t.epoch===epoch&&t.raw===raw;}
 function load(){
  if(loaded)return current();loaded=true;epoch++;
  const v=read();if(blocked)return snapshot();raw=v;known=true;
  try{cached=parseRaw(raw).state;valid=true;recoveryOnly=['writing','held'].includes(cached.phase);message=recoveryOnly?'Interrupted traveler; explicit recovery required':'Geometry traveler read.';}
  catch(e){valid=false;cached=null;message='Readable corrupt traveler: '+e.message;}
  return current();
 }
 function graphics(value){if(!blocked&&!(value&&graphicsRetired)&&ready!==!!value){ready=!!value;epoch++;}return current();}
 function quarantine(){if(!graphicsRetired){nativeLossEligible=ready&&known&&valid&&!recoveryOnly&&cached?.phase==='writing'&&owns();graphicsRetired=true;}return graphics(false);}
 function fail(e){withdraw(e.message||String(e));return snapshot();}
 function check({allowCorrupt=false,allowLost=false}={}){
  if(!verify()||!owns()||(!ready&&!allowLost)||(!valid&&!allowCorrupt))throw Error(message||'Read only');
 }
 function commit(next,options){
  check(options);
  // Revalidate next before an actual write. No stale cached projection survives a failed readback.
  const nextState=parseRaw(next).state;
  try{storage.setItem(KEY,next);const actual=read();if(blocked)return snapshot();if(actual!==next){withdraw('Storage changed during commit; reopen to inspect.');return snapshot();}
   raw=next;known=true;valid=true;cached=nextState;epoch++;recoveryOnly=cached.phase==='held';message='Durable local geometry traveler';return current();
  }catch(e){return fail(e);}
 }
 function act(a,p=null){try{check();if(recoveryOnly&&a!=='recover')throw Error('Interrupted traveler: recover before operating.');return commit(append(raw,a,p));}catch(e){if(!blocked)message=e.message;return current();}}
 function observedDrift(){return current();}
 // A queued trusted StorageEvent captures the transition, not just today's value.
 // The DOM boundary supplies the exact bound storage area and captured payload.
 function observedStorage({key,newValue,storageArea}){
  if(storageArea!==storage||(key!==KEY&&key!==null))return snapshot();
  if(key===null){withdraw('External storage clear observed; reopen to inspect.');return snapshot();}
  if(known&&!blocked&&newValue!==raw){withdraw('External data transition observed; reopen to inspect.');return snapshot();}
  return current();
 }
 // pre-event actual GL is quarantined by graphics(false) with no journal write.
 // Only confirmed trusted same-canvas native context loss may attempt a hold.
 function lost(evidence){
  if(!evidence?.trusted||!evidence.sameCanvas||!evidence.actualLost||nativeLossSeen)return current();
  nativeLossSeen=true;quarantine();
  if(nativeLossEligible&&verify()&&owns()&&valid&&cached.phase==='writing'){
   try{commit(append(raw,'hold'),{allowLost:true});}catch(e){if(!blocked)message=e.message;}
  }
  if(!blocked&&valid)recoveryOnly=['writing','held'].includes(cached.phase);
  return current();
 }
 function token(repair=false){
  check({allowCorrupt:repair});
  if(repair){if(valid||typeof raw!=='string')throw Error('Repair requires readable corrupt data.');}
  else if(cached.phase!=='empty')throw Error('Recover or eject before importing.');
  return Object.freeze({epoch,raw,repair});
 }
 function acceptImport(t,next){
  try{
   if(!same(t)||!owns()||!ready)throw Error('Stale import refused');
   check({allowCorrupt:t.repair});
   const parsed=parseRaw(next);if(next===null||parsed.state.phase!=='empty')throw Error('Only explicitly parked empty travelers may be imported.');
   if(t.repair&&valid)throw Error('Not corrupt');
   return commit(next,{allowCorrupt:t.repair});
  }catch(e){if(!blocked)message=e.message;return current();}
 }
 return {load,current,same,graphics,quarantine,lost,act,token,acceptImport,observedDrift,observedStorage,fail};
}
export const blankRaw=()=>canonical(emptyDoc());
// localStorage holds JS UTF-16 code units, not UTF-8 bytes. Preserve them all,
// including isolated surrogates, carriage returns and embedded NUL, without BOM.
export function encodeRawUTF16LE(raw){
 if(typeof raw!=='string')throw Error('No readable raw data');
 const b=new Uint8Array(raw.length*2),v=new DataView(b.buffer);
 for(let i=0;i<raw.length;i++)v.setUint16(i*2,raw.charCodeAt(i),true);return b;
}
export function decodeRawUTF16LE(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length%2||bytes.length>360000)throw Error('Invalid UTF-16LE journal length');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),chunks=[];
 for(let i=0;i<bytes.length;i+=8192){const c=[];for(let j=i;j<Math.min(i+8192,bytes.length);j+=2)c.push(v.getUint16(j,true));chunks.push(String.fromCharCode(...c));}
 return chunks.join('');
}
