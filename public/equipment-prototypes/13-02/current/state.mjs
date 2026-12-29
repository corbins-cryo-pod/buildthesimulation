// Station 13-02: deterministic station state; no microscope-control API, no beam settings.
export const SCHEMA='bts.crossbeam-geometry.v1', PITCH=2;
export const SIZE=Object.freeze([60,40,30]); // x, section advance y, depth z; µm / PITCH
export const MATERIAL=['void','substrate','film A','film B'];
const HOME={yaw:0,tilt:0};
const keys=(obj,expected)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join('|')===expected.slice().sort().join('|');
const equal=(a,b)=>a===b||((a&&b&&typeof a==='object'&&typeof b==='object')&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k])));
const deep=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(deep);Object.freeze(x)}return x};
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const defaultFixture={id:'CB-INERT-008',revision:0,widthMm:8,lengthMm:8,markers:[{id:'ORIGIN',xMm:0,yMm:0,hMm:0},{id:'EDGE',xMm:4,yMm:0,hMm:0},{id:'RAISED',xMm:0,yMm:0,hMm:1}]};
export const FIXTURE=deep(defaultFixture);
export function validateFixture(f){
 if(!keys(f,['id','revision','widthMm','lengthMm','markers'])||typeof f.id!=='string'||!/^[-A-Za-z0-9_:.]{1,64}$/.test(f.id)||!int(f.revision,0,1e6)||!num(f.widthMm,.1,60)||!num(f.lengthMm,.1,60)||!Array.isArray(f.markers)||f.markers.length<1||f.markers.length>128)throw Error('Invalid fixture identity or dimensions.');
 let ids=new Set();for(const m of f.markers){if(!keys(m,['id','xMm','yMm','hMm'])||typeof m.id!=='string'||!/^[-A-Za-z0-9_:.]{1,64}$/.test(m.id)||ids.has(m.id)||!num(m.xMm,-f.widthMm/2,f.widthMm/2)||!num(m.yMm,-f.lengthMm/2,f.lengthMm/2)||!num(m.hMm,0,3))throw Error('Invalid or duplicate fiducial.');ids.add(m.id)}
 return {id:f.id,revision:f.revision,widthMm:f.widthMm,lengthMm:f.lengthMm,markers:f.markers.map(({id,xMm,yMm,hMm})=>({id,xMm,yMm,hMm}))};
}
export const fit=f=>(13-Math.hypot(f.widthMm,f.lengthMm))/2;
export function initial(f=FIXTURE){return deep({fixture:validateFixture(f),drawer:'closed',custody:'rack',mode:'vented',pose:{...HOME},crop:1.5,cropWidth:5,revision:f.revision,cuts:[],captures:[],events:[]})}
export function voxel(x,y,z,cuts=[]){
 if(x<0||x>=60||y<0||y>=40||z<0||z>=30)return 0;
 // Inferred geometric coupon: a 24 µm diameter blind empty via through film, not real process data.
 if((x+.5-30)**2+(y+.5-20)**2<36&&z>=12)return 0;
 if(cuts.some(c=>x>=c.x0&&x<c.x1&&y>=c.y0&&y<c.y1&&z>=c.z0&&z<c.z1))return 0;
 return z<15?1:z<23?2:3;
}
export function inventory(cuts=[]){
 let counts=[0,0,0,0];for(let z=0;z<30;z++)for(let y=0;y<40;y++)for(let x=0;x<60;x++)counts[voxel(x,y,z,cuts)]++;
 return counts;
}
export function section(cuts,y){
 if(!int(y,0,39))throw Error('Section outside grid.');
 return Array.from({length:30},(_,z)=>Array.from({length:60},(_,x)=>voxel(x,y,29-z,cuts)));
}
export function projection(f,p,crop,cropWidth=5){
 const a=p.yaw*Math.PI/180,t=p.tilt*Math.PI/180;
 return f.markers.map(m=>{const u=m.xMm*Math.cos(a)-m.yMm*Math.sin(a), v=(m.xMm*Math.sin(a)+m.yMm*Math.cos(a))*Math.cos(t)-m.hMm*Math.sin(t);return {...m,uMm:u,vMm:v,clipped:Math.abs(u)>cropWidth+1e-12||Math.abs(v)>crop+1e-12}});
}
const isHome=s=>s.pose.yaw===0&&s.pose.tilt===0;
function canonicalAction(a){
 if(!a||typeof a.type!=='string')throw Error('Choose a named action.');
 switch(a.type){
 case 'open':case 'close':case 'load':case 'recover':case 'pump':case 'vent':case 'home':case 'capture':if(!keys(a,['type']))throw Error('Unexpected action fields.');return {type:a.type};
 case 'pose':if(!keys(a,['type','yaw','tilt'])||!num(a.yaw,0,360)||!num(a.tilt,-4,70))throw Error('Pose outside nominal limits.');return {type:a.type,yaw:a.yaw===360?0:a.yaw,tilt:a.tilt};
 case 'crop':if(!keys(a,['type','halfHeight','halfWidth'])||!num(a.halfHeight,.01,50)||!num(a.halfWidth,.01,50))throw Error('Crop out of range.');return {type:a.type,halfHeight:a.halfHeight,halfWidth:a.halfWidth};
 case 'cut':{const {x0,x1,y0,y1,z0,z1}=a;if(!keys(a,['type','x0','x1','y0','y1','z0','z1'])||!int(x0,0,59)||!int(x1,x0+1,60)||!int(y0,0,39)||!int(y1,y0+1,40)||!int(z0,0,29)||!int(z1,z0+1,30))throw Error('Subtraction must be a nonempty in-bounds voxel box.');return {type:a.type,x0,x1,y0,y1,z0,z1}}
 default:throw Error('Unknown station action.');
 }
}
export function reduce(s,raw){
 try{
 const a=canonicalAction(raw), mounted=s.custody==='mounted', closed=s.drawer==='closed';
 let next={};if(s.events.length>=512)throw Error('Session event limit reached; export and start a new session.');
 switch(a.type){
 case 'open':if(!closed||s.mode!=='vented'||!isHome(s))throw Error('Open requires closed drawer, virtual vent and home pose.');next.drawer='open';break;
 case 'close':if(closed)throw Error('Already closed.');next.drawer='closed';break;
 case 'load':if(closed||s.custody!=='rack'||fit(s.fixture)<0)throw Error('Open empty drawer; specimen must fit nominal 13 mm stub.');next.custody='mounted';break;
 case 'recover':if(closed||!mounted||s.mode!=='vented'||!isHome(s))throw Error('Recover at home with open, vented drawer.');next.custody='recovered';break;
 case 'pump':if(!closed||!mounted||s.mode!=='vented')throw Error('Virtual pump requires mounted specimen and closed drawer.');next.mode='virtual-ready';break;
 case 'vent':if(!closed||s.mode!=='virtual-ready')throw Error('Only closed virtual-ready chamber can vent.');next.mode='vented';break;
 case 'home':case 'pose':if(!closed||!mounted)throw Error('Seat mounted specimen before adjusting stage.');next.pose=a.type==='home'?{...HOME}:{yaw:a.yaw,tilt:a.tilt};break;
 case 'crop':next.crop=a.halfHeight;next.cropWidth=a.halfWidth;break;
 case 'capture':if(!mounted||!closed)throw Error('Seat mounted specimen before capture.');if(!s.captures.length&&!isHome(s))throw Error('Capture home projection first.');if(s.captures.some(c=>c.revision===s.revision&&c.pose.yaw===s.pose.yaw&&c.pose.tilt===s.pose.tilt&&c.crop===s.crop&&c.cropWidth===s.cropWidth))throw Error('Identical revision, pose and crop already captured.');next.captures=[...s.captures,{revision:s.revision,pose:s.pose,crop:s.crop,cropWidth:s.cropWidth,markers:projection(s.fixture,s.pose,s.crop,s.cropWidth),counts:inventory(s.cuts)}];break;
 case 'cut':{if(!mounted||!closed||s.mode!=='virtual-ready')throw Error('Seat specimen and enable virtual chamber before geometric subtraction.');if(s.fixture.widthMm<.12||s.fixture.lengthMm<.08)throw Error('The synthetic voxel coupon does not fit this fixture.');if(s.revision>=1e6||s.cuts.length>=64)throw Error('Revision or subtraction limit reached.');const {type,...box}=a;
 const before=inventory(s.cuts),cuts=[...s.cuts,box],after=inventory(cuts);
 if(before[0]===after[0])throw Error('No remaining material in this box.');
 next={cuts,revision:s.revision+1};break;}
 }
 return {ok:true,state:deep({...s,...next,events:[...s.events,a]})};
 }catch(e){return {ok:false,state:s,reason:e.message}}
}
export function receipt(s){return {schema:SCHEMA,station:'13-02',fixture:s.fixture,events:s.events,revision:s.revision,classification:'synthetic geometric subtraction / orthographic projection',materialModified:s.cuts.length>0,physicalCalibration:false,operationsQualified:false,counts:inventory(s.cuts),units:{voxelPitchUm:PITCH,coordinates:'voxel indices',volume:'µm³'},custody:s.custody}}
export function restore(raw){
 if(!raw||raw.schema!==SCHEMA||raw.station!=='13-02'||!Array.isArray(raw.events)||raw.events.length>512)throw Error('Unsupported station session.');
 let s=initial(raw.fixture);for(const a of raw.events){const r=reduce(s,a);if(!r.ok)throw Error('Invalid replay: '+r.reason);s=r.state}
 if(!equal(raw,receipt(s)))throw Error('Receipt integrity mismatch.');
 return s;
}

export function importFixture(raw){
 if(keys(raw,['schema','fixtureId','sample','crop'])||keys(raw,['schema','fixtureId','sample'])){
   if(raw.schema!=='bts.crossbeam-fiducial.v1'||typeof raw.fixtureId!=='string')throw Error('Unrecognized fiducial envelope.');
   const s=initial(raw.sample);if(!Object.hasOwn(raw,'crop'))return s;
   if(!keys(raw.crop,['halfWidthMm','halfHeightMm']))throw Error('Invalid fixture crop.');
   const r=reduce(s,{type:'crop',halfWidth:raw.crop.halfWidthMm,halfHeight:raw.crop.halfHeightMm});if(!r.ok)throw Error(r.reason);return r.state;
 }
 return initial(raw);
}

// One serial successor for every presentation surface. Only committed cuts define continuity.
export function nextSerialAction(s){
 const prev=s.cuts.at(-1);
 if(!prev)throw Error('Commit a first material subtraction before advancing a serial section.');
 if(prev.y1>=SIZE[1])throw Error('No later 4 µm slice within specimen.');
 return {type:'cut',...prev,y0:prev.y1,y1:Math.min(SIZE[1],prev.y1+2)};
}

// Read an import asynchronously; write only with the same exclusive lease, rendering generation,
// immutable current state and exact persisted raw bytes observed before the file read.
export async function importSessionWithAuthority({read,getAuthority,confirm,commit}){
 const check=a=>{if(!a.writer||!a.lease||!a.contextAvailable)throw Error('Read-only or rendering context unavailable.');if(a.state.custody==='mounted')throw Error('Recover current specimen before importing another session.');return a};
 const before=check(getAuthority());
 const fresh=()=>{const now=check(getAuthority());if(now.lease!==before.lease||now.contextEpoch!==before.contextEpoch||now.state!==before.state||now.state.revision!==before.state.revision||now.raw!==before.raw)throw Error('Station changed during import; select the file again.');return now};
 const text=await read();
 fresh();const j=JSON.parse(text),next=j.schema===SCHEMA?restore(j):importFixture(j);
 fresh();if(!confirm())return false;
 fresh();return commit(next);
}
