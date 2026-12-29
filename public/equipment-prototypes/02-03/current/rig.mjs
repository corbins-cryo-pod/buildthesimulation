import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {makeExterior,visibleHit} from "./exterior.mjs";
export {T};
const decode=new TextDecoder();
function parseGltf(bytes){
 const json=JSON.parse(decode.decode(bytes));
 const binary=Uint8Array.from(atob(json.buffers[0].uri.split(",")[1]),c=>c.charCodeAt(0));
 return {json,binary:binary.buffer};
}
function parseGlb(bytes){
 const view=new DataView(bytes);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error("Invalid installed GLB");
 const n=view.getUint32(12,true);
 if(view.getUint32(16,true)!==0x4e4f534a||view.getUint32(24+n,true)!==0x004e4942)throw Error("Unsupported installed GLB layout");
 return {json:JSON.parse(decode.decode(new Uint8Array(bytes,20,n))),binary:bytes.slice(28+n,28+n+view.getUint32(20+n,true))};
}
function model({json:j,binary}){
 const nodes=[],geos=new Map(),mats=new Map();
 function accessor(index){
  const a=j.accessors[index],v=j.bufferViews[a.bufferView];
  const typ={5126:Float32Array,5123:Uint16Array}[a.componentType], size={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  if(!typ||!size||a.sparse||(v.byteStride&&v.byteStride!==typ.BYTES_PER_ELEMENT*size)||a.normalized)throw Error("Source accessor unsupported");
  return new T.BufferAttribute(new typ(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*size),size);
 }
 function geometry(primitive){
  if(geos.has(primitive))return geos.get(primitive);
  if(primitive.mode!==undefined&&primitive.mode!==4)throw Error("Unexpected primitive mode");
  const g=new T.BufferGeometry();
  for(const [k,v] of Object.entries(primitive.attributes)){const name={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];if(name)g.setAttribute(name,accessor(v))}
  g.setIndex(accessor(primitive.indices));g.computeBoundingBox();g.computeBoundingSphere();geos.set(primitive,g);return g;
 }
 function material(index){
  if(mats.has(index))return mats.get(index);
  const m=j.materials[index],p=m.pbrMetallicRoughness??{},f=p.baseColorFactor??[1,1,1,1];
  const mat=new T.MeshStandardMaterial({name:m.name??"installed-material-"+index,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide,depthWrite:m.alphaMode!=="BLEND"});
  mats.set(index,mat);return mat;
 }
 for(const n of j.nodes){
  let obj=new T.Group();
  if(n.mesh!==undefined){
   const ps=j.meshes[n.mesh].primitives;
   if(ps.length===1)obj=new T.Mesh(geometry(ps[0]),material(ps[0].material));
   else for(const p of ps)obj.add(new T.Mesh(geometry(p),material(p.material)));
  }
  obj.name=n.name;obj.userData={sourceNode:n.name};
  if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(obj.position,obj.quaternion,obj.scale);
  else{if(n.translation)obj.position.fromArray(n.translation);if(n.rotation)obj.quaternion.fromArray(n.rotation);if(n.scale)obj.scale.fromArray(n.scale)}
  nodes.push(obj);
 }
 for(let i=0;i<nodes.length;i++)for(const child of j.nodes[i].children??[])nodes[i].add(nodes[child]);
 const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);
 root.updateMatrixWorld(true);return {root,nodes};
}
export function makeGeometry(original,installed){
 const source=model(parseGltf(original)),native=model(parseGlb(installed));
 const root=source.root,n=(name)=>{const obj=root.getObjectByName(name);if(!obj)throw Error("Missing "+name);return obj};
 const stage=n("stage"),area=n("working_area");
 const extra=[];
 for(const node of native.nodes){
  if(!/^(rail_(?:fastener|inner)_|roller_bearing_|clamp_pin_|short_registration_groove_)/.test(node.name))continue;
  const parent=/^rail_/.test(node.name)?area:stage;
  const corrected=new T.Matrix4().makeTranslation(0,0,1.15).multiply(node.matrixWorld);
  parent.updateWorldMatrix(true,false);
  parent.add(node);new T.Matrix4().copy(parent.matrixWorld).invert().multiply(corrected).decompose(node.position,node.quaternion,node.scale);
  node.userData={...node.userData,inferredInstalledDetail:true};extra.push(node.name);
 }
 if(extra.length!==20)throw Error("Unexpected native detail count "+extra.length);
 return {root,n,extra};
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
 broad:{position:[3.9,2.5,4.4],target:[.13,1.02,0],width:3.3},
 front:{position:[0,1.15,5],target:[0,1.15,0],width:3.3},
 rear:{position:[0,1.15,-5],target:[0,1.15,0],width:3.3},
 side:{position:[5,1.15,0],target:[0,1.15,0],width:3.3},
 panel:{position:[.62,1.33,1.48],target:[.52,1.08,.65],width:.62},
 stage:{position:[.22,1.59,1.38],target:[-.07,1.13,.19],width:1.02},
 coupon:{position:[.08,1.37,.67],target:[-.10,1.143,.195],width:.12},
 tray:{position:[1.07,1.32,.8],target:[.84,.96,.28],width:.28},
 console:{position:[1.22,1.55,1.45],target:[1.08,1.34,-.06],width:.79},
 broadWhole:{position:[3.9,2.5,4.4],target:[.13,1.02,0],width:3.55},
 auxiliaries:{position:[0,3.10,5],target:[.10,.97,0],width:3.3},
 leftQuarter:{position:[-3.9,2.5,4.4],target:[.13,1.02,0],width:3.3},
 cabinet:{position:[0,1.52,4],target:[0,1.47,.65],width:1.55},
 service:{position:[3,1.77,.42],target:[.65,1.77,.42],width:.30},
 rearService:{position:[.12,.34,-3],target:[.12,.34,-.65],width:1.25},
 workstation:{position:[1.08,1.05,3],target:[1.08,.85,0],width:1.25},
 chiller:{position:[-1.01,.55,2],target:[-1.01,.38,-.27],width:.72}
});
const plane=(w,h,map)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.FrontSide}));
function label(w,h,draw){
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d");
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 return {texture,update(...args){draw(ctx,w,h,...args);texture.needsUpdate=true;}};
}
export function createRig(canvas,geometry,onAct,onFault=()=>{}){
 const {root,n}=geometry;
 const scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const camera=new T.OrthographicCamera(-2,2,1.5,-1.5,.005,30);
 const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.4;orbit.maxZoom=50;orbit.enablePan=true;
 scene.add(new T.HemisphereLight(0xe8e7dd,0x67533b,2.9));
 for(const [x,y,z,intensity] of [[3,4,4,4],[-4,3,-1,2],[1,5,-4,2]]){const l=new T.DirectionalLight(0xfff4e5,intensity);l.position.set(x,y,z);scene.add(l)}
 const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshBasicMaterial({color:colors.dark.floor,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.005;scene.add(floor);
 const grid=new T.GridHelper(14,28,0xffffff,0xffffff);grid.material.color.setHex(colors.dark.grid);grid.material.toneMapped=false;grid.position.y=-.003;scene.add(grid);
 const stage=n("stage"),window=n("loading_window"),coupon=n("coupon"),aid=n("small_coupon_adjustment_aid"),sample=n("coupon_surface");
 const inspectionLamp=new T.PointLight(0xffdd9a,0,0.85,1.5);inspectionLamp.position.set(0,1.47,.36);root.add(inspectionLamp);
 const tray=new T.Group();tray.name="authored_transfer_tray";tray.position.set(.84,.954,.28);root.add(tray);
 const trayBase=new T.Mesh(new T.BoxGeometry(.075,.006,.052),new T.MeshStandardMaterial({color:0x544d42,roughness:.68}));trayBase.position.y=.003;tray.add(trayBase);trayBase.name="authored_tray_base";
 const rackPoint=new T.Vector3(0,.006,0),chuckPoint=new T.Vector3(0,1.141,0);
 const title=label(1024,160,(c,w,h)=>{c.fillStyle="#e8e2d5";c.fillRect(0,0,w,h);c.fillStyle="#322a25";c.font="bold 78px 'BTS Gothic',sans-serif";c.fillText("HEIDELBERG MLA 150",35,91);c.font="34px 'BTS Gothic',sans-serif";c.fillText("02–03  /  MASKLESS ALIGNER",38,140)});
 title.update();let nameplate=plane(.72,.112,title.texture);nameplate.name="authored_prior_nameplate";nameplate.position.set(-.08,1.77,.651);root.add(nameplate);
 const screenUI=label(1024,512,(c,w,h,s)=>{
  c.fillStyle="#24231f";c.fillRect(0,0,w,h);c.fillStyle="#d7c4a5";c.font="bold 52px 'BTS Gothic',sans-serif";c.fillText("02–03 / JOB CONTROL",42,65);
  c.font="30px 'BTS Gothic',sans-serif";c.fillText("TEACHING UI • NOT OEM SOFTWARE",42,110);c.fillText(s.job.sampleId+" / R"+s.job.parentRevision,42,170);c.fillText("CUSTODY   "+s.custody.toUpperCase(),42,214);
  c.fillText(s.registered?"FRAME REGISTERED":"FRAME NOT REGISTERED",42,260);
  for(const [i,text] of ["REGISTER","CALCULATE"].entries()){c.fillStyle="#72624b";c.fillRect(40+i*490,330,450,128);c.fillStyle="#fff0d4";c.font="bold 50px 'BTS Gothic',sans-serif";c.fillText(text,65+i*490,407)}
 });
 const screen=plane(.56,.28,screenUI.texture);screen.name="authored_job_screen";screen.position.set(1.08,1.5,-.063);root.add(screen);
 const lowerUI=label(1024,512,(c,w,h,s)=>{c.fillStyle="#272621";c.fillRect(0,0,w,h);c.fillStyle="#e1cdb0";c.font="bold 45px 'BTS Gothic',sans-serif";c.fillText("COMMANDED DOSE / MODEL",42,58);c.font="34px 'BTS Gothic',sans-serif";c.fillText("Dose  "+s.job.dose_mJ_cm2+" mJ/cm²",42,125);c.fillText("Stripe  "+s.job.offset_um+" µm   |   Overlay  "+s.job.overlay_um+" µm",42,185);c.fillText("PREDICTION ONLY",42,273);c.fillText(s.result?"OUTPUT AVAILABLE":"NO OUTPUT",42,330);c.fillText("NO UV • NO RESIST DEVELOPMENT",42,405)});
 const lower=plane(.56,.28,lowerUI.texture);lower.position.set(1.08,1.17,-.063);root.add(lower);
 n("vacuum_push").material=n("vacuum_push").material.clone();n("light_button").material=n("light_button").material.clone();
 // Authored non-OEM plaques sit beside actual source control centers rather
 // than replacing, relabeling, or changing the first-hit physical geometry.
 const teachingLabels=[],teachingPlaques=[];
 function controlPlaque(name,text,dy=0,header=false){
  const anchor=n(name).getWorldPosition(new T.Vector3());
  const tag=label(640,144,(c,w,h)=>{
   c.fillStyle="#292721";c.fillRect(0,0,w,h);c.strokeStyle="#d0b891";c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);
   c.fillStyle="#f2e6cf";c.textAlign="center";c.textBaseline="middle";
   c.font=header?"bold 48px 'BTS Gothic',sans-serif":"bold 60px 'BTS Gothic',sans-serif";
   c.fillText(text,w/2,h/2,w-22);
  });
  const plaque=plane(.158,.0355,tag.texture);
  plaque.name="authored_teaching_label_"+name+(header?"_header":"");
  plaque.position.copy(anchor).add(new T.Vector3(.143,dy,.022));
  plaque.raycast=()=>{};root.add(plaque);teachingLabels.push(tag);teachingPlaques.push(plaque);tag.update();
 }
 root.updateMatrixWorld(true);
 controlPlaque("emergency_button","NON-OEM LABELS",.064,true);
 controlPlaque("emergency_button","VIRTUAL HOLD");
 controlPlaque("light_button","INSPECTION LIGHT");
 controlPlaque("window_button","LOAD WINDOW");
 const exterior=makeExterior(T,geometry,{priorOnly:[nameplate,screen,lower,...teachingPlaques],shared:[tray]});
 const controls=new Map([["window_button","window"],["vacuum_push","vacuum"],["light_button","light"],["emergency_button","stop"],["coupon_surface","transfer"],["authored_tray_base","mount"],["aid_handle","aid"],["aid_knob","aid"]]);
 let current,width=3.3,poseName="broad",lost=false,visualFault=false,staticLabelsReady=false;
 const contextReady=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost();
 const motion=createFrameMotion({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:contextReady});
 function render(){if(!contextReady())return false;renderer.render(scene,camera);return contextReady()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.3,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render();}
 function setPose(name){const p=POSES[name];if(!p)throw Error("Unknown pose");poseName=name;width=p.width;camera.position.fromArray(p.position);orbit.target.fromArray(p.target);camera.zoom=1;orbit.update();resize();}
 function theme(name){const c=colors[name]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 function readouts(s){
  screenUI.update(s);lowerUI.update(s);if(!staticLabelsReady){title.update();teachingLabels.forEach(tag=>tag.update());staticLabelsReady=true;}
  n("vacuum_push").material.emissive.setHex(s.vacuum?0x386f3b:0x000000);
  // Physical UV and emission indicators remain inert; only authored inspection illumination changes.
  n("light_button").material.emissive.setHex(s.light?0x998052:0x000000);inspectionLamp.intensity=s.light?2.0:0;exterior.setLight(s.light);
  aid.visible=s.aid;
 }
 function targetFor(s){return {parent:s.custody==="rack"?tray:stage,goal:s.custody==="rack"?rackPoint:chuckPoint,wy:s.window?-.72:0,sz:.075+(s.window ? .12 : 0)}}
 function canonicalPose(s){
  const target=targetFor(s);
  window.position.y=target.wy;stage.position.z=target.sz;target.parent.add(coupon);coupon.position.copy(target.goal);root.updateMatrixWorld(true);
 }
 function recoverMotion(s,e){
  motion.cancel();let recovered=false,secondary="";
  // The passed state was already validated and, for an operator act, durably
  // committed before any scene animation. Never invent a compensating event.
  try{canonicalPose(s);readouts(s);requireRender();recovered=true}
  catch(err){secondary=err.message;visualFault=true}
  onFault(Object.freeze({recovered,message:e.message,secondary}));
  return false;
 }
 function setUnknown(){
  // An unavailable record is not an ideal unloaded instrument. Hide every
  // variant and the shared specimen/teaching readouts; cancel visualization
  // motion without changing the journal or generating a compensating pose.
  motion.cancel();current=null;root.visible=false;floor.visible=false;grid.visible=false;render();
 }
 function setState(s,animate=true){
  motion.cancel();current=s;root.visible=true;floor.visible=true;grid.visible=true;
  try{
   readouts(s);
   root.updateMatrixWorld(true);
   const start={wy:window.position.y,sz:stage.position.z,cp:coupon.getWorldPosition(new T.Vector3())};
   const target=targetFor(s),changingParent=coupon.parent!==target.parent;
   const settle=()=>{canonicalPose(s);requireRender()};
   const movement=Math.abs(start.wy-target.wy)+Math.abs(start.sz-target.sz);
   if(!animate||s.stopped||!(movement>1e-6||changingParent)){settle();return true}
   let synchronousFailure=false;const onError=e=>{synchronousFailure=true;recoverMotion(s,e)};
   if(changingParent){
    // Authored transfer through the open front aperture. No clone or
    // direct shortcut through the cabinet side; this is visual handling only.
    root.attach(coupon);root.updateMatrixWorld(true);
    const end=target.parent.localToWorld(target.goal.clone());
    const rackEnd=s.custody==="rack"?end:start.cp,chuckEnd=s.custody==="chuck"?end:start.cp;
    const fromRack=[rackEnd,new T.Vector3(rackEnd.x,1.31,.82),new T.Vector3(chuckEnd.x,1.31,.82),new T.Vector3(chuckEnd.x,1.19,chuckEnd.z),chuckEnd];
    const path=s.custody==="chuck"?fromRack:fromRack.reverse();
    motion.start(1050,t=>{const {index,fraction}=transferSegment(t,path.length);coupon.position.copy(root.worldToLocal(path[index].clone().lerp(path[index+1],fraction)));root.updateMatrixWorld(true);requireRender()},settle,onError);
   }else{
    motion.start(530,t=>{const eased=t*t*(3-2*t);window.position.y=T.MathUtils.lerp(start.wy,target.wy,eased);stage.position.z=T.MathUtils.lerp(start.sz,target.sz,eased);root.updateMatrixWorld(true);requireRender()},settle,onError);
   }
   return !visualFault&&!synchronousFailure;
  }catch(e){return recoverMotion(s,e)}
 }
 let down=null;const ray=new T.Raycaster();
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!contextReady()){down=null;return}down=null;
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
  const first=visibleHit(ray,root);
  if(!first||!current||!root.visible||exterior.mode==="source")return;let action=controls.get(first.object.name);
  if(first.object===screen&&first.uv?.y<.36)action=first.uv.x<.5?"register":"calculate";
  if(action==="transfer")action=current.custody==="rack"?"mount":"retrieve";
  if(action&&(!motion.busy||action==="stop"))onAct(action,null,"model:"+first.object.name);
 });
 function setExterior(mode){if(motion.busy)throw Error("Wait for the virtual movement to settle.");exterior.setMode(mode);render();return exterior.mode;}
 function rayTarget(name,local=[0,0,0]){
  root.updateMatrixWorld(true);
  const o=n(name),vp=o.localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect(),q=new T.Raycaster();
  q.setFromCamera(new T.Vector2(vp.x,vp.y),camera);const hit=visibleHit(q,root);
  let action=hit?controls.get(hit.object.name):null;
  if(hit?.object===screen&&hit.uv?.y<.36)action=hit.uv.x<.5?"register":"calculate";
  if(action==="transfer")action=current?.custody==="rack"?"mount":"retrieve";
  return {name,hit:hit?.object.name??null,action:action??null,authored:!!hit?.object.userData.authoredExterior,inside:Math.abs(vp.x)<=1&&Math.abs(vp.y)<=1,x:r.left+(vp.x+1)*r.width/2,y:r.top+(1-vp.y)*r.height/2};
 }
 function inspection(){
  const gl=renderer.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info");
  return {mode:exterior.mode,view:poseName,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),canvas:canvas.getBoundingClientRect().toJSON(),drawingBuffer:[canvas.width,canvas.height],sceneBackground:scene.background.getHexString(),renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),vendor:gl.getParameter(gl.VENDOR),unmaskedRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,unmaskedVendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):null}};
 }
 function details(){return Object.fromEntries(Object.entries(exterior.targets).map(([id,t])=>[id,rayTarget(t.node.name,t.local)]))}
 function labelInspection(){
  root.updateMatrixWorld(true);const r=canvas.getBoundingClientRect(),labels=[];
  root.traverse(o=>{
   if(!o.isMesh||(!o.userData.authoredLegend&&!o.name.startsWith("authored_teaching_label_")))return;
   for(let p=o;p;p=p.parent)if(!p.visible)return;
   const img=o.material.map?.image;if(!img)return;let pixels,iw=img.width,ih=img.height;
   if(img.data)pixels=img.data;
   else pixels=img.getContext("2d").getImageData(0,0,iw,ih).data;
   let minX=iw,minY=ih,maxX=-1,maxY=-1;
   for(let y=0;y<ih;y++)for(let x=0;x<iw;x++){const k=4*(y*iw+x),ink=img.data?pixels[k+3]>127:(pixels[k]>=225&&pixels[k+1]>=210&&pixels[k+2]>=190);
    if(ink){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}}
   if(maxX<0)return;
   const w=o.geometry.parameters.width,h=o.geometry.parameters.height;
   const project=(x,y)=>{const pt=o.localToWorld(new T.Vector3((x/iw-.5)*w,(img.data?y/ih-.5:.5-y/ih)*h,0)).project(camera);return [(pt.x+1)*r.width/2,(1-pt.y)*r.height/2];};
   const corners=[project(minX,minY),project(maxX+1,minY),project(minX,maxY+1),project(maxX+1,maxY+1)];
   const xs=corners.map(x=>x[0]),ys=corners.map(x=>x[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   labels.push({name:o.name,legend:o.userData.authoredLegend??o.name,inkRect:[left,top,right,bottom],inkHeightPx:Math.min(Math.hypot(corners[2][0]-corners[0][0],corners[2][1]-corners[0][1]),Math.hypot(corners[3][0]-corners[1][0],corners[3][1]-corners[1][1])),inside:left>=0&&top>=0&&right<=r.width&&bottom<=r.height});
  });return labels;
 }

 orbit.addEventListener("change",render);
 new ResizeObserver(resize).observe(canvas);
 setPose("broad");theme("dark");
 return {setState,setUnknown,setPose,theme,setExterior,inspection,rayTarget,details,labelInspection,exterior:()=>exterior.summary(),get mode(){return exterior.mode},get savedVisible(){return !!current&&root.visible},get busy(){return motion.busy},get contextReady(){return contextReady()},lose(){lost=true;motion.cancel();if(current)try{canonicalPose(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;if(current){if(!setState(current,false)||!contextReady())throw Error("Canonical scene restore failed")}else setUnknown();resize()},project(name,local=[0,0,0]){root.updateMatrixWorld(true);const p=n(name).localToWorld(new T.Vector3(...local)).project(camera);const r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]},metrics(){return {windowY:window.position.y,stageZ:stage.position.z,couponParent:coupon.parent.name,couponUUID:sample.uuid,couponPosition:coupon.getWorldPosition(new T.Vector3()).toArray(),details:geometry.extra,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)}}};
}
