// Current Summit exact-source geometry and dry journal oracle. No hardware/measurement claim.
import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import * as M from '../../../public/equipment-prototypes/05-07/current/solver.mjs';
import{T,makeGeometry,makeCoupon,sourcePose,applyPhysicalPose,ENHANCED_VIEWS,firstVisibleHit,visible,sourceImageBytes,couponTransferPath}from'../../../public/equipment-prototypes/05-07/current/rig.mjs';
import{addPhysicalDetail,DETAIL_ACTIONS,driveCommand,MODEL,drawerPath}from'../../../public/equipment-prototypes/05-07/current/physical-detail.mjs';
import{SOURCE,makeStation,recoveryPlan}from'../../../public/equipment-prototypes/05-07/current/state.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),need=(x,m)=>{if(!x)throw Error(m)},ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),vec=o=>o.toArray();
const P='public/equipment/05-07/',Q='public/equipment-prototypes/05-07/current/',files={model:P+'summit-11000b.glb',solver:Q+'solver.mjs',manifest:P+'xr-manifest.json',coupon:P+'coupon-example.json',acceptance:P+'acceptance.json',contract:P+'contract.schema.json',contact:P+'contact-example.json',csv:P+'contact-example.csv',open:P+'open-example.json',setup:P+'keithley-setup.json',waveform:P+'settled-volts.json',verification:P+'verification.json',installed:'public/simulations/crystal-palace/working-models/05-07.glb.gz'};
const raw=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,readFileSync(p)]));raw.decoded=gunzipSync(raw.installed);
for(const [k,b]of Object.entries(raw))need(sha(b)===SOURCE[k],'exact source original immutable byte identity '+k);
const source=Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,{path:files[k]??null,bytes:b.length,sha256:sha(b)}]));
const fixture=JSON.parse(raw.coupon),j=k=>JSON.parse(raw[k]),machine=makeStation(M,fixture,j('setup'),j('contact'),j('open'),j('waveform'));
const imageBytes=sourceImageBytes(ab(raw.model)),embedded=imageBytes.map((v,index)=>{const b=Buffer.from(v);need(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'exact direct source PNG signature');return{asset:'model',index,bytes:b.length,sha256:sha(b),base64:b.toString('base64'),mime:'image/png',width:b.readUInt32BE(16),height:b.readUInt32BE(20)}});need(embedded.length===2&&embedded[0].sha256!==embedded[1].sha256,'two distinct immutable current source PNGs');
const textures=embedded.map(e=>{const t=new T.Texture({width:e.width,height:e.height});t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.userData.sourceImage=e.index;return t});
const orig=makeGeometry(ab(raw.model),textures),g=makeGeometry(ab(raw.model),textures),detail=addPhysicalDetail(g),root=g.root;
const pathOf=(o,r)=>{const a=[];for(;o!==r;){const p=o.parent;need(p,'exact physical source hierarchy');a.unshift(p.children.indexOf(o));o=p}return a};
const attr=(p,fmt)=>{if(!p)return null;const b=Buffer.alloc(p.count*p.itemSize*4);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const v=p.getComponent(i,k);need(Number.isFinite(v),'finite metric source attribute');if(fmt==='u32'){need(Number.isInteger(v)&&v>=0&&v<=4294967295,'exact source index');b.writeUInt32LE(v,(i*p.itemSize+k)*4)}else b.writeFloatLE(v,(i*p.itemSize+k)*4)}return{count:p.count,itemSize:p.itemSize,bytes:b.length,sha256:sha(b)}};
const material=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,roughness:m.roughness??null,metalness:m.metalness??null,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY}:null});
function rows(r,predicate=()=>true,full=true){r.updateMatrixWorld(true);const out=[];function walk(o,path,ancestor){if(o.isMesh&&predicate(o)){let z={path,name:o.name,parent:o.parent.name,sourceNode:o.userData.sourceNode??null,enhanced:o.userData.enhanced===true,enhancedRetired:o.userData.enhancedRetired===true,physicalOwner:o.userData.physicalOwner??null,passive:o.userData.passive===true,ancestorVisible:ancestor,visible:o.visible,matrix:o.matrixWorld.elements.slice()};if(full)Object.assign(z,{position:attr(o.geometry.attributes.position,'f32'),normal:attr(o.geometry.attributes.normal,'f32'),uv:attr(o.geometry.attributes.uv,'f32'),index:attr(o.geometry.index,'u32'),material:(Array.isArray(o.material)?o.material:[o.material]).map(material)});out.push(z)}o.children.forEach((v,i)=>walk(v,path.concat(i),ancestor&&o.visible))}walk(r,[],true);return out}
const sourceRows=orig.root;const origGeometry=rows(sourceRows);need(origGeometry.length===64&&origGeometry.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0)===10080,'exact old direct raw model census');
// Runtime-authored staging support and one original source fixture coupon.
// The four anonymous solid staging meshes exactly reproduce source createRig;
// billboard overlays and datum marks explicitly have disabled raycasts and
// are not part of source physical geometry or reciprocal hit scope.
function box(w,h,d,color,x=0,y=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.52,metalness:.3}));m.position.set(x,y,z);return m}
const tray=new T.Group();tray.name='Authored_coupon_staging';tray.position.set(-.62,0,.29);root.add(tray);
tray.add(box(.18,.017,.17,0x6a6254,0,.0085),box(.045,.102,.045,0x716d64,0,.068),box(.15,.015,.13,0x8a7a65,0,.1275),box(.06,.006,.055,0x9a8a6e,0,.138));
const trayMount=new T.Group();trayMount.name='Authored_coupon_tray_mount';trayMount.position.set(0,.1416,0);tray.add(trayMount);
const body=makeCoupon(fixture),mount=g.get('coupon');trayMount.add(body);
function envelope(v){let e=machine.make();need(Array.isArray(v),'exact raw source ordered dry journal');for(const x of v){if(Array.isArray(x))e=machine.append(e,...x);else{need(x&&typeof x.type==='string'&&(x.seq===undefined||x.seq===e.journal.length+1),'exact source journal sequence');e=machine.append(e,x.type,x.payload??null)}}return e}
function settle(s){applyPhysicalPose(g,sourcePose(s),detail);const p=s.custody==='tray'?trayMount:mount;p.add(body);body.position.set(0,s.custody==='tray'?0:.3054,0);body.quaternion.identity();const lead=g.get('smu_lead');lead.visible=!!s.mechanical.connected;root.updateMatrixWorld(true)}
const inBody=o=>{for(let p=o;p;p=p.parent){if(p===body)return true;if(p===root)return false}return false};
const inStage=o=>o.parent===tray&&o.isMesh;
const enhanced=o=>o.userData.enhanced===true,original=o=>o.userData.sourceNode!==undefined&&!enhanced(o),known=o=>enhanced(o)||original(o)||inBody(o)||inStage(o);
const geometric=()=>rows(root,known,true);
// Exact source scene append order of the eleven no-ray physical identity
// labels, independent from their actual native Canvas paint evidence. Labels
// on door/drawer/SMU/tray/tip groups do not share these parent groups; they
// cannot alter these exact child indices. No simulated bitmap content.
const labelObjects=[];
function identityLabel(parent,name,text,w,h,pos,rotationX=0){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({toneMapped:false,depthTest:true,depthWrite:false,transparent:true}));
 m.name=name;m.position.set(...pos);m.rotation.x=rotationX;m.raycast=()=>{};parent.add(m);
 labelObjects.push({m,text,w,h})
}
for(const name of Object.keys(DETAIL_ACTIONS)){
 const axis=DETAIL_ACTIONS[name].split('-').at(-1),stage=name.includes('_stage_'),L=stage?.024:.023;
 identityLabel(g.get(name),name+'_axis_identity',axis==='theta'?'TH':axis.toUpperCase(),stage?.019:.014,stage?.009:.007,[0,L*.548,0],-Math.PI/2)
}
for(const key of ['HI','LO'])identityLabel(g.get('positioner_'+key),'Physical_'+key+'_positioner_identity',key,.047,.013,[0,.347,.05135]);
function labelRows(){
 root.updateMatrixWorld(true);
 return labelObjects.map(({m,text,w,h})=>({name:m.name,path:pathOf(m,root),parent:m.parent.name,text,width:w,height:h,position:vec(m.position),quaternion:vec(m.quaternion),matrix:m.matrixWorld.elements.slice(),visible:m.visible,ancestorVisible:visible(m.parent),geometry:{position:attr(m.geometry.attributes.position,'f32'),normal:attr(m.geometry.attributes.normal,'f32'),uv:attr(m.geometry.attributes.uv,'f32'),index:attr(m.geometry.index,'u32')},canvas:[900,220]}))
}
need(labelObjects.length===11&&new Set(labelObjects.map(z=>z.m.name)).size===11,'exact eleven physical identity label source meshes');

function metrics(s,view='broad'){const get=g.get,q=s.mechanical,world=o=>vec(o.getWorldPosition(new T.Vector3()));return{physical:detail.metrics(),couponParent:body.parent.name,couponVisible:body.visible,doorVisible:get('door_pivot').visible,drawerVisible:get('drawer').visible,hiVisible:get('tip_HI').visible,loVisible:get('tip_LO').visible,leadVisible:get('smu_lead').visible,scaleVisible:view==='contacts',doorY:get('door_pivot').rotation.y,drawerPosition:vec(get('drawer').position),stagePosition:vec(get('stage_xy').position),theta:get('rotor').rotation.y,couponWorld:world(body),tipWorld:[world(get('tip_HI')),world(get('tip_LO'))],padWorld:fixture.pads.map(p=>vec(body.localToWorld(new T.Vector3(p.xM,0,-p.yM))))}}
function cam(view,w,h){const p=ENHANCED_VIEWS[view];need(p&&Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0,'exact finite source named orthographic view');const c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*h/(2*w),-p.width*h/(2*w),.00008,15);c.position.fromArray(p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return[c,p.target]}
function receipt(c,target){return{position:vec(c.position),matrix:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice(),inverse:c.projectionMatrixInverse.elements.slice(),target,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,zoom:c.zoom}}
function cameraFrom(v){const c=new T.OrthographicCamera(v.left??-1,v.right??1,v.top??1,v.bottom??-1,v.near??.00008,v.far??15);c.zoom=v.zoom??1;c.matrixAutoUpdate=false;c.matrix.fromArray(v.matrix);c.matrixWorld.fromArray(v.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();return c}
function rayRow(ray){const h=ray.intersectObject(root,true).find(q=>visible(q.object));const surface=h?{name:h.object.name,path:pathOf(h.object,root),sourceNode:h.object.userData.sourceNode??null,physicalOwner:h.object.userData.physicalOwner??null,passive:h.object.userData.passive===true,enhanced:h.object.userData.enhanced===true,face:h.faceIndex,distance:h.distance,world:vec(h.point),ancestors:[]}:null;if(h)for(let p=h.object;p!==root;p=p.parent)surface.ancestors.push(p.name);return{origin:vec(ray.ray.origin),direction:vec(ray.ray.direction),surface,hit:firstVisibleHit(ray,root)}}
function pixel(c,x,y,w,h){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return rayRow(r)}
function project(c,name,local,w,h){const o=g.get(name),v=o.localToWorld(new T.Vector3(...local)),p=v.clone().project(c);return{world:vec(v),local:[(p.x+1)*w/2,(1-p.y)*h/2],ndc:vec(p)}}
function locate(c,x){const {name,action,width:w,height:h}=x,o=g.get(name),candidates=[];o.traverse(m=>{if(!m.isMesh||!visible(m))return;const a=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:a.count;for(let i=0;i<n;i+=Math.max(3,3*Math.floor(n/100))){const at=j=>new T.Vector3().fromBufferAttribute(a,I?I.getX(j):j);const q=at(i).add(at(i+1)).add(at(i+2)).multiplyScalar(1/3).applyMatrix4(m.matrixWorld).project(c);if(Math.abs(q.x)>.98||Math.abs(q.y)>.98||Math.abs(q.z)>1)continue;candidates.push([(q.x+1)*w/2,(1-q.y)*h/2])}});
 for(const [X,Y]of candidates)for(const dx of[0,1,-1,2,-2])for(const dy of[0,1,-1,2,-2]){const px=Math.round(X)+dx,py=Math.round(Y)+dy;if(px<2||py<2||px>w-2||py>h-2)continue;const r=pixel(c,px,py,w,h);if(r.hit&&(!action||r.hit.action===action)&&(r.hit.name===name||r.surface?.ancestors.includes(name)))return{x:px,y:py,...r}}
 throw Error('No independent visible current source owner '+name+' in '+x.view)}
const argv=process.argv.slice(2),input=()=>JSON.parse(readFileSync(0,'utf8'));
if(argv[0]==='--camera'){const[,view,w,h]=argv;console.log(JSON.stringify(receipt(...cam(view,+w,+h))))}
else if(argv[0]==='--state'||argv[0]==='--geometry'||argv[0]==='--ray'||argv[0]==='--rays'||argv[0]==='--locate'||argv[0]==='--project'||argv[0]==='--drive'){
 const x=input(),e=envelope(x.journal??[]),s=e.state;settle(s);
 if(argv[0]==='--state')console.log(JSON.stringify({envelope:e,raw:JSON.stringify(e),metrics:metrics(s,x.view),pose:sourcePose(s),recovery:recoveryPlan(s),geometry:x.geometry===false?null:geometric(),labels:labelRows()}));
 else if(argv[0]==='--geometry')console.log(JSON.stringify(geometric()));
 else if(argv[0]==='--drive')console.log(JSON.stringify(driveCommand(s,x.action,x.direction)));
 else{const c=x.camera?cameraFrom(x.camera):cam(x.view,x.width,x.height)[0];console.log(JSON.stringify(argv[0]==='--ray'?pixel(c,x.x,x.y,x.width,x.height):argv[0]==='--rays'?x.points.map(([a,b])=>pixel(c,a,b,x.width,x.height)):argv[0]==='--project'?project(c,x.name,x.local??[0,0,0],x.width,x.height):locate(c,x)))}
}else{
 const e=machine.make();settle(e.state);const geometry=geometric(),enh=geometry.filter(x=>x.enhanced),direct=geometry.filter(x=>x.sourceNode!==null&&!x.enhanced),retired=direct.filter(x=>x.enhancedRetired),other=geometry.filter(x=>!x.enhanced&&x.sourceNode===null);
 need(enh.length===851&&direct.length===64&&retired.length===60&&other.length===7,'exact enhanced 851 meshes, original 64 including60 retired, source coupon3/staging4');
 const history=raw.decoded,n=history.readUInt32LE(12),hd=JSON.parse(history.subarray(20,20+n));const old={nodes:hd.nodes.length,meshes:hd.meshes.length,images:hd.images?.length??0};
 console.log(JSON.stringify({schema:'bts.summit.physical-native-oracle.v1',three:T.REVISION,source:{...source,embedded,historyGeometry:old},geometry:{original:origGeometry,enhanced:geometry},labels:labelRows(),metrics:metrics(e.state),envelope:e,views:ENHANCED_VIEWS,drives:DETAIL_ACTIONS,model:MODEL,fixture}))
}
