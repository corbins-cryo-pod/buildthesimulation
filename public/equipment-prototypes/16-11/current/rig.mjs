import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
export {T};
const decoder=new TextDecoder(), req=(v,msg)=>{if(!v)throw Error(msg)};
export const ROOT="Original_BTS_HANDLING_Mk_I_source";
const palette={dark:{bg:0x26231e,floor:0x302c26,grid:0x796a52},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes){
 const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");
 const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB chunks");
 const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===67&&j.meshes.length===15&&j.materials.length===22&&!j.images,"Unexpected original handling model");
 return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))};
}
export function makeGeometry(original){
 const {json:j,binary}=parseGLB(original),geos=new Map(),mats=new Map(),root=new T.Group();root.name=ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected direct accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const name={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(name,"Unexpected direct attribute");g.setAttribute(name,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.baseColorTexture&&!p.metallicRoughnessTexture&&!m.normalTexture,"Unexpected source texture");const v=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide});if(m.emissiveFactor)v.emissive.setRGB(...m.emissiveFactor);mats.set(i,v);return v}
 const nodes=j.nodes.map(n=>{const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=n.name;o.add(a)}o.name=n.name;o.userData.sourceNode=n.name;if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
 for(let i=0;i<nodes.length;i++)for(const c of j.nodes[i].children||[])nodes[i].add(nodes[c]);for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 const get=n=>{const o=root.getObjectByName(n);req(o,"Missing source part "+n);return o};return {root,get,nodes,json:j};
}
export function triangleCount(root){let n=0;root.traverse(o=>{if(o.isMesh&&o.userData.sourceNode)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return n}
const clampUnit=v=>Math.max(0,Math.min(1,v));
export function motionProgress(time,begin,duration){
 if(![time,begin,duration].every(Number.isFinite)||duration<=0)throw Error("Invalid animation timing");
 return clampUnit((time-begin)/duration);
}
export function transferSegment(progress,length){
 if(!Number.isFinite(progress)||!Number.isInteger(length)||length<2)throw Error("Invalid transfer path");
 const t=clampUnit(progress);
 if(t===0)return {index:0,fraction:0};
 if(t===1)return {index:length-2,fraction:1};
 const u=t*(length-1),index=Math.max(0,Math.min(length-2,Math.floor(u)));
 return {index,fraction:clampUnit(u-index)};
}
// One cancellable motion generation. Older queued callbacks cannot mutate
// geometry after stop, loss, new state, or recovery. Endpoints are snapped,
// not extrapolated, and every failure exits busy before reporting it.
export function createFrameMotion({request,cancel,now,available=()=>true}){
 let generation=0,handle=null,busy=false;
 function stop(){generation++;busy=false;if(handle!==null){cancel(handle);handle=null}}
 function start(duration,step,settle,onError){
  stop();const token=generation;busy=true;
  function fail(e){if(token!==generation)return;stop();onError(e)}
  try{
   const begin=now();
   function tick(time){
    if(token!==generation)return;
    handle=null;
    try{
     if(!available())throw Error("Rendering context unavailable during virtual motion");
     const t=motionProgress(time,begin,duration);
     if(t===1){settle();stop();return}
     step(t);if(token===generation)handle=request(tick);
    }catch(e){fail(e)}
   }
   handle=request(tick);
  }catch(e){fail(e)}
 }
 // Critical scan endpoints cannot be skipped by a slow renderer or a
 // delayed RAF. Advance at most one segment per callback, with an exact
 // endpoint draw on its own frame. If an overrun would skip all interior
 // motion, draw the midpoint first; the following frame completes that segment.
 // This is deliberate dry-display pacing, not real instrument timing.
 function startOrdered(count,duration,step,settle,onError){
   stop();const token=generation;busy=true;
   let index=0,begin,last=0;
   function fail(e){if(token!==generation)return;stop();onError(e)}
   try{
    if(!Number.isInteger(count)||count<1||!Number.isFinite(duration)||duration<=0)throw Error("Invalid ordered animation");
    begin=now();
    function orderedTick(time){
     if(token!==generation)return;
     handle=null;
     try{
      if(!available())throw Error("Rendering context unavailable during virtual motion");
      if(!Number.isFinite(time))throw Error("Invalid animation timing");
      if(index===count){settle();stop();return}
      let fraction=Math.max(last,motionProgress(time,begin,duration));
      if(fraction===1&&last===0)fraction=.5;
      step(index,fraction);
      if(token!==generation)return;
      if(fraction===1){index++;begin=Math.max(begin,time);last=0}
      else last=fraction;
      handle=request(orderedTick);
     }catch(e){fail(e)}
    }
    handle=request(orderedTick);
   }catch(e){fail(e)}
 }
 return Object.freeze({start,startOrdered,cancel:stop,get busy(){return busy}});
}


export const REST=Object.freeze([-.002,.014,.118]), LIFT=.12;
export const FRONT=Object.freeze({A:.030,B:.075});
export const BODY_NAMES=Object.freeze(["Pose_W100_01","Pose_W150_01"]);
const routes={
 "staging-100":{position:[-.177,.0084,.125]}, "cassette-100-A01":{position:[-.177,.0164,-.089],front:FRONT.A},"cassette-100-A02":{position:[-.177,.0284,-.089],front:FRONT.A},"cassette-100-A03":{position:[-.177,.0404,-.089],front:FRONT.A},
 "cassette-150-B01":{position:[.132,.0164,-.094],front:FRONT.B},"cassette-150-B02":{position:[.132,.0284,-.094],front:FRONT.B},"cassette-150-B03":{position:[.132,.0404,-.094],front:FRONT.B},"small-carrier":{position:[.14,.0084,.141]},"wand":{position:[-.002,.0125,.064]}
};
export const SITES=Object.freeze(Object.fromEntries(Object.entries(routes).map(([k,v])=>[k,Object.freeze({position:Object.freeze(v.position),front:v.front??null})])));
export function attachedPose(p,thicknessMm){return [p[0],p[1]+thicknessMm/2000+.0015,p[2]+.054]}
const lifted=p=>[p[0],LIFT,p[2]],frontOf=q=>q.front===null?q.position:[q.position[0],q.position[1],q.front];
const equal=(a,b)=>a.every((x,i)=>x===b[i]);
export function poseFor(w){return SITES[w.siteId].position}
export function planTransfer(before,after){
 const changed=after.wafers.filter(w=>before.wafers.find(x=>x.id===w.id).siteId!==w.siteId);if(!changed.length)return null;
 req(changed.length===1,"Exactly one original body may move");
 const w=changed[0],old=before.wafers.find(x=>x.id===w.id),src=SITES[old.siteId],dst=SITES[w.siteId],th=w.thicknessMm;
 req(w.orientationDeg===old.orientationDeg&&w.thicknessMm===old.thicknessMm&&w.diameterMm===old.diameterMm,"Body identity changed");
 const frames=[],push=(label,wafer,wand)=>{if(frames.length&&equal(frames.at(-1).wafer,wafer)&&equal(frames.at(-1).wand,wand))return;frames.push({label,wafer:[...wafer],wand:[...wand]})};
 const a=src.position,b=dst.position,af=frontOf(src),bf=frontOf(dst),attach=p=>attachedPose(p,th),carry=(l,p)=>push(l,p,attach(p));
 push("source",a,old.siteId==="wand"?attach(a):REST);
 if(old.siteId!=="wand"){
  push("wand lifted",a,[REST[0],LIFT+.0015,REST[2]]);
  push("wand above source opening",a,attach(lifted(af)));
  push("wand at source opening",a,attach(af));
  push("authored pad alignment",a,attach(a));
 }
 carry("extract through +Z opening",af);carry("lift above bench",lifted(af));carry("translate above bench",lifted(bf));carry("lower at destination opening",bf);carry("insert at datum",b);
 if(w.siteId!=="wand"){
  push("wand released at opening",b,attach(bf));
  push("wand raised clear of datum",b,attach(lifted(bf)));
  push("wand above rest",b,[REST[0],LIFT+.0015,REST[2]]);
  push("wand at original rest",b,REST);
 }
 return {id:w.id,node:w.node,orientationDeg:w.orientationDeg,source:old.siteId,destination:w.siteId,frames}
}
export const TARGETS=Object.freeze({
 W100_01:["select","W100-01"],W100_01_datum_mark:["select","W100-01"],W150_01:["select","W150-01"],W150_01_datum_mark:["select","W150-01"],
 Staging_100_base:["transfer","staging-100"],Staging_100_ring:["transfer","staging-100"],Carrier_75_base:["transfer","small-carrier"],Carrier_75_ring:["transfer","small-carrier"],Carrier_75_tab:["transfer","small-carrier"],Wand_click:["transfer","wand"],
 ...Object.fromEntries(["A01","A02","A03","B01","B02","B03"].map(k=>["Slot_"+k+"_handle",["transfer","cassette-"+(k[0]==="A"?100:150)+"-"+k]]))
});
export function sourceHit(ray,g){
 g.root.updateMatrixWorld(true);const first=ray.intersectObject(g.root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
 if(!first)return null;const node=first.object.userData.sourceNode??first.object.name;
 return {node,source:node,point:first.point.toArray(),action:TARGETS[node]??null,blocked:!TARGETS[node]}
}
export const POSES=Object.freeze({
 overall:{position:[.64,.64,.74],target:[0,.04,0],width:.92},front:{position:[0,.09,.85],target:[0,.09,0],width:.92},rear:{position:[0,.09,-.85],target:[0,.09,0],width:.92},side:{position:[.85,.09,0],target:[0,.09,0],width:.92},plan:{position:[0,.85,.00001],target:[0,0,0],width:.92},installation:{position:[-.64,.64,.74],target:[0,.04,0],width:.92},
 cassetteA:{position:[-.177,.044,.67],target:[-.177,.044,-.06],width:.225},cassetteB:{position:[.132,.045,.67],target:[.132,.045,-.06],width:.27},tray:{position:[-.177,.55,.127],target:[-.177,.02,.125],width:.23},tool:{position:[.08,.28,.44],target:[-.002,.025,.118],width:.23},carrier:{position:[.14,.51,.143],target:[.14,.02,.141],width:.24}
});
const noRay=()=>{},ink=0xf0d9ad;
function label(text,w,h,{font=62}={}){
 const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.fillStyle="#24211c";ctx.fillRect(0,0,512,128);ctx.strokeStyle="#cdb68b";ctx.lineWidth=4;ctx.strokeRect(4,4,504,120);ctx.fillStyle="#f0d9ad";ctx.font="bold "+font+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,256,64,484);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.DoubleSide}));o.name="Authored_label_"+text;o.raycast=noRay;return o
}
function addLabel(group,text,pos,w,h,flat=false){const o=label(text,w,h);o.position.fromArray(pos);if(flat)o.rotation.x=-Math.PI/2;group.add(o);return o}
function scalePlate(){
 const group=new T.Group();group.name="Authored_20mm_scale";
 const rect=new T.Mesh(new T.PlaneGeometry(.064,.027),new T.MeshBasicMaterial({color:0x24211c,toneMapped:false,side:T.DoubleSide}));rect.position.y=.005;rect.raycast=noRay;group.add(rect);
 const stroke=(n,x,y,w,h)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,.0002),new T.MeshBasicMaterial({color:ink,toneMapped:false}));o.position.set(x,y,.0005);o.name=n;o.raycast=noRay;group.add(o);return o};
 stroke("Authored_20mm_bar",0,-.002,.02,.001);stroke("Authored_tick_left",-.01,-.002,.001,.005);stroke("Authored_tick_right",.01,-.002,.001,.005);
 const unit=addLabel(group,"20 mm",[0,.012,.001],.05,.012);return {group,unit}
}
export function createRig(canvas,model,onInput,onFault=()=>{},beforeDraw=()=>true){
 const geo=makeGeometry(model),{root,get}=geo,scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene.add(new T.HemisphereLight(0xf5e6ce,0x8a9ba2,2.4));const key=new T.DirectionalLight(0xfff2db,2.7);key.position.set(.38,.74,.55);scene.add(key);const fill=new T.DirectionalLight(0xe2efff,1.4);fill.position.set(-.4,.3,-.45);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.022;floor.raycast=noRay;scene.add(floor);
 const grid=new T.GridHelper(2,40,palette.dark.grid,palette.dark.grid);grid.position.y=-.021;grid.material.transparent=true;grid.material.opacity=.17;grid.raycast=noRay;scene.add(grid);
 const labels=new T.Group();labels.name="Authored_fixture_labels";scene.add(labels);
 addLabel(labels,"100 mm / A",[-.177,.065,-.065],.099,.016);addLabel(labels,"150 mm / B",[.132,.065,-.05],.099,.016);
 const handles=[];for(const k of ["A01","A02","A03","B01","B02","B03"]){const h=get("Slot_"+k+"_handle"),x=h.position.x-.022,y=h.position.y,z=h.position.z+.007;handles.push(addLabel(labels,k,[x,y,z],.026,.009))}
 const stagingLabel=addLabel(labels,"STAGING 100",[-.177,.011,.202],.102,.016,true),carrierLabel=addLabel(labels,"75 mm / REFUSAL",[.14,.011,.202],.105,.016,true);
 const toolLabel=addLabel(labels,"WAND / DRY",[-.002,.01,.196],.09,.016,true),scale=scalePlate();scene.add(scale.group);
 const marker=new T.Mesh(new T.RingGeometry(.052,.054,96),new T.MeshBasicMaterial({color:ink,side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.78}));marker.rotation.x=-Math.PI/2;marker.raycast=noRay;marker.name="Authored_selection_ring";scene.add(marker);
 const camera=new T.OrthographicCamera(-.46,.46,.4,-.4,.0002,10),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.45;orbit.maxZoom=8;
 let current=null,active="overall",width=.92,lost=false,visualFault=false,down=null,receipt=null,frames=[];
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 function annotations(){labels.visible=!!current;for(const h of handles)h.visible=active==="cassetteA"||active==="cassetteB";toolLabel.visible=active==="overall"||active==="plan";stagingLabel.visible=active!=="tray";carrierLabel.visible=active!=="carrier";scale.group.visible=!!current&&["cassetteA","cassetteB","tray","tool","carrier"].includes(active);if(scale.group.visible){const q=POSES[active],p=scale.group.position;
  // World-sized ruler; face the actual orthographic camera, never auto-fit.
  p.fromArray(q.target);const axis=new T.Vector3().subVectors(camera.position,orbit.target).normalize();const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  p.addScaledVector(axis,.18).addScaledVector(right,0).addScaledVector(up,-.076);scale.group.quaternion.copy(camera.quaternion)
 }}
 function updateMarker(){const w=current?.wafers.find(w=>w.id===current.selectedId);marker.visible=!!w;if(w){marker.position.copy(get(w.node).position);marker.position.y+=w.thicknessMm/2000+.0012;marker.scale.setScalar(w.diameterMm/100)}}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();updateMarker();renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function canonical(s){current=s;for(const n of BODY_NAMES)get(n).visible=!!s;get("Vacuum_wand").visible=!!s;marker.visible=false;if(s){for(const w of s.wafers){const o=get(w.node);o.position.fromArray(poseFor(w));o.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),w.orientationDeg*Math.PI/180)}
 const held=s.wafers.find(w=>w.siteId==="wand");get("Vacuum_wand").position.fromArray(held?attachedPose(poseFor(held),held.thicknessMm):REST)}root.updateMatrixWorld(true);annotations()}
 function fail(s,e){motion.cancel();let recovered=false,secondary="";try{canonical(s);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,animate=true){motion.cancel();try{const old=current;receipt=null;frames=[];
  if(!s||!old||!animate){canonical(s);return render()}
  const plan=planTransfer(old,s);if(!plan){canonical(s);return render()}
  current=s;const body=get(plan.node),wand=get("Vacuum_wand");
  const apply=(f)=>{body.position.fromArray(f.wafer);wand.position.fromArray(f.wand);root.updateMatrixWorld(true);requireRender()};
  apply(plan.frames[0]);frames.push({label:plan.frames[0].label,wafer:body.position.toArray(),wand:wand.position.toArray(),uuid:body.uuid,rotation:body.quaternion.toArray()});
  let failed=false;
  motion.startOrdered(plan.frames.length-1,190,(i,f)=>{const a=plan.frames[i],b=plan.frames[i+1],lerp=(x,y)=>x.map((n,j)=>n+(y[j]-n)*f);apply(f===1?b:{wafer:lerp(a.wafer,b.wafer),wand:lerp(a.wand,b.wand)});if(f===1)frames.push({label:b.label,wafer:body.position.toArray(),wand:wand.position.toArray(),uuid:body.uuid,rotation:body.quaternion.toArray()})},
   ()=>{canonical(s);requireRender();receipt={id:plan.id,source:plan.source,destination:plan.destination,frames:frames.slice()}},e=>{failed=true;receipt=null;fail(s,e)});return !failed&&!visualFault
 }catch(e){return fail(s,e)}}
 function pose(name){req(Object.hasOwn(POSES,name),"Unknown camera");active=name;const q=POSES[name];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;orbit.update();resize()}
 function theme(v){const p=palette[v]||palette.dark;scene.background=new T.Color(p.bg);floor.material.color.setHex(p.floor);if(grid.geometry.attributes.color){const c=new T.Color(p.grid),a=grid.geometry.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true}render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);const ray=new T.Raycaster();
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);const hit=sourceHit(ray,geo);if(hit)onInput(hit)});
 const info=o=>({uuid:o.uuid,position:o.getWorldPosition(new T.Vector3()).toArray(),rotation:o.getWorldQuaternion(new T.Quaternion()).toArray(),parent:o.parent.name,visible:o.visible});
 function metrics(){root.updateMatrixWorld(true);const known=!!current,gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),r=canvas.getBoundingClientRect();return {known,sourceTriangles:triangleCount(root),sourceRoot:known?root.uuid:null,bodies:known?Object.fromEntries(BODY_NAMES.map(n=>[n,info(get(n))])):null,wand:known?info(get("Vacuum_wand")):null,selected:known?current.selectedId:null,scaleVisible:scale.group.visible,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[r.x,r.y,r.width,r.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,local=[0,0,0]){if(!current)return null;scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o)return null;for(let a=o;a;a=a.parent)if(!a.visible)return null;const p=o.localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.x+(p.x+1)*r.width/2,r.y+(1-p.y)*r.height/2,p.z]}
 theme("dark");pose("overall");canonical(null);render();
 return {setState,pose,theme,metrics,project,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current);requireRender();resize()}}
}
