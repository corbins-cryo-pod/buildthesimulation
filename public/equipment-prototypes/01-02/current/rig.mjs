import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {drawPotential,drawBoundary} from "./map.mjs";
export {T};
const decoder=new TextDecoder(), req=(v,msg)=>{if(!v)throw Error(msg)};
export const ROOT="Original_BTS_MULTIPHYSICS_source";
const palette={dark:{bg:0x26231e,floor:0x302c26,grid:0x796a52},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes){
 const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");
 const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB chunks");
 const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===13&&j.meshes.length===13&&j.materials.length===14&&!j.images,"Unexpected original multiphysics console model");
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


export const SCREENS=Object.freeze({main:{source:"main_screen",center:[-.26,1.142,-.1712],width:.515,height:.292},reference:{source:"reference_screen",center:[.305,1.105,-.1712],width:.417,height:.242}});
export const PRESS_DEPTH=.002,TURN_RADIANS=Math.PI/6;
export const SLAB=Object.freeze({centerX:.443,centerZ:.192,bottomY:.85,sourceL:.04,sourceH:.02,sourceD:.01,electrodeThickness:.004,electrodeOvershootY:.001,electrodeOvershootZ:.002});
export const POSES=Object.freeze({
 overall:{position:[1.8,1.7,2.4],target:[0,.66,0],width:2.24},front:{position:[0,.66,2.4],target:[0,.66,0],width:2.24},rear:{position:[0,.66,-2.4],target:[0,.66,0],width:2.24},side:{position:[2.4,.66,0],target:[0,.66,0],width:2.24},plan:{position:[0,2.7,.00002],target:[0,.6,0],width:2.24},installation:{position:[-1.8,1.7,2.4],target:[0,.66,0],width:2.24},
 main:{position:[-.26,1.142,1.6],target:[-.26,1.142,-.174],width:.72},reference:{position:[.305,1.105,1.6],target:[.305,1.105,-.174],width:.61},keys:{position:[.02,1.65,.34],target:[.02,.817,.19],width:.28},switch:{position:[.596,1.65,.36],target:[.596,.84,.20],width:.26},slab:{position:[.65,1.25,.88],target:[.443,.88,.192],width:.36}
});
const noRay=()=>{},ink=0xf0d9ad;
function primitive(o,material){const p=o.isMesh?[o]:o.children;const mesh=p.find(v=>v.isMesh&&v.material.name===material);req(mesh,"Missing source primitive "+o.name+"/"+material);return mesh}
export function sourceParts(g){const get=g.get;return {lamp:primitive(get("keypad_mesh"),"lamp"),switchRed:primitive(get("terminal_switch"),"red"),switchMark:primitive(get("terminal_switch"),"silver"),slab:get("slab"),gold:get("electrodes")}}
export function createDryControls(p){const switchParts=[p.switchRed,p.switchMark],baseLamp=p.lamp.position.clone(),baseSwitch=switchParts.map(o=>o.quaternion.clone());return (n,depth)=>{req(Number.isFinite(depth)&&depth>=0&&depth<=1,"Invalid dry control interpolation");if(n==="grid"){p.lamp.position.copy(baseLamp);p.lamp.position.y-=PRESS_DEPTH*depth}else if(n==="reverse"){switchParts.forEach((o,i)=>{o.quaternion.copy(baseSwitch[i]);o.rotateY(TURN_RADIANS*depth)})}else throw Error("Unknown dry control")}}
export function sourceHit(ray,g,{blocks=[],insets=[]}={}){
 g.root.updateMatrixWorld(true);const visible=h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true};
 const h=ray.intersectObject(g.root,true).find(visible),annotation=ray.intersectObjects(blocks,true).find(visible),inset=ray.intersectObjects(insets,true).find(visible);
 const blocker=(h,why)=>({node:h.object.name,material:null,action:null,blocked:true,reason:why,point:h.point.toArray()});
 if(annotation&&(!h||annotation.distance<h.distance)&&(!inset||annotation.distance<inset.distance))return blocker(annotation,"Visible authored annotation");
 if(inset&&(!h||inset.distance<h.distance)){const source=inset.object.userData.displaySource;if(!h||h.object.userData.sourceNode!==source||h.object.material?.name!=="blue")return blocker(inset,"Inset is not aligned with visible source face")}
 if(!h)return null;const n=h.object.userData.sourceNode??h.object.name,material=h.object.material?.name??null;
 const action=n==="main_screen"&&material==="blue"?"run":n==="keypad_mesh"&&material==="lamp"?"grid":n==="terminal_switch"&&["red","silver"].includes(material)?"reverse":null;
 return {node:n,material,action,blocked:!action,point:h.point.toArray()}
}
// Adapt only the original source meshes to the typed virtual input dimensions.
// Default source topological mesh/vertex identity is retained; no physical fit.
export function slabBounds(c){const L=c.lengthMm/1000,H=c.heightMm/1000,D=c.depthMm/1000,{centerX:x,centerZ:z,bottomY:y,electrodeThickness:t,electrodeOvershootY:oy,electrodeOvershootZ:oz}=SLAB;
 return {slab:[[x-L/2,y,z-D/2],[x+L/2,y+H,z+D/2]],left:[[x-L/2-t,y-oy,z-D/2-oz],[x-L/2,y+H+oy,z+D/2+oz]],right:[[x+L/2,y-oy,z-D/2-oz],[x+L/2+t,y+H+oy,z+D/2+oz]]}
}
export function adaptSpecimen(parts,c){
 const slab=parts.slab,gold=parts.gold;if(!slab.userData.originalPositions){
  for(const o of [slab,gold]){o.geometry=o.geometry.clone();o.userData.originalPositions=o.geometry.attributes.position.array.slice()}
 }
 const bounds=slabBounds(c),sourceDefault=c.lengthMm===40&&c.heightMm===20&&c.depthMm===10,{centerX:x}=SLAB;
 // Normalize exact source Float32 endpoints before mapping. Scaling nominal
 // decimal coordinates would amplify source sub-micrometre round-off at 120 mm.
 // At the original dimensions, restore the exact original Float32 bytes.
 const box=points=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const p of points)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}return [lo,hi]};
 const triples=b=>Array.from({length:b.length/3},(_,i)=>[b[i*3],b[i*3+1],b[i*3+2]]);
 function remap(v,from,to){return v.map((n,i)=>to[0][i]+(to[1][i]-to[0][i])*(n-from[0][i])/(from[1][i]-from[0][i]))}
 function update(o,fn){const a=o.geometry.attributes.position,b=o.userData.originalPositions,pts=triples(b);for(let i=0;i<a.count;i++)a.setXYZ(i,...(sourceDefault?pts[i]:fn(pts[i],pts)));a.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}
 const originalSlab=box(triples(slab.userData.originalPositions)),gp=triples(gold.userData.originalPositions),originalLeft=box(gp.filter(v=>v[0]<x)),originalRight=box(gp.filter(v=>v[0]>=x));
 update(slab,v=>remap(v,originalSlab,bounds.slab));
 update(gold,v=>v[0]<x?remap(v,originalLeft,bounds.left):remap(v,originalRight,bounds.right));
 return bounds;
}
function meshBounds(o){o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o);return [b.min.toArray(),b.max.toArray()]}
function label(text,w,h,font=55){const c=document.createElement("canvas");c.width=640;c.height=150;const ctx=c.getContext("2d");ctx.fillStyle="#24211c";ctx.fillRect(0,0,640,150);ctx.strokeStyle="#cdb68b";ctx.lineWidth=4;ctx.strokeRect(4,4,632,142);ctx.fillStyle="#f0d9ad";ctx.font="bold "+font+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,320,75,600);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name="Authored_label_"+text;return o}
export const scaleName=(pose,mm,part)=>"Authored_scale_"+pose+"_"+mm+"mm_"+part;
export function scalePlate(pose,mm){const group=new T.Group();group.name=scaleName(pose,mm,"group");const length=mm/1000,bg=new T.Mesh(new T.PlaneGeometry(.145,.055),new T.MeshBasicMaterial({color:0x24211c,toneMapped:false,side:T.DoubleSide}));bg.position.y=.008;bg.name=scaleName(pose,mm,"board");group.add(bg);
 const stroke=(n,x,y,w,h)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,.0004),new T.MeshBasicMaterial({color:ink,toneMapped:false}));o.position.set(x,y,.0005);o.name=scaleName(pose,mm,n);group.add(o);return o};
 stroke("bar",0,-.006,length,.0014);stroke("tick_left",-length/2,-.006,.0015,.008);stroke("tick_right",length/2,-.006,.0015,.008);const unit=label(mm+" mm / console",.132,.021,55);unit.name=scaleName(pose,mm,"label");unit.position.set(0,.018,.001);group.add(unit);return group}
export function projectVisible(scene,camera,n,local,rect){scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o)return null;for(let a=o;a;a=a.parent)if(!a.visible)return null;const q=o.localToWorld(new T.Vector3(...local)).project(camera);return [rect.x+(q.x+1)*rect.width/2,rect.y+(1-q.y)*rect.height/2,q.z]}
export function createRig(canvas,model,onInput,onFault=()=>{},beforeDraw=()=>true){
 const g=makeGeometry(model),{root,get}=g,p=sourceParts(g),scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 scene.add(new T.HemisphereLight(0xf2e4cf,0x8a98a1,1.8));const key=new T.DirectionalLight(0xfff4df,2.05);key.position.set(-1,2.4,2.2);scene.add(key);const fill=new T.DirectionalLight(0xe2effe,1.1);fill.position.set(1.5,1.5,-1.4);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;floor.raycast=noRay;scene.add(floor);
 const grid=new T.GridHelper(6,48,palette.dark.grid,palette.dark.grid);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.15;grid.raycast=noRay;scene.add(grid);
 const screenParts=Object.fromEntries(Object.entries(SCREENS).map(([k,v])=>{const cv=document.createElement("canvas");cv.width=1000;cv.height=570;const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const screen=new T.Mesh(new T.PlaneGeometry(v.width,v.height),new T.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name="Authored_"+k+"_inset";screen.position.fromArray(v.center);screen.userData.displaySource=v.source;scene.add(screen);return[k,{cv,tex,screen}]}));
 const scales={main:scalePlate("main",50),reference:scalePlate("reference",50),keys:scalePlate("keys",20),switch:scalePlate("switch",20),slab:scalePlate("slab",50)};for(const s of Object.values(scales))scene.add(s);
 // Authored operation labels, clearly distinguished from source/OEM legends.
 const labels={keys:label("GRID / CENTER KEY",.117,.024,61),switch:label("REVERSE / MOMENTARY",.131,.024,56),slab:label("SYNTHETIC SLAB / +X →",.145,.026,54)};
 for(const o of Object.values(labels))scene.add(o);
 // Rebase red and silver primitives around the original selector axis without
 // changing source geometry. Rotation is authored, momentary, dry only.
 const switchParts=[p.switchRed,p.switchMark],controlPose=createDryControls(p);
 const originalMaterial=p.slab.material,potentialMaterial=originalMaterial.clone();potentialMaterial.vertexColors=true;potentialMaterial.color.set(0xffffff);
 const camera=new T.OrthographicCamera(-1.12,1.12,.85,-.85,.0002,20),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=8;
 let current=null,result=null,active="overall",width=2.24,lost=false,visualFault=false,down=null,themeName="dark",receipt=null,frames=[];
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 function screens(){drawPotential(screenParts.main.cv,current,result,themeName,false);drawBoundary(screenParts.reference.cv,current,result,themeName,false);for(const q of Object.values(screenParts))q.tex.needsUpdate=true}
 function annotations(){for(const k in scales)scales[k].visible=!!current&&active===k;for(const k in labels)labels[k].visible=!!current&&active===k;
  const axis=new T.Vector3().subVectors(camera.position,orbit.target).normalize(),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion),front=active==="main"||active==="reference";
  const s=scales[active];if(s?.visible){s.position.copy(orbit.target).addScaledVector(axis,front?.3:.40).addScaledVector(up,front?-.195:active==="slab"?-.116:-.086);s.quaternion.copy(camera.quaternion)}
  const label=labels[active];if(label?.visible){label.position.copy(orbit.target).addScaledVector(axis,.4).addScaledVector(up,active==="slab"?.118:.087);label.quaternion.copy(camera.quaternion)}
 }
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function tint(s,r){if(!s||!r){p.slab.material=originalMaterial;return}const a=p.slab.geometry.attributes.position,co=new Float32Array(a.count*3),left=new T.Color("#45636d"),right=new T.Color("#d4ab64"),equal=new T.Color("#718c84"),min=Math.min(s.config.leftV,s.config.rightV),max=Math.max(s.config.leftV,s.config.rightV),b=slabBounds(s.config).slab;
  for(let i=0;i<a.count;i++){const t=Math.max(0,Math.min(1,(a.getX(i)-b[0][0])/(b[1][0]-b[0][0]))),v=s.config.leftV+(s.config.rightV-s.config.leftV)*t,c=min===max?equal:left.clone().lerp(right,Math.max(0,Math.min(1,(v-min)/(max-min))));co.set([c.r,c.g,c.b],i*3)}p.slab.geometry.setAttribute("color",new T.BufferAttribute(co,3));p.slab.material=potentialMaterial
 }
 function canonical(s,r){current=s;result=r;controlPose("grid",0);controlPose("reverse",0);p.slab.visible=p.gold.visible=!!s;if(s)adaptSpecimen(p,s.config);tint(s,r);root.updateMatrixWorld(true);screens();annotations()}
 const partRow=o=>({name:o.name,material:o.material.name,uuid:o.uuid,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),parent:o.parent.name});
 function controlReceipt(n){return (n==="grid"?[p.lamp]:n==="reverse"?switchParts:[]).map(partRow)}
 function specimenReceipt(){const pos=p.gold.geometry.attributes.position,left=[],right=[];p.gold.updateMatrixWorld(true);for(let i=0;i<pos.count;i++){const point=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(p.gold.matrixWorld);(point.x<SLAB.centerX?left:right).push(point)}const face=pts=>{const b=new T.Box3().setFromPoints(pts);return [b.min.toArray(),b.max.toArray()]};
  const topology=o=>({vertices:o.geometry.attributes.position.count,indices:o.geometry.index?.count??null});return {slab:{...partRow(p.slab),bounds:meshBounds(p.slab),...topology(p.slab)},electrodes:{...partRow(p.gold),bounds:meshBounds(p.gold),left:face(left),right:face(right),...topology(p.gold)}}}
 function fail(s,r,e){motion.cancel();let recovered=false,secondary="";try{canonical(s,r);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,r,animate=true,pressed=null){motion.cancel();try{const old=current;receipt=null;frames=[];canonical(s,r);if(!s||!old||!animate||!["grid","reverse"].includes(pressed))return render();
  requireRender();frames.push({phase:"rest",parts:controlReceipt(pressed),specimen:specimenReceipt()});let failed=false;
  motion.startOrdered(2,155,(i,f)=>{controlPose(pressed,i===0?f:1-f);root.updateMatrixWorld(true);requireRender();if(f===1)frames.push({phase:i===0?"actuated":"released",parts:controlReceipt(pressed),specimen:specimenReceipt()})},()=>{canonical(s,r);requireRender();receipt={control:pressed,depthM:pressed==="grid"?PRESS_DEPTH:null,turnRad:pressed==="reverse"?TURN_RADIANS:null,frames:frames.slice()}},e=>{failed=true;receipt=null;fail(s,r,e)});return !failed&&!visualFault
 }catch(e){return fail(s,r,e)}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed camera");active=n;const q=POSES[n];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;orbit.update();resize()}
 function theme(v){themeName=Object.hasOwn(palette,v)?v:"dark";const p=palette[themeName];scene.background=new T.Color(p.bg);floor.material.color.setHex(p.floor);if(grid.geometry.attributes.color){const c=new T.Color(p.grid),a=grid.geometry.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true}screens();render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);scene.updateMatrixWorld(true);const h=sourceHit(ray,g,{blocks:[...Object.values(scales),...Object.values(labels)],insets:Object.values(screenParts).map(q=>q.screen)});if(h)onInput(h)});
 function metrics(){root.updateMatrixWorld(true);const known=!!current,gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),r=canvas.getBoundingClientRect();return {known,contextReady:ready(),sourceTriangles:triangleCount(root),sourceRoot:known?root.uuid:null,screens:known?Object.fromEntries(Object.entries(screenParts).map(([k,v])=>[k,{uuid:v.screen.uuid,source:get(SCREENS[k].source).uuid,dimensions:[SCREENS[k].width,SCREENS[k].height]}])):null,controls:known?{grid:controlReceipt("grid"),reverse:controlReceipt("reverse")}:null,specimen:known?specimenReceipt():null,expectedBounds:known?slabBounds(current.config):null,configRevision:known?current.configRevision:null,solverRevision:known?current.solverRevision:null,solved:known?!!result:false,scaleVisible:known&&scales[active]?.visible?(["keys","switch"].includes(active)?20:50):null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[r.x,r.y,r.width,r.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,local=[0,0,0]){return current?projectVisible(scene,camera,n,local,canvas.getBoundingClientRect()):null}
 theme("dark");pose("overall");canonical(null,null);render();
 return {setState,pose,theme,metrics,project,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;try{canonical(current,result)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current,result);requireRender();resize()}}
}
