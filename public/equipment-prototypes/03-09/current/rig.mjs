import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {CARRIERS,FILM} from "./state.mjs";
export {T};
const decoder=new TextDecoder(), req=(v,msg)=>{if(!v)throw Error(msg)};
export const ROOT="Original_MiniMite_documentary_source";
const palette={dark:{bg:0x26231e,floor:0x302c26,grid:0x796a52},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes){
 const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");
 const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB chunks");
 const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===57&&j.meshes.length===16&&j.materials.length===24&&!j.images,"Unexpected original Mini-Mite documentary model");
 return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))};
}
export function makeGeometry(original){
 const {json:j,binary}=parseGLB(original),geos=new Map(),mats=new Map(),root=new T.Group();root.name=ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected direct accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const name={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(name,"Unexpected direct attribute");g.setAttribute(name,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.baseColorTexture&&!p.metallicRoughnessTexture&&!m.normalTexture,"Unexpected source texture");const v=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide});if(m.emissiveFactor)v.emissive.setRGB(...m.emissiveFactor);mats.set(i,v);return v}
 const nodes=j.nodes.map(n=>{const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=n.name;a.name=n.name+"_"+a.material.name;o.add(a)}o.name=n.name;o.userData.sourceNode=n.name;if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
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


const ink=0xf0d9ad,noRay=()=>{};
export const POSES=Object.freeze({
 overall:{position:[.92,.72,1.2],target:[.07,.18,.025],width:.92},front:{position:[.07,.18,1.2],target:[.07,.18,.025],width:.92},rear:{position:[.07,.18,-1.2],target:[.07,.18,.025],width:.92},side:{position:[1.2,.18,.025],target:[.07,.18,.025],width:.92},plan:{position:[.07,1.5,.02501],target:[.07,.18,.025],width:.92},cabinet:{position:[.48,.62,.76],target:[0,.19,0],width:.62},gauge:{position:[.43,.24,.66],target:[.285,.065,.11],width:.22},film:{position:[-.35,.28,.60],target:[-.32,.045,.115],width:.16},controller:{position:[0,.08,.72],target:[.012,.08,.139],width:.29}
});
export const CARRIER_INFO=Object.freeze({small:{name:"Carrier_small_pose",body:"Carrier_small",rest:[.246,.027,.127]},touch:{name:"Carrier_touch_pose",body:"Carrier_touch",rest:[.289,.027,.127]},large:{name:"Carrier_large_pose",body:"Carrier_large",rest:[.332,.027,.127]}});
export function sourceParts(g){return {lid:g.get("Documentary_upper_shell"),carriers:Object.fromEntries(CARRIERS.map(k=>[k,g.get(CARRIER_INFO[k].name)])),body:Object.fromEntries(CARRIERS.map(k=>[k,g.get(CARRIER_INFO[k].body)])),rim:g.get("Blind_gauge_rim"),base:g.get("Exterior_base_406x279")}}
export function dryPath(k,marker,returning=false){
 req(CARRIERS.includes(k)&&Array.isArray(marker)&&marker.length===3&&marker[0]===.285&&marker[1]===.072&&marker[2]===(k==="small"?.088:.114),"Unknown authored marker");
 const rest=CARRIER_INFO[k].rest,paths=[rest,[rest[0],.072,.127],[rest[0],.072,.160],[.285,.072,.160],marker];return (returning?paths.slice().reverse():paths).map(v=>v.slice())
}
const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
export const PANEL_LAYER_OFFSETS=Object.freeze({Blue_controller_facade:.0005,Inactive_controller_bezel:.001,Inactive_upper_screen:.0015,Inactive_lower_screen:.0015,Decorative_blank_switch:.001});
export function createPanelLayers(g){const layers=Object.entries(PANEL_LAYER_OFFSETS).map(([n,z])=>({o:g.get(n),z,original:g.get(n).position.clone()}));return active=>{for(const l of layers){l.o.position.copy(l.original);if(active)l.o.position.z+=l.z}g.root.updateMatrixWorld(true);return layers.map(l=>({name:l.o.name,original:l.original.toArray(),current:l.o.position.toArray(),authoredOffsetM:active?l.z:0}))}}
export function sourceHit(ray,g,blocks=[]){
 g.root.updateMatrixWorld(true);const a=ray.intersectObject(g.root,true).find(h=>visible(h.object)),b=ray.intersectObjects(blocks,true).find(h=>visible(h.object));
 if(b&&(!a||b.distance<a.distance))return{node:b.object.name,material:null,action:null,blocked:true,point:b.point.toArray()};
 if(!a)return null;const node=a.object.userData.sourceNode,material=a.object.material?.name??null;
 const k=CARRIERS.find(k=>CARRIER_INFO[k].body===node),normal=a.face?.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(a.object.matrixWorld)).normalize(),operatorFront=normal?.z>.999;const action=(node==="Cover_front_plate"||node==="Cover_406x279")&&operatorFront?"cutaway":node==="Blind_gauge_rim"?"check":k?"select":null;
 return {node,material,action,p:k||null,blocked:!action,point:a.point.toArray()}
}
export function filmScale(c,report){const nm=report?.hypotheticalFinalNm??c.initialNm;return {lengthM:.020,widthM:.016,displayThicknessM:nm/1e9*100,thicknessNm:nm,yExaggeration:100}}
function label(text,w,h,font=70){const c=document.createElement("canvas");c.width=640;c.height=150;const x=c.getContext("2d");x.fillStyle="#24211c";x.fillRect(0,0,640,150);x.strokeStyle="#cdb68b";x.lineWidth=4;x.strokeRect(4,4,632,142);x.fillStyle="#f0d9ad";x.font="bold "+font+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(text,320,75,600);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}));o.name="Authored_label_"+text;return o}
export const scaleName=(pose,mm,part)=>"Authored_scale_"+pose+"_"+mm+"mm_"+part;
function ruler(pose,mm){const group=new T.Group();group.name=scaleName(pose,mm,"group");const m=mm/1000,w=pose==="film"?.052:pose==="gauge"?.072:pose==="controller"?.104:.145,h=w*.37;
 const bg=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0x24211c,toneMapped:false,side:T.DoubleSide}));bg.position.y=h*.13;bg.name=scaleName(pose,mm,"board");group.add(bg);
 const line=(n,x,y,a,b)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,.0004),new T.MeshBasicMaterial({color:ink,toneMapped:false}));o.name=scaleName(pose,mm,n);o.position.set(x,y,.0005);group.add(o)};
 line("bar",0,-h*.1,m,.0012);line("tick_left",-m/2,-h*.1,.0012,h*.17);line("tick_right",m/2,-h*.1,.0012,h*.17);
 const unit=label(mm+" mm",w*.92,h*.40,82);unit.name=scaleName(pose,mm,"label");unit.position.set(0,h*.32,.001);group.add(unit);return group
}
export function projectVisible(scene,camera,n,local,rect){scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const q=o.localToWorld(new T.Vector3(...local)).project(camera);return [rect.x+(q.x+1)*rect.width/2,rect.y+(1-q.y)*rect.height/2,q.z]}
// Install on the actual renderer instance *after* the publisher's attached
// constructor returns. Its deferred theme redraw calls this dynamic method.
export function installFinalRenderGuard(renderer,permit){
 const attached=renderer.render.bind(renderer);let active=false;
 renderer.render=function(...args){
  if(active)return false;
  active=true;
  try{if(permit()!==true)return false;attached(...args);return true}
  finally{active=false}
 };
}
export function createRig(canvas,model,machine,onInput,onFault=()=>{},beforeDraw=()=>true){
 const g=makeGeometry(model),{root,get}=g,p=sourceParts(g),panelLayers=createPanelLayers(g),scene=new T.Scene();scene.add(root);let panelReceipt=panelLayers(false);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const hemi=new T.HemisphereLight(0xf2e4cf,0x8a98a1,1.85);scene.add(hemi);const key=new T.DirectionalLight(0xfff4df,2.2);key.position.set(-.7,1.3,1.2);scene.add(key);const fill=new T.DirectionalLight(0xe2effe,1.10);fill.position.set(.8,.7,-1);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;floor.raycast=noRay;scene.add(floor);
 const grid=new T.GridHelper(1.4,28,palette.dark.grid,palette.dark.grid);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.14;grid.raycast=noRay;scene.add(grid);
 const authored=new T.Group();authored.name="Authored_independent_film_teaching";scene.add(authored);
 const box=(n,w,h,d,x,y,z,color)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.62,metalness:.22}));mesh.name=n;mesh.position.set(x,y,z);authored.add(mesh);return mesh};
 const base=box("Authored_film_station_base",.11,.010,.095,-.32,.005,.12,0x4b4841);
 const substrate=box("Authored_film_substrate",.020,.002,.016,-.32,.011,.12,0xaaa39a);
 const layer=box("Authored_hypothetical_film",.020,1,.016,-.32,.012,.12,0xb68b42);
 const titles={cabinet:label("DOCUMENTARY / UNPOWERED",.18,.038,58),controller:label("INACTIVE / LAYERS SPACED",.17,.033,56),gauge:label("NON-OEM Ø22 mm",.085,.022,68),film:label("HYPOTHETICAL FILM ×100 Y",.075,.023,53)};
 const rulers={cabinet:ruler("cabinet",100),controller:ruler("controller",50),gauge:ruler("gauge",20),film:ruler("film",20)};
 for(const o of [...Object.values(titles),...Object.values(rulers)])scene.add(o);
 const camera=new T.OrthographicCamera(-.46,.46,.40,-.40,.0002,10),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=8;
 let current=null,report=null,active="overall",width=.92,lost=false,visualFault=false,down=null,receipt=null,frames=[],themeName="dark";
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function annotations(){for(const [k,v] of Object.entries(rulers))v.visible=!!current&&active===k;for(const [k,v] of Object.entries(titles))v.visible=!!current&&active===k;
 const axis=new T.Vector3().subVectors(camera.position,orbit.target).normalize(),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
 const r=rulers[active],t=titles[active],vertical=width/Math.max(.5,canvas.getBoundingClientRect().width/canvas.getBoundingClientRect().height);if(r?.visible){r.position.copy(orbit.target).addScaledVector(axis,.33).addScaledVector(up,-vertical*.37);r.quaternion.copy(camera.quaternion)}if(t?.visible){t.position.copy(orbit.target).addScaledVector(axis,.33).addScaledVector(up,vertical*.37);t.quaternion.copy(camera.quaternion)}}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();return renderer.render(scene,camera)===true&&ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function canonical(s,r){current=s;report=r;root.visible=!!s;p.lid.visible=!!s&&!s.cutaway;for(const k of CARRIERS)p.carriers[k].visible=!!s;authored.visible=!!s;
  if(s){for(const x of machine.poses(s)){get(x.node).position.fromArray(x.positionM)}const q=filmScale(s.filmConfig,r);layer.scale.y=q.displayThicknessM;layer.position.y=.012+q.displayThicknessM/2}root.updateMatrixWorld(true);annotations()}
 const partRow=o=>({name:o.name,uuid:o.uuid,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),parent:o.parent?.name,visible:visible(o)});
 const bounds=o=>{o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o);return [b.min.toArray(),b.max.toArray()]};
 function bodies(){return Object.fromEntries(CARRIERS.map(k=>[k,{pose:partRow(p.carriers[k]),body:{...partRow(p.body[k]),bounds:bounds(p.body[k]),vertices:p.body[k].geometry.attributes.position.count,indices:p.body[k].geometry.index.count}}]))}
 function fail(s,r,e){motion.cancel();let recovered=false,secondary="";try{canonical(s,r);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,r,animate=true,op=null){motion.cancel();try{const old=current;receipt=null;frames=[];canonical(s,r);if(!s||!old||!animate||!["check","return"].includes(op))return render();
 const k=s.selected,marker=(op==="check"?machine.poses(s):machine.poses(old)).find(x=>x.node===CARRIER_INFO[k].name).positionM,path=dryPath(k,marker,op==="return"),o=p.carriers[k];
 o.position.fromArray(path[0]);root.updateMatrixWorld(true);requireRender();frames.push({phase:0,position:o.position.toArray(),bodies:bodies()});
 motion.startOrdered(path.length-1,160,(i,f)=>{f===1?o.position.fromArray(path[i+1]):o.position.fromArray(path[i]).lerp(new T.Vector3(...path[i+1]),f);root.updateMatrixWorld(true);requireRender();if(f===1)frames.push({phase:i+1,position:o.position.toArray(),bodies:bodies()})},()=>{canonical(s,r);requireRender();receipt={operation:op,carrier:k,authoredDry:true,path,frames:frames.slice()}},e=>{receipt=null;fail(s,r,e)});return !visualFault
 }catch(e){return fail(s,r,e)}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed camera");active=n;panelReceipt=panelLayers(n==="controller");const q=POSES[n];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;orbit.update();resize()}
 function theme(v){themeName=Object.hasOwn(palette,v)?v:"dark";const q=palette[themeName];scene.background=new T.Color(q.bg);floor.material.color.setHex(q.floor);if(grid.geometry.attributes.color){const c=new T.Color(q.grid),a=grid.geometry.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true}render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);scene.updateMatrixWorld(true);const h=sourceHit(ray,g,[authored,...Object.values(titles),...Object.values(rulers)]);if(h)onInput(h)});
 function metrics(){root.updateMatrixWorld(true);const known=!!current,gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),r=canvas.getBoundingClientRect();return {known,contextReady:ready(),sourceTriangles:triangleCount(root),sourceRoot:known?root.uuid:null,panelDisplayLayers:known?panelReceipt:null,bodies:known?bodies():null,lid:known?partRow(p.lid):null,film:known?{id:FILM,substrate:partRow(substrate),layer:{...partRow(layer),bounds:bounds(layer)},...filmScale(current.filmConfig,report)}:null,scaleVisible:known&&rulers[active]?.visible?({cabinet:100,controller:50,gauge:20,film:20}[active]):null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[r.x,r.y,r.width,r.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,local=[0,0,0]){return current?projectVisible(scene,camera,n,local,canvas.getBoundingClientRect()):null}
 theme("dark");pose("overall");canonical(null,null);render();
 function withdraw(){motion.cancel();receipt=null;frames=[];down=null;canonical(null,null)}
 return {setState,pose,theme,metrics,project,withdraw,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;try{canonical(current,report)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current,report);requireRender();resize()}}
}
