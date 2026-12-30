// Original VIOS source geometry, documentary dry door display and independent occupancy indicators.
import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {occupancy} from "./state.mjs";
export {T};
const decoder=new TextDecoder(),req=(v,m)=>{if(!v)throw Error(m)},noRay=()=>{};
export const ROOT="Original_VIOS160i_metric_source",HISTORY="Original_VIOS_Palace_dormant_comparator",WITNESS="Authored_virtual_occupancy_indicators";
const palette={dark:{bg:0x39342c,floor:0x40392e,grid:0x88795c},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes,historical=false){const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB");const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===(historical?110:104)&&j.meshes.length===(historical?110:101)&&j.materials.length===(historical?9:13)&&!j.images&&!j.extensionsUsed,"Unexpected original VIOS source");return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))}}
export function makeGeometry(bytes,historical=false){const {json:j,binary}=parseGLB(bytes,historical),geos=new Map(),mats=new Map(),root=new T.Group();root.name=historical?HISTORY:ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected original accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const n={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(n,"Unexpected source attribute");g.setAttribute(n,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.baseColorTexture&&!p.metallicRoughnessTexture&&!m.normalTexture,"Unexpected source texture");const v=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide});if(m.emissiveFactor)v.emissive.setRGB(...m.emissiveFactor);mats.set(i,v);return v}
 const nodes=j.nodes.map(n=>{const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=n.name;a.name=n.name+"_"+a.material.name;o.add(a)}o.name=n.name;o.userData.sourceNode=n.name;if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
 for(let i=0;i<nodes.length;i++)for(const c of j.nodes[i].children||[])nodes[i].add(nodes[c]);for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);const get=n=>{const o=root.getObjectByName(n);req(o,"Missing source part "+n);return o};return {root,get,nodes,json:j}}
export function triangleCount(root){let n=0;root.traverse(o=>{if(o.isMesh&&o.userData.sourceNode)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return n}
export const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
const clamp=v=>Math.max(0,Math.min(1,v));
export function motionProgress(time,begin,duration){req([time,begin,duration].every(Number.isFinite)&&duration>0,"Invalid motion timing");return clamp((time-begin)/duration)}
export function createFrameMotion({request,cancel,now,available=()=>true}){let generation=0,handle=null,busy=false;const stop=()=>{generation++;busy=false;if(handle!==null){cancel(handle);handle=null}};
 function startOrdered(count,duration,step,settle,onError){stop();const token=generation;busy=true;let index=0,begin=now(),last=0;function fail(e){if(token!==generation)return;stop();onError(e)}
  function orderedTick(time){if(token!==generation)return;handle=null;try{req(available()&&Number.isFinite(time),"Rendering context or animation timestamp unavailable");if(index===count){settle();stop();return}let f=Math.max(last,motionProgress(time,begin,duration));if(f===1&&last===0)f=.5;step(index,f);if(token!==generation)return;if(f===1){index++;begin=Math.max(begin,time);last=0}else last=f;handle=request(orderedTick)}catch(e){fail(e)}}
  try{req(integerCount(count)&&Number.isFinite(duration)&&duration>0,"Invalid ordered motion");handle=request(orderedTick)}catch(e){fail(e)}}
 return Object.freeze({startOrdered,cancel:stop,get busy(){return busy}})
}
const integerCount=v=>Number.isInteger(v)&&v>0;
export function installFinalRenderGuard(renderer,permit){const attached=renderer.render.bind(renderer);let active=false;renderer.render=function(...args){if(active)return false;active=true;try{if(permit()!==true)return false;attached(...args);return true}finally{active=false}}}

export const POSES=Object.freeze({
 overview:{eye:[-1.85,1.50,2.90],target:[.22,.48,.13],width:2.70,mode:"current",ruler:250},
 front:{eye:[0,.45,3],target:[0,.45,0],width:2.10,mode:"current",ruler:200},
 rear:{eye:[0,.45,-3],target:[0,.45,0],width:2.10,mode:"current",ruler:200},
 side:{eye:[-3,.45,0],target:[0,.45,0],width:2.20,mode:"current",ruler:200},
 three:{eye:[-.95,1.04,1.52],target:[0,.45,0],width:2.40,mode:"current",ruler:200},
 chamber:{eye:[-.33,.60,1.60],target:[.02,.45,.05],width:1.45,mode:"current",ruler:100},
 grip:{eye:[-.55,.75,1.60],target:[-.18,.67,.33],width:.95,mode:"current",ruler:100},
 openGrip:{eye:[1.756,.974,-.277],target:[.766,.724,.713],width:.95,mode:"current",ruler:100},
 openLatch:{eye:[-.229,.706,1.984],target:[.471,.456,.772],width:.95,mode:"current",ruler:100},
 archivedFront:{eye:[0,.45,3],target:[0,.45,0],width:2.10,mode:"historical",ruler:200},
 archivedThree:{eye:[-.95,1.04,1.52],target:[0,.45,0],width:2.40,mode:"historical",ruler:200},
});
export const DOOR_DEG=Object.freeze({outer:137,glass:113});
const near=(a,b,t=.000001)=>Math.abs(a-b)<=t;
const vectorNear=(a,b,t=.000001)=>a.length===b.length&&a.every((x,i)=>near(x,b[i],t));
export const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return[b.min.toArray(),b.max.toArray()]};
export const dims=b=>b[1].map((v,i)=>v-b[0][i]);
export function sourceCheck(g,h){
 req(triangleCount(g.root)===43768&&triangleCount(h.root)===11918,"Exact original source triangle scope differs");
 const outer=g.get("OuterDoorPivot"),glass=g.get("GlassDoorPivot"),grip=g.get("OuterDoorGrip"),latch=g.get("GlassLatchHandle"),display=g.get("DisplayFace"),pane=g.get("SingleGlassPanel");
 req(outer.children.includes(grip)&&outer.children.includes(display)&&glass.children.includes(latch)&&glass.children.includes(pane),"Exact original joint hierarchy differs");
 req(vectorNear(outer.position.toArray(),[.309,.465,.329])&&vectorNear(glass.position.toArray(),[.253,.4545,.304]),"Original pivot datum differs");
 const closed=bounds(g.root);req(vectorNear(dims(closed),[.637,.905,.7902],.0005),"Closed original nominal envelope differs");
 const en=bounds(g.get("FrontEnclosure")),sideA=bounds(g.get("ChamberSide+1")),sideB=bounds(g.get("ChamberSide-1")),ceiling=bounds(g.get("ChamberCeiling")),floor=bounds(g.get("ReservoirFloor")),back=bounds(g.get("ChamberRearWall")),chamber=[sideA[0][0]-sideB[1][0],ceiling[0][1]-floor[1][1],en[1][2]-back[1][2]];req(vectorNear(chamber,[.470,.607,.576],.0001)&&near(en[1][2],.290,.0001),"Original clear chamber datum differs");
 const shelves=[1,2,3].map(i=>g.get("Shelf"+i));req(shelves.every((x,i)=>vectorNear(x.position.toArray(),[0,[.225,.414,.603][i],.045])&&near(dims(bounds(x))[0],.423,.0001)&&near(dims(bounds(x))[2],.465,.0001)),"Original shelf datum differs");
 const origArchive=bounds(h.root),[lo,hi]=origArchive,translation=[-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2];h.root.position.fromArray(translation);h.root.updateMatrixWorld(true);
 req(vectorNear(dims(bounds(h.root)),dims(origArchive),1e-8),"Archived translation must not scale or modify source");
 return {outer,glass,grip,latch,display,pane,shelves,closed,chamber,origArchive,translation,outerRest:outer.quaternion.clone(),glassRest:glass.quaternion.clone()};
}
const axisY=new T.Vector3(0,1,0),rotation=new T.Quaternion();
export function poseDoors(parts,{outer=false,glass=false}={},fractions=null){
 req(!glass||outer,"Dry inner door cannot open behind closed outer");
 const f=fractions??{outer:Number(outer),glass:Number(glass)};req([f.outer,f.glass].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&!(f.glass>0&&f.outer<1),"Dry authored door hierarchy and pose refused");
 for(const k of ["outer","glass"])parts[k].quaternion.copy(parts[k+"Rest"]).premultiply(rotation.setFromAxisAngle(axisY,DOOR_DEG[k]*Math.PI/180*f[k]));
 parts.outer.updateWorldMatrix(true,true);parts.glass.updateWorldMatrix(true,true);return f;
}
export function occupancyPose(state,id){
 const index=state?.samples.findIndex(s=>s.sampleId===id)??-1;req(index===0||index===1,"Unknown fixed teaching sample");
 const x=occupancy(state)[index];return {position:x.present?[-.075,[.225,.414,.603][x.shelf-1],.155]:[-.66-.14*index,.035,.19],present:x.present,shelf:x.shelf};
}
export function firstHit(ray,g,authored,blockers=[]){
 const hit=ray.intersectObjects([g.root,authored,...blockers],true).find(h=>visible(h.object));if(!hit)return null;
 const n=hit.object.userData.sourceNode??hit.object.name;
 return {node:hit.object.name,sourceNode:n,action:n==="OuterDoorGrip"?"outer":n==="GlassLatchHandle"?"glass":null,point:hit.point.toArray(),distance:hit.distance};
}
export function projectVisible(scene,camera,n,local,rect){scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const q=o.localToWorld(new T.Vector3(...local)).project(camera);return [rect.x+(q.x+1)*rect.width/2,rect.y+(1-q.y)*rect.height/2,q.z]}
function plaque(n,text,w,h,fontPx=68){const c=document.createElement("canvas");c.width=768;c.height=184;const x=c.getContext("2d");x.fillStyle="#28231e";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#cfb990";x.lineWidth=5;x.strokeRect(4,4,c.width-8,c.height-8);x.font="bold "+fontPx+"px Arial";x.fillStyle="#f0dbb0";x.textAlign="center";x.textBaseline="middle";x.fillText(text,c.width/2,c.height/2,c.width-42);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name=n;return o}
const material=(name,color,metalness=0,roughness=.54,extra={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,...extra});
function box(n,a,b,c,xyz,mat,parent){const o=new T.Mesh(new T.BoxGeometry(a,b,c),mat);o.name=n;o.position.fromArray(xyz);parent.add(o);return o}

export function buildOccupancy(labelFactory=plaque){
 const root=new T.Group();root.name=WITNESS;
 const tray=material("Authored dry archive staging brushed steel",0x807866,.48,.45),matA=material("Authored inert A amber tag",0xb6a16b,.15,.46),matB=material("Authored inert B teal tag",0x608182,.15,.46),cap=material("Authored inert lid charcoal",0x2f2b26,.15,.53);
 box("Authored_external_archive_indicator_tray",.34,.026,.23,[-.73,.022,.19],tray,root);
 const trayLabel=labelFactory("Authored_staging_label","NOT IN ARCHIVED INTERVAL",.32,.047,128);trayLabel.position.set(-.73,.13,.302);root.add(trayLabel);
 const bodies={};for(const [i,id] of ["VIOS-A","VIOS-B"].entries()){
  const body=new T.Group();body.name="Authored_inert_"+id;root.add(body);
  const k=new T.Mesh(new T.CylinderGeometry(.045,.045,.028,48),i===0?matA:matB);k.name=id+"_solid";k.position.y=.017;body.add(k);
  const lid=new T.Mesh(new T.CylinderGeometry(.046,.046,.007,48),cap);lid.name=id+"_cap";lid.position.y=.033;body.add(lid);
  const tag=labelFactory(id+"_identity",id,.087,.029,128);tag.position.set(0,.045,.046);body.add(tag);bodies[id]=body;
 }
 function apply(state){if(!state){root.visible=false;return}for(const id of Object.keys(bodies))bodies[id].position.fromArray(occupancyPose(state,id).position)}
 return {root,bodies,apply};
}
export const rulerLayout=(n,width)=>({boardWidth:width*.31,height:width*.105,xFraction:-.30,yFraction:-.39});
export function placeRuler(r,camera,target,n,width,ratio){
 const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
 const vh=width/Math.max(.25,ratio)/camera.zoom,l=rulerLayout(n,width),depth=target.clone().sub(camera.position).dot(dir);
 r.quaternion.copy(camera.quaternion);r.position.copy(target).addScaledVector(right,width/camera.zoom*l.xFraction).addScaledVector(up,vh*l.yFraction).addScaledVector(dir,.05-depth);
}
function ruler(n,amount,width){
 const name="Authored_scale_"+n,g=new T.Group();g.name=name;const l=rulerLayout(n,width),h=l.height,w=l.boardWidth;
 const panel=new T.Mesh(new T.PlaneGeometry(w,h*1.3),new T.MeshBasicMaterial({color:0x28231e,toneMapped:false,side:T.DoubleSide}));panel.name=name+"_board";g.add(panel);
 const text=plaque(name+"_label",amount+" mm · scene",w*.96,h*.55);text.position.set(0,h*.28,.002);g.add(text);
 const mk=(s,a,b,x,y)=>box(name+"_"+s,a,b,.0006,[x,y,.0026],new T.MeshBasicMaterial({color:0xf0dbb0,toneMapped:false}),g);const m=amount/1000;
 mk("bar",m,h*.035,0,-h*.16);mk("tickL",h*.022,h*.24,-m/2,-h*.16);mk("tickR",h*.022,h*.24,m/2,-h*.16);return g;
}
const part=o=>({name:o.name,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),visible:visible(o),bounds:bounds(o)});
export function createRig(canvas,model,historical,onInput,onFault=()=>{},beforeDraw=()=>true,onSettled=()=>{}){
 const g=makeGeometry(model),h=makeGeometry(historical,true),src=sourceCheck(g,h),w=buildOccupancy(),scene=new T.Scene();scene.add(g.root,h.root,w.root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const hemi=new T.HemisphereLight(0xf7ead0,0xb6a89a,2.25);scene.add(hemi);const sun=new T.DirectionalLight(0xfff5e3,2.8);sun.position.set(-2,3,2);scene.add(sun);const fill=new T.DirectionalLight(0xe7f0fa,1.5);fill.position.set(3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.013;floor.raycast=noRay;scene.add(floor);const grid=new T.GridHelper(8,80,palette.dark.grid,palette.dark.grid);grid.position.y=-.012;grid.material.transparent=true;grid.material.opacity=.12;grid.raycast=noRay;scene.add(grid);
 const label=plaque("Authored_source_title","VIOS 160i · DOCUMENTARY SOURCE",.65,.075,96);label.position.set(0,1.03,.10);scene.add(label);
 const historicalLabel=plaque("Authored_history_title","ARCHIVED DORMANT EXTERIOR",.65,.075,96);historicalLabel.position.copy(label.position);scene.add(historicalLabel);
 const referenceLabel=plaque("Authored_unknown_reference_title","REFERENCE ONLY · STATE UNKNOWN",.65,.075,96);referenceLabel.position.copy(label.position);scene.add(referenceLabel);
 const rulers=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,ruler(n,q.ruler,q.width)]));for(const q of Object.values(rulers))scene.add(q);
 const camera=new T.OrthographicCamera(-1.35,1.35,1,-1,.0002,14),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=6;
 let current=null,active="overview",width=2.70,lost=false,visualFault=false,down=null,receipt=null,frames=[],suppressOrbit=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function projection(){const b=canvas.getBoundingClientRect(),ratio=Math.max(.25,b.width/b.height);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix()}
 function configure(n){active=n;const q=POSES[n];camera.position.fromArray(q.eye);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;suppressOrbit=true;try{orbit.update()}finally{suppressOrbit=false}projection()}
 function visibility(){const archived=POSES[active].mode==="historical",known=!!current;g.root.visible=!archived;h.root.visible=archived;w.root.visible=known&&!archived&&["overview","chamber"].includes(active);
  label.visible=known&&!archived&&!["grip","openGrip","openLatch","chamber"].includes(active);historicalLabel.visible=archived;referenceLabel.visible=!known&&!archived;for(const [n,r] of Object.entries(rulers))r.visible=n===active;
 }
 function annotations(){const b=canvas.getBoundingClientRect();placeRuler(rulers[active],camera,orbit.target,active,width,b.width/b.height)}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();return renderer.render(scene,camera)===true&&ready()}
 function requireDraw(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);projection();return render()}
 function canonical(s){current=s;if(!s||active==="grip"&&s.outer||active==="openGrip"&&!s.outer||active==="openLatch"&&!s.glass){if(active!=="overview")configure("overview")}poseDoors(src,s??{});w.apply(s);visibility();scene.updateMatrixWorld(true)}
 const frame=()=>({outer:part(src.outer),glass:part(src.glass),grip:part(src.grip),latch:part(src.latch),samples:Object.fromEntries(Object.entries(w.bodies).map(([k,v])=>[k,part(v)]))});
 function fail(s,error){motion.cancel();receipt=null;frames=[];try{canonical(s);requireDraw();onFault({recovered:true,error:error.message})}catch{visualFault=true;onFault({recovered:false,error:error.message})}}
 function setState(s,animate=true,op=null){
  const previous=current;motion.cancel();receipt=null;frames=[];
  if(!ready()){canonical(s);return false}
  try{
   const can=!!(animate&&s&&previous&&["outer","glass"].includes(op));
   if(can&&POSES[active].mode==="historical")configure("overview");
   canonical(s);if(!can){requireDraw();return true}
   const path=[Number(previous[op]),Number(s[op])],apply=f=>poseDoors(src,s,{outer:op==="outer"?f:Number(s.outer),glass:op==="glass"?f:Number(s.glass)});
   apply(path[0]);requireDraw();frames.push({phase:0,...frame()});
   motion.startOrdered(1,460,(_j,f)=>{apply(path[0]+(path[1]-path[0])*f);scene.updateMatrixWorld(true);requireDraw();if(f===1)frames.push({phase:1,...frame()})},()=>{canonical(s);requireDraw();receipt={operation:op,path: path.map(v=>v*DOOR_DEG[op]),units:"authored illustrative degrees, not measured travel",frames:frames.slice(),authoredDry:true,notPhysicalTiming:true};queueMicrotask(()=>{if(!motion.busy&&current===s)onSettled()})},error=>fail(s,error));return !visualFault;
  }catch(error){if(s&&ready())fail(s,error);return false}
 }
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed source view");if(!current||n==="grip"&&current.outer||n==="openGrip"&&!current.outer||n==="openLatch"&&!current.glass)return false;configure(n);visibility();return resize()===true}
 function theme(n){const a=palette[n]??palette.dark;scene.background=new T.Color(a.bg);floor.material.color.set(a.floor);grid.material.color.set(a.grid);render()}
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.x)*2/b.width-1,1-(e.clientY-b.y)*2/b.height),camera);scene.updateMatrixWorld(true);const hit=firstHit(ray,g,w.root,[h.root,label,referenceLabel,historicalLabel,...Object.values(rulers)]);if(hit)onInput(hit)});
 orbit.addEventListener("change",()=>{if(!suppressOrbit)render()});new ResizeObserver(()=>resize()).observe(canvas);
 configure("overview");canonical(null);theme("dark");resize();
 function metrics(){scene.updateMatrixWorld(true);const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),b=canvas.getBoundingClientRect(),known=!!current,q=POSES[active];return{known,contextReady:ready(),sourceTriangles:43768,historicalTriangles:11918,sourceRoot:known?part(g.root):null,source:known?{...frame(),shelves:src.shelves.map(part),display:part(src.display),pane:part(src.pane),closed:src.closed,chamber:src.chamber}:null,historical:known?{body:part(h.root),translation:src.translation,sourceBounds:src.origArchive}:null,scaleVisible:known?{pose:active,amountMm:q.ruler,sceneLengthM:q.ruler/1000}:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[b.x,b.y,b.width,b.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,l=[0,0,0]){return current?projectVisible(scene,camera,n,l,canvas.getBoundingClientRect()):null}
 function withdraw(){motion.cancel();receipt=null;frames=[];canonical(null)}
 return Object.freeze({setState,pose,theme,metrics,project,withdraw,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;frames=[];canonical(current)},restore(){lost=false;visualFault=false;canonical(current);requireDraw();resize()}})
}
