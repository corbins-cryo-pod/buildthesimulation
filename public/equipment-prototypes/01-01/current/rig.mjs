import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {drawMap} from "./map.mjs";
export {T};
const decoder=new TextDecoder(), req=(v,msg)=>{if(!v)throw Error(msg)};
export const ROOT="Original_BTS_MASK_CONSOLE_Mk_I_source";
const palette={dark:{bg:0x26231e,floor:0x302c26,grid:0x796a52},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes){
 const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");
 const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB chunks");
 const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===134&&j.meshes.length===127&&j.materials.length===9&&!j.images,"Unexpected original mask console model");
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


export const CRT=Object.freeze({center:[-.15000000596046448,.949999988079071,.14399998635053635],glassWidth:.35,glassHeight:.219,faceZ:.146499986294657,insetWidth:.334,insetHeight:.203,screenZ:.1473});
export const KEYS=Object.freeze({LAYER_PADS:["layer","pads"],LAYER_TRACES:["layer","traces"],RUN_CHECK:["check",null]});
export const SOURCE_PORTS=Object.freeze(["POWER","VIDEO","USB","LAN"]);
export const PRESS_DEPTH=.002;
export const POSES=Object.freeze({
 overall:{position:[1.7,1.55,2.2],target:[0,.57,0],width:2.05},front:{position:[0,.575,2.2],target:[0,.575,0],width:2.05},rear:{position:[0,.575,-2.2],target:[0,.575,0],width:2.05},side:{position:[2.2,.575,0],target:[0,.575,0],width:2.05},plan:{position:[0,2.55,.00002],target:[0,.5,0],width:2.05},installation:{position:[-1.7,1.55,2.2],target:[0,.57,0],width:2.05},
 crt:{position:[-.15,.95,1.5],target:[-.15,.95,.144],width:.52},keys:{position:[.245,1.55,.43],target:[.245,.769,.252],width:.34},keyboard:{position:[-.147,1.55,.42],target:[-.147,.76,.212],width:.58},rearIO:{position:[.467,.831,-1.5],target:[.467,.831,-.318],width:.34},arm:{position:[-.65,1.27,-.83],target:[-.15,.92,-.166],width:.59}
});
const noRay=()=>{},ink=0xf0d9ad;
export function sourceHit(ray,g){
 g.root.updateMatrixWorld(true);const first=ray.intersectObject(g.root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
 if(!first)return null;
 const node=first.object.userData.sourceNode??first.object.name,n=node.replace(/_legend$/,"");
 if(KEYS[n])return {node,source:node,key:n,action:KEYS[n],point:first.point.toArray()};
 if(SOURCE_PORTS.includes(n))return {node,source:node,key:n,action:["inspect",n+" source rear I/O, no actual connection modeled"],point:first.point.toArray()};
 if(node==="CRT_GLASS")return {node,source:node,key:node,action:["inspect","Original CRT glass; live authored DBU map, not vendor software"],point:first.point.toArray()};
 return {node,source:node,key:null,action:null,blocked:true,point:first.point.toArray()}
}
function label(text,w,h,font=57){
 const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.fillStyle="#24211c";ctx.fillRect(0,0,512,128);ctx.strokeStyle="#cdb68b";ctx.lineWidth=4;ctx.strokeRect(4,4,504,120);ctx.fillStyle="#f0d9ad";ctx.font="bold "+font+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,256,64,484);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name="Authored_label_"+text;o.raycast=noRay;return o
}
function scalePlate(mm){
 const group=new T.Group();group.name="Authored_"+mm+"mm_scale";const length=mm/1000,bg=new T.Mesh(new T.PlaneGeometry(.14,.055),new T.MeshBasicMaterial({color:0x24211c,toneMapped:false,side:T.DoubleSide}));bg.position.y=.008;bg.raycast=noRay;group.add(bg);
 const stroke=(n,x,y,w,h)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,.0004),new T.MeshBasicMaterial({color:ink,toneMapped:false}));o.position.set(x,y,.0005);o.name="Authored_"+mm+"mm_"+n;o.raycast=noRay;group.add(o);return o};
 stroke("bar",0,-.006,length,.0014);stroke("tick_left",-length/2,-.006,.0015,.008);stroke("tick_right",length/2,-.006,.0015,.008);
 const unit=label(mm+" mm / console",.124,.021,51);unit.position.set(0,.018,.001);group.add(unit);return group
}
export function createRig(canvas,model,onInput,onFault=()=>{},beforeDraw=()=>true){
 const g=makeGeometry(model),{root,get}=g,scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 scene.add(new T.HemisphereLight(0xf2e4cf,0x8a98a1,1.8));const key=new T.DirectionalLight(0xfff4df,2.05);key.position.set(-1,2.4,2.2);scene.add(key);const fill=new T.DirectionalLight(0xe2effe,1.1);fill.position.set(1.5,1.5,-1.4);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;floor.raycast=noRay;scene.add(floor);
 const grid=new T.GridHelper(6,48,palette.dark.grid,palette.dark.grid);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.15;grid.raycast=noRay;scene.add(grid);
 const screenCanvas=document.createElement("canvas");screenCanvas.width=1002;screenCanvas.height=609;const tex=new T.CanvasTexture(screenCanvas);tex.colorSpace=T.SRGBColorSpace;
 // Authored inner rectangular display lies inside the exact source rounded
 // 350 × 219 mm glass envelope; no claim of vendor active area.
 const screen=new T.Mesh(new T.PlaneGeometry(CRT.insetWidth,CRT.insetHeight),new T.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name="Authored_CRT_inner_display";screen.position.set(CRT.center[0],CRT.center[1],CRT.screenZ);screen.raycast=noRay;scene.add(screen);
 const labels=new T.Group();labels.name="Authored_source_key_labels";scene.add(labels);
 for(const [i,k] of Object.keys(KEYS).entries()){const o=label(["PADS","ROUTE","CHECK"][i],.046,.016,75);o.position.set(.195+.05*i,.777,.285);o.rotation.x=-Math.PI/2;labels.add(o)}
 const s50=scalePlate(50),s20=scalePlate(20);scene.add(s50,s20);
 const parts={};for(const n of Object.keys(KEYS)){parts[n]=[get(n),get(n+"_legend")].map(o=>({o,base:o.position.clone()}))}
 const camera=new T.OrthographicCamera(-1.025,1.025,.85,-.85,.0002,20),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=8;
 let current=null,result=null,active="overall",width=2.05,lost=false,visualFault=false,down=null,themeName="dark",receipt=null,frames=[];
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 function screenDraw(){drawMap(screenCanvas,current,result,themeName,false);tex.needsUpdate=true}
 function keyPose(n,depth){for(const q of parts[n]){q.o.position.copy(q.base);q.o.position.y-=depth}}
 function annotations(){
  labels.visible=!!current&&active==="keys";s50.visible=!!current&&active==="crt";s20.visible=!!current&&active==="keys";
  for(const o of [s50,s20])if(o.visible){o.position.copy(orbit.target);const axis=new T.Vector3().subVectors(camera.position,orbit.target).normalize(),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);o.position.addScaledVector(axis,.32).addScaledVector(up,active==="crt"?-.166:-.105);o.quaternion.copy(camera.quaternion)}
 }
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function canonical(s,r){current=s;result=r;for(const n of Object.keys(parts))keyPose(n,0);root.updateMatrixWorld(true);screenDraw();annotations()}
 function partReceipt(n){return parts[n].map(q=>({name:q.o.name,uuid:q.o.uuid,local:q.o.position.toArray(),world:q.o.getWorldPosition(new T.Vector3()).toArray(),parent:q.o.parent.name}))}
 function fail(s,r,e){motion.cancel();let recovered=false,secondary="";try{canonical(s,r);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,r,animate=true,pressed=null){motion.cancel();try{const old=current;receipt=null;frames=[];canonical(s,r);if(!s||!old||!animate||!Object.hasOwn(parts,pressed))return render();
  requireRender();frames.push({phase:"rest",parts:partReceipt(pressed)});
  let failed=false;motion.startOrdered(2,155,(i,f)=>{keyPose(pressed,PRESS_DEPTH*(i===0?f:1-f));root.updateMatrixWorld(true);requireRender();if(f===1)frames.push({phase:i===0?"pressed":"released",parts:partReceipt(pressed)})},()=>{canonical(s,r);requireRender();receipt={key:pressed,depthM:PRESS_DEPTH,frames:frames.slice()}},e=>{failed=true;receipt=null;fail(s,r,e)});return !failed&&!visualFault
 }catch(e){return fail(s,r,e)}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed camera");active=n;const q=POSES[n];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;orbit.update();resize()}
 function theme(v){themeName=Object.hasOwn(palette,v)?v:"dark";const p=palette[themeName];scene.background=new T.Color(p.bg);floor.material.color.setHex(p.floor);if(grid.geometry.attributes.color){const c=new T.Color(p.grid),a=grid.geometry.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true}screenDraw();render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);const h=sourceHit(ray,g);if(h)onInput(h)});
 function metrics(){root.updateMatrixWorld(true);const known=!!current,gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),r=canvas.getBoundingClientRect();return {known,sourceTriangles:triangleCount(root),sourceRoot:known?root.uuid:null,screenUUID:known?screen.uuid:null,glassUUID:known?get("CRT_GLASS").uuid:null,controls:known?Object.fromEntries(Object.keys(parts).map(n=>[n,partReceipt(n)])):null,layoutId:known?current.layout.sampleId:null,revision:known?current.layout.revision:null,layer:known?{...current.layer}:null,checked:known?!!result:false,scaleVisible:s50.visible?50:s20.visible?20:null,screenDimensions:known?[CRT.insetWidth,CRT.insetHeight]:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[r.x,r.y,r.width,r.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,local=[0,0,0]){if(!current)return null;scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o)return null;for(let a=o;a;a=a.parent)if(!a.visible)return null;const p=o.localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.x+(p.x+1)*r.width/2,r.y+(1-p.y)*r.height/2,p.z]}
 theme("dark");pose("overall");canonical(null,null);render();
 return {setState,pose,theme,metrics,project,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;try{canonical(current,result)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current,result);requireRender();resize()}}
}
