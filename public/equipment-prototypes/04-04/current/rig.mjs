import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
export {T};
const decode=new TextDecoder();
function glb(bytes){
 const v=new DataView(bytes);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength)throw Error("Invalid pinned GLB");
 const n=v.getUint32(12,true);
 if(v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+n,true)!==0x004e4942)throw Error("Unsupported pinned GLB chunks");
 return {json:JSON.parse(decode.decode(new Uint8Array(bytes,20,n))),binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))};
}
function meshReader({json:j,binary}){
 const geos=new Map(),mats=new Map();
 function accessor(index){
  const a=j.accessors[index],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  if(!Type||!n||a.sparse||a.normalized||(v.byteStride&&v.byteStride!==Type.BYTES_PER_ELEMENT*n))throw Error("Unexpected source accessor");
  return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n);
 }
 function geometry(primitive){
  if(geos.has(primitive))return geos.get(primitive);
  if(primitive.mode!==undefined&&primitive.mode!==4)throw Error("Unexpected primitive type");
  const g=new T.BufferGeometry();
  for(const [k,v] of Object.entries(primitive.attributes)){const name={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];if(!name)throw Error("Unexpected source attribute");g.setAttribute(name,accessor(v))}
  if(primitive.indices!==undefined)g.setIndex(accessor(primitive.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(primitive,g);return g;
 }
 function material(index){
  if(mats.has(index))return mats.get(index);
  const m=j.materials[index],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];
  if(p.baseColorTexture||p.metallicRoughnessTexture||m.normalTexture)throw Error("Unexpected material map in selected source");
  const mat=new T.MeshStandardMaterial({name:m.name||"source-material-"+index,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide});
  if(m.emissiveFactor)mat.emissive.setRGB(...m.emissiveFactor);
  mats.set(index,mat);return mat;
 }
 function node(n){
  let o=new T.Group();
  if(n.mesh!==undefined){const ps=j.meshes[n.mesh].primitives;
   if(ps.length===1)o=new T.Mesh(geometry(ps[0]),material(ps[0].material));
   else for(const p of ps)o.add(new T.Mesh(geometry(p),material(p.material)));
  }
  o.name=n.name;o.userData={sourceNode:n.name};
  if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
  else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}
  return o;
 }
 return {node};
}
export function makeGeometry(original){
 const source=glb(original),reader=meshReader(source),root=new T.Group();
 const nodes=source.json.nodes.map(n=>reader.node(n));
 for(let i=0;i<nodes.length;i++)for(const c of source.json.nodes[i].children||[])nodes[i].add(nodes[c]);
 for(const i of source.json.scenes[source.json.scene??0].nodes)root.add(nodes[i]);
 const get=name=>{const o=root.getObjectByName(name);if(!o)throw Error("Missing source part "+name);return o};
 root.updateMatrixWorld(true);return {root,get};
}
// rAF timestamps describe the start of a display frame, which can predate
// performance.now() measured by the event handler in that very frame.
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
 return Object.freeze({start,cancel:stop,get busy(){return busy}});
}
const colors={dark:{bg:0x262725,floor:0x34332e,grid:0x555149},light:{bg:0xe7e0d4,floor:0xd5cec1,grid:0x9f978b}};
export const POSES=Object.freeze({
 broad:{position:[2.6,2.1,3.2],target:[-.23,.86,.15],width:2.8},
 front:{position:[-.2,.85,3.5],target:[-.2,.85,0],width:2.8},
 side:{position:[3.6,.85,.10],target:[-.2,.85,.10],width:2.8},
 rear:{position:[-.2,.85,-3.5],target:[-.2,.85,0],width:2.8},
 chamber:{position:[.83,1.78,1.65],target:[-.25,1.10,.12],width:1.36},
 panel:{position:[-1.15,.83,1.9],target:[-1.15,.80,.73],width:.49},
 tray:{position:[-.8,1.34,1.02],target:[-1.15,.908,.50],width:.19}
});
const plank=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.67,metalness:.3}));
export function mapColor(nm){const t=Math.max(0,Math.min(1,(nm-100)/100));return [Math.round(83+137*t),Math.round(93+91*t),Math.round(101+23*t)]}
export function makeMapTexture(sampleData,canvas){
 const c=canvas.getContext("2d"),im=c.createImageData(sampleData.nx,sampleData.ny);
 for(let j=0;j<sampleData.ny;j++)for(let i=0;i<sampleData.nx;i++){
  const rgb=mapColor(sampleData.thicknessNm[j*sampleData.nx+i]);im.data.set([...rgb,255],4*((sampleData.ny-1-j)*sampleData.nx+i));
 }
 c.putImageData(im,0,0);
}
function labelTexture(w,h,draw){
 const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d"),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 return {tex,update:s=>{draw(ctx,w,h,s);tex.needsUpdate=true}};
}
export function createRig(canvas,{root,get},onAct,onFault=()=>{}){
 const scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.00015,25),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.35;orbit.maxZoom=80;
 scene.add(new T.HemisphereLight(0xf7efe1,0x877b68,2.6));
 for(const [x,y,z,p] of [[-2,4,4,3],[2,4,2,2],[1,4,-3,2.7]]){const l=new T.DirectionalLight(0xfff3df,p);l.position.set(x,y,z);scene.add(l)}
 // Neutral procedural room-light environment, not an imported facility.
 const env=document.createElement("canvas");env.width=256;env.height=128;const ec=env.getContext("2d"),grad=ec.createLinearGradient(0,0,0,128);grad.addColorStop(0,"#e4ddd1");grad.addColorStop(.42,"#b4b0a7");grad.addColorStop(.58,"#4f4d48");grad.addColorStop(1,"#34332f");ec.fillStyle=grad;ec.fillRect(0,0,256,128);ec.fillStyle="#f7eee0";ec.fillRect(32,15,60,28);ec.fillRect(149,22,65,34);
 const et=new T.CanvasTexture(env);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;scene.environment=et;scene.environmentIntensity=.6;
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({color:colors.dark.floor,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;scene.add(floor);
 const grid=new T.GridHelper(10,40,0xffffff,0xffffff);grid.material.color.setHex(colors.dark.grid);grid.material.toneMapped=false;grid.position.y=-.003;scene.add(grid);
 const door=get("Door_hinge_pivot"),tilt=get("Stage_tilt"),spin=get("Stage_spin"),shutter=get("Shutter_slide"),coupon=get("Coupon"),mask=get("Opaque_mask"),stagePoint=coupon.position.clone();
 const sourceMask=mask.position.clone();
 // Explicit authored transfer cradle wholly beside source cabinet. No
 // duplicate instrument, no hidden physical fixture or installed claim.
 const cradle=new T.Group();cradle.name="Authored_dry_cradle";cradle.position.set(-1.15,0,.50);root.add(cradle);
 const base=plank(.34,.045,.34,0x665e51);base.position.y=.025;base.name="Authored_cradle_base";cradle.add(base);
 const upright=plank(.08,.81,.08,0x858479);upright.position.y=.45;cradle.add(upright);
 const deck=plank(.30,.04,.30,0x8a8272);deck.position.y=.87;cradle.add(deck);
 const tray=plank(.092,.006,.072,0x8f7857);tray.position.y=.895;tray.name="Authored_transfer_tray";cradle.add(tray);
 const holder=new T.Group();holder.name="Authored_tray_coupon_mount";holder.position.y=.899;holder.rotation.x=Math.PI/2;cradle.add(holder);
 const trayPoint=new T.Vector3(0,0,-.0011);
 const mapCanvas=document.createElement("canvas");mapCanvas.width=64;mapCanvas.height=64;
 const mapTex=new T.CanvasTexture(mapCanvas);mapTex.colorSpace=T.SRGBColorSpace;mapTex.magFilter=T.NearestFilter;mapTex.minFilter=T.NearestFilter;
 const overlay=new T.Mesh(new T.PlaneGeometry(.998,.998),new T.MeshBasicMaterial({map:mapTex,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));overlay.name="Authored_synthetic_map_overlay";overlay.position.z=-.501;overlay.visible=false;coupon.add(overlay);
 const panelTex=labelTexture(1200,420,(c,w,h,s)=>{
  c.fillStyle="#27241e";c.fillRect(0,0,w,h);c.fillStyle="#eee0c7";c.font="bold 43px 'BTS Gothic',sans-serif";c.fillText("DRY DISPLAY • NOT OEM CONTROL",30,53);
  c.font="32px 'BTS Gothic',sans-serif";
  if(!s){c.fillText("SAVED COUPON UNKNOWN",30,116);c.fillText("NO DURABLE STATE RECOVERED",30,172);c.fillText("REFERENCE ONLY / INPUT HELD",30,235);return}
  c.fillText(s.sample.sampleId+" / MAP R"+s.sample.revision+" • "+s.custody.toUpperCase(),30,106);c.fillText("NO BEAM / NO VACUUM / NO PHYSICAL CHANGE",30,150);
  const acts=[s.door?"CLOSE DOOR":"OPEN DOOR",s.custody==="tray"?"PLACE":"RETURN",s.shutter?"CLOSE DISPLAY":"RETRACT DISPLAY","CALCULATE"];
  const enabled=[!s.shutter&&s.angle===0&&s.azimuth===0,s.door&&!s.shutter,!s.door&&s.custody==="stage",!s.door&&s.shutter&&s.custody==="stage"&&!s.result];
  acts.forEach((label,i)=>{c.fillStyle=enabled[i]&&!s.held?"#756146":"#4a4438";c.fillRect(24+i*294,260,276,120);c.fillStyle=enabled[i]&&!s.held?"#fff1d5":"#b3a58d";c.font="bold 40px 'BTS Gothic',sans-serif";c.fillText(label,34+i*294,335,252)});
 });
 const panel=new T.Mesh(new T.PlaneGeometry(.31,.109),new T.MeshBasicMaterial({map:panelTex.tex,side:T.FrontSide,toneMapped:false}));panel.name="Authored_teaching_panel";panel.position.set(0,.795,.163);cradle.add(panel);
 let current=null,width=2.8,lost=false,visualFault=false,cutaway=false,inspect=false;
 const shellNames=["Door_plate","Front_stage_feedthrough","Front_black_cap","Chamber_shell","Front_flange","Chamber_rear","Cabinet_back_panel","Cabinet_left_panel","Cabinet_top"];
 root.traverse(o=>{if(o.name.startsWith("Flange_bolt_"))shellNames.push(o.name)});
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:ready});
 function render(){if(!ready())return false;renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.3,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function viewParts(){for(const n of shellNames)get(n).visible=!cutaway;mask.visible=!!current&&current.custody==="stage"&&!inspect;overlay.visible=!!current?.result&&(inspect||current.custody==="tray");coupon.visible=!!current}
 function setPose(name){
  if(name==="stage"||name==="coupon"){
   cutaway=true;inspect=name==="coupon";viewParts();root.updateMatrixWorld(true);
   const focus=name==="coupon"&&current?coupon:spin,p=focus.getWorldPosition(new T.Vector3()),q=focus.getWorldQuaternion(new T.Quaternion());
   const v=new T.Vector3(.04,.055,-.12).applyQuaternion(q);camera.position.copy(p).add(v);orbit.target.copy(p);width=name==="coupon"?.028:.19;
  }else{
   const p=POSES[name];if(!p)throw Error("Unknown inspection pose");
   cutaway=name==="chamber";inspect=false;viewParts();camera.position.fromArray(p.position);orbit.target.fromArray(p.target);width=p.width;
  }
  camera.zoom=1;orbit.update();resize();
 }
 function theme(which){const c=colors[which]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 function axes(s){return [s?.door?-Math.PI*.64:0,(s?.angle??0)*Math.PI/180,-(s?.azimuth??0)*Math.PI/180,s?.shutter?-.41:-.19]}
 function placeAxes(v){door.rotation.y=v[0];tilt.rotation.y=v[1];spin.rotation.z=v[2];shutter.position.x=v[3]}
 const targetFor=s=>s?.custody==="stage"?{parent:spin,point:stagePoint}:{parent:holder,point:trayPoint};
 function readouts(s){current=s;viewParts();panelTex.update(s);if(s?.result){makeMapTexture(s.sample,mapCanvas);mapTex.needsUpdate=true}}
 function canonical(s){placeAxes(axes(s));const t=targetFor(s);t.parent.add(coupon);coupon.position.copy(t.point);coupon.quaternion.identity();root.updateMatrixWorld(true);readouts(s)}
 function failure(s,error){motion.cancel();let recovered=false,secondary="";
  try{canonical(s);requireRender();recovered=true}catch(e){secondary=e.message;visualFault=true}
  onFault(Object.freeze({recovered,message:error.message,secondary}));return false;
 }
 function setState(s,animate=true){
  motion.cancel();
  try{
   const prev=current,startAxes=[door.rotation.y,tilt.rotation.y,spin.rotation.z,shutter.position.x],endAxes=axes(s),target=targetFor(s);
   const oldPos=coupon.getWorldPosition(new T.Vector3()),oldQ=coupon.getWorldQuaternion(new T.Quaternion()),changing=coupon.parent!==target.parent;
   if(!s||!prev||!animate||s.held){canonical(s);return render()}
   readouts(s);const axisChange=startAxes.some((v,i)=>v!==endAxes[i]);
   if(!changing&&!axisChange){canonical(s);return render()}
   const settle=()=>{canonical(s);requireRender()};
   let step;
   if(changing){
    placeAxes(endAxes);root.updateMatrixWorld(true);
    const end=target.parent.localToWorld(target.point.clone()),endQ=target.parent.getWorldQuaternion(new T.Quaternion());
    const stageEndpoint=s.custody==="stage"?end:oldPos,stageQ=s.custody==="stage"?endQ:oldQ;
    const normal=new T.Vector3(0,0,-1).applyQuaternion(stageQ),outward=stageEndpoint.clone().addScaledVector(normal,.075),trayEnd=s.custody==="tray"?end:oldPos;
    const route=[trayEnd,trayEnd.clone().add(new T.Vector3(0,.12,0)),new T.Vector3(trayEnd.x,1.18,outward.z+.085),outward.clone().add(new T.Vector3(0,.04,0)),outward,stageEndpoint];
    const path=s.custody==="stage"?route:route.reverse();root.attach(coupon);
    step=t=>{const {index,fraction}=transferSegment(t,path.length);coupon.position.copy(root.worldToLocal(path[index].clone().lerp(path[index+1],fraction)));coupon.quaternion.copy(oldQ).slerp(endQ,t);root.updateMatrixWorld(true);requireRender()};
   }else step=t=>{placeAxes(startAxes.map((v,i)=>v+(endAxes[i]-v)*t));root.updateMatrixWorld(true);requireRender()};
   let failed=false;motion.start(changing?1200:650,step,settle,e=>{failed=true;failure(s,e)});return !visualFault&&!failed;
  }catch(e){return failure(s,e)}
 }
 const ray=new T.Raycaster();let down=null;
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!ready()){down=null;return}down=null;
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
  const hit=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
  if(!current||!hit||motion.busy)return;
  let act=null;const obj=hit.object;
  if(obj===panel&&hit.uv?.y<.38)act=["door",current.custody==="tray"?"load":"retrieve","shutter","calculate"][Math.min(3,Math.floor(hit.uv.x*4))];
  else if(obj===tray)act="load";
  else{
   for(let o=obj;o;o=o.parent){
    if(o===coupon){act=current.custody==="tray"?"load":"retrieve";break}
    if(o===door&&["Door_plate","Front_stage_feedthrough","Front_black_cap"].includes(obj.name)){act="door";break}
    if(o===shutter){act="shutter";break}
   }
  }
  if(act)onAct(act,null,"model:"+obj.name)
 });
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 canonical(null);setPose("broad");theme("dark");
 return {setState,setPose,theme,toggleCutaway(){cutaway=!cutaway;viewParts();render();return cutaway},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current);requireRender();resize()},project(name,local=[0,0,0]){root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]},metrics(){const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");return {couponParent:current?coupon.parent.name:null,couponUUID:current?coupon.uuid:null,couponVisible:coupon.visible,overlayVisible:overlay.visible,doorY:current?door.rotation.y:null,tiltY:current?tilt.rotation.y:null,spinZ:current?spin.rotation.z:null,shutterX:current?shutter.position.x:null,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}};
}
