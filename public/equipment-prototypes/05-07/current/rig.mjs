import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {addPhysicalDetail,DETAIL_ACTIONS,drawerPath} from "./physical-detail.mjs";
import {createGesture} from "./gesture.mjs";
import {guardCanvasPointers,bindNativeOrbitPointers} from "./camera-input.mjs";
export {T};
const decode=new TextDecoder();
function glb(bytes){
 const v=new DataView(bytes);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength)throw Error("Invalid pinned GLB");
 const n=v.getUint32(12,true);
 if(v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+n,true)!==0x004e4942)throw Error("Unsupported pinned GLB chunks");
 return {json:JSON.parse(decode.decode(new Uint8Array(bytes,20,n))),binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))};
}
function meshReader({json:j,binary},textures){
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
  if(p.metallicRoughnessTexture||m.normalTexture)throw Error("Unexpected material map in selected source");
  if(p.baseColorTexture&&!textures[p.baseColorTexture.index])throw Error("Exact source plaque texture unavailable");
  const mat=new T.MeshStandardMaterial({name:m.name||"source-material-"+index,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide,map:p.baseColorTexture?textures[p.baseColorTexture.index]:null});
  if(m.emissiveFactor)mat.emissive.setRGB(...m.emissiveFactor);
  mats.set(index,mat);return mat;
 }
 function node(n){
  let o=new T.Group();
  if(n.mesh!==undefined){const ps=j.meshes[n.mesh].primitives;
   if(ps.length===1)o=new T.Mesh(geometry(ps[0]),material(ps[0].material));
   else for(const p of ps){const part=new T.Mesh(geometry(p),material(p.material));part.userData.sourceNode=n.name;o.add(part)}
  }
  o.name=n.name;o.userData={sourceNode:n.name};
  if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
  else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}
  return o;
 }
 return {node};
}
export function sourceImageBytes(original){
 const {json:j,binary}=glb(original);
 if(j.images.length!==2||j.textures.length!==2)throw Error("Unexpected pinned plaque texture count");
 return j.textures.map(t=>{const im=j.images[t.source],v=j.bufferViews[im.bufferView];if(im.mimeType!=="image/png"||v.buffer!==0)throw Error("Unexpected source image");return binary.slice(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)})
}
export async function decodeSourceTextures(original){
 return Promise.all(sourceImageBytes(original).map(async bytes=>{
  const bitmap=await createImageBitmap(new Blob([bytes],{type:"image/png"}));
  const texture=new T.Texture(bitmap);texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;return texture;
 }))
}
export function makeGeometry(original,textures){
 const source=glb(original),reader=meshReader(source,textures),root=new T.Group();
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
// Source frame: x right, electrical y away = scene −Z, +Y height.
export const DATUM=Object.freeze([.054,.3054,.0215]);
export const SOURCE_HEIGHT=.3054, SOURCE_RAISED=.0003;
export const POSES=Object.freeze({
 broad:{position:[1.35,1.05,1.65],target:[.09,.40,.04],width:1.75},
 front:{position:[.09,.4,2],target:[.09,.4,.04],width:1.75},
 rear:{position:[.09,.4,-2],target:[.09,.4,.04],width:1.75},
 side:{position:[1.9,.4,.04],target:[.09,.4,.04],width:1.75},
 photo:{position:[-1.35,1.05,1.65],target:[.09,.4,.04],width:1.75},
 shield:{position:[.054,.24,.95],target:[.054,.20,.222],width:.66},
 drawer:{position:[.054,.30,1.08],target:[.054,.17,.45],width:.68},
 "load-coupon":{position:[.054,.296,.39],target:[.054,.288,.2565],width:.024},
 tray:{position:[-.62,.19,.38],target:[-.62,.151,.29],width:.035},
 chuck:{position:[.054,.48,.61],target:[.054,.3054,.18],width:.32},
 pad:{position:[.054,.315,.04],target:[.054,.3054,.0215],width:.017},
 contacts:{position:[.054,.3098,.034],target:[.054,.3064,.0215],width:.0048},
 hi:{position:[-.015,.385,.18],target:[.02,.325,.046],width:.18},
 lo:{position:[.123,.385,.18],target:[.088,.325,.046],width:.18},
 smu:{position:[.69,.21,.54],target:[.685,.115,.12],width:.34},
 console:{position:[-.366,.45,.64],target:[-.366,.16,.295],width:.28}
});
const colors={dark:{bg:0x252623,floor:0x34332e,grid:0x514d43},light:{bg:0xe6e0d3,floor:0xd5cdc0,grid:0x978f84}};
const material=(color,roughness=.52,metalness=.3)=>new T.MeshStandardMaterial({color,roughness,metalness});
function box(w,h,d,color,x=0,y=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);return m}
export function makeCoupon(fixture){
 const g=new T.Group();g.name="Authored_coupon_body";g.userData.sourceIdentity=fixture.sampleId;g.userData.physicalRevision=fixture.revision;
 const [w,h]=fixture.sizeM;
 const substrate=box(w,.00054,h,0x34434d,0,-.00030,0);substrate.name="Authored_coupon_substrate";g.add(substrate);
 for(const p of fixture.pads){
   const mesh=box(p.widthM,.00005,p.heightM,0xd8ad60,p.xM,-.000025,-p.yM);
   mesh.name="Authored_pad_"+p.id;mesh.userData.padId=p.id;mesh.userData.net=p.net;g.add(mesh)
 }
 return g;
}
// The source node origin is the ideal solver contact point. Source visual
// envelope extends beneath this datum; this is not empirical contact geometry.
export function sourcePose(s){
 const q=s.mechanical;
 return {door:q.shieldOpen?-1.55:0,drawerY:q.drawerOpen?-.018:0,drawerZ:.0215+(q.drawerOpen?.235:0),stageX:q.stage.xM,stageZ:-q.stage.yM,theta:q.stage.thetaRad,hiX:.054+q.tips[0].xM,hiY:.3054+q.tips[0].gapM,hiZ:.0215-q.tips[0].yM,loX:.054+q.tips[1].xM,loY:.3054+q.tips[1].gapM,loZ:.0215-q.tips[1].yM}
}
const SOURCE_ACT=Object.freeze({...DETAIL_ACTIONS,door:"shield",drawer:"drawer",tip_HI:"land-hi",tip_LO:"land-lo",smu:"connect",console:"run",Authored_coupon_body:"coupon"});
const INSPECT=Object.freeze({positioner_HI:0,positioner_LO:1});
export const visible=o=>{for(let v=o;v;v=v.parent)if(!v.visible)return false;return true};
export function firstVisibleHit(ray,root){
 const hit=ray.intersectObject(root,true).find(h=>visible(h.object));
 if(!hit)return null;if(hit.object.userData.passive===true)return {blocked:true,object:hit.object.name||null};let o=hit.object;
 while(o&&o!==root&&!Object.hasOwn(SOURCE_ACT,o.name)&&!Object.hasOwn(INSPECT,o.name))o=o.parent;
 if(!o||o===root)return {blocked:true,object:hit.object.name||hit.object.userData.sourceNode||null};
 return {name:o.name,action:SOURCE_ACT[o.name]||"inspect",index:INSPECT[o.name]??null,point:hit.point.toArray()};
}
function inkTexture(width,height,draw){
 const cv=document.createElement("canvas");cv.width=width;cv.height=height;const c=cv.getContext("2d"),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;
 function update(data){draw(c,width,height,data);tex.needsUpdate=true}
 update(null);return {tex,update};
}
const noRay=()=>{};
function label(name,text,w,h){
 const t=inkTexture(900,220,(c,W,H)=>{c.fillStyle="#25231e";c.fillRect(0,0,W,H);c.fillStyle="#f1e2c3";c.font="bold 130px 'BTS Gothic',sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(text,W/2,H/2,W-50)});
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t.tex,toneMapped:false,depthTest:false,transparent:true}));m.name=name;m.renderOrder=20;m.raycast=noRay;return m;
}
function labelScale(){
 const g=new T.Group();g.name="Authored_100um_scale_group";const bg=new T.Mesh(new T.PlaneGeometry(.00132,.00060),new T.MeshBasicMaterial({color:0x25231e,depthTest:false,toneMapped:false}));bg.renderOrder=18;bg.raycast=noRay;g.add(bg);
 const mat=new T.MeshBasicMaterial({color:0xeed6a3,toneMapped:false,depthTest:false});
 const bar=new T.Mesh(new T.BoxGeometry(.0001,.000013,.000002),mat);bar.name="Authored_100um_bar";bar.position.set(0,.00014,.000006);bar.renderOrder=20;bar.raycast=noRay;g.add(bar);
 for(let i=0;i<2;i++){const t=new T.Mesh(new T.BoxGeometry(.000008,.000036,.000002),mat);t.name="Authored_100um_tick_"+i;t.position.set((i-.5)*.0001,.00014,.000006);t.renderOrder=20;t.raycast=noRay;g.add(t)}
 const l=label("Authored_100um_label","100 µm",.00110,.000245);l.position.set(0,-.00010,.000008);g.add(l);return g;
}
export {labelScale};
export function applyKnown(s,parts){for(const o of parts)o.visible=!!s};
export const projectWhenRecovered=(s,fn)=>s?fn():null;
// Authored approach enters through the depicted front opening below the
// original platen bottom (0.300 m). No measured clearance or collision claim.
export function couponTransferPath(trayWorld,chuckWorld,returning=false){
 const frontY=chuckWorld.y+.0056; // 0.293 m in source rollout posture
 const path=[trayWorld.clone(),trayWorld.clone().add(new T.Vector3(0,.11,0)),new T.Vector3(-.30,.34,.55),new T.Vector3(chuckWorld.x,frontY,.52),new T.Vector3(chuckWorld.x,frontY,chuckWorld.z),chuckWorld.clone()];
 return returning?path.reverse():path
}
function poseMix(a,b,f){return Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*f]))}
export const ENHANCED_VIEWS=Object.freeze({...POSES,shield:{position:[.054,.25,1.02],target:[.054,.20,.322],width:.66},
  "manual-drives":{position:[-.342,.26,.85],target:[-.342,.078,.415],width:.23},
  "microscope":{position:[.22,.69,.64],target:[.054,.575,.02],width:.38},
  hi:{position:[-.13,.43,.28],target:[-.065,.365,.07],width:.30},
  lo:{position:[.24,.43,.28],target:[.173,.365,.07],width:.30},
  "under-platen":{position:[.054,.19,.72],target:[.054,.24,.02],width:.57}});
export function applyPhysicalPose({root,get},p,detail=null){
 const door=get("door_pivot"),drawer=get("drawer"),stage=get("stage_xy"),rotor=get("rotor"),tipHI=get("tip_HI"),tipLO=get("tip_LO");
 door.rotation.y=p.door;drawer.position.set(.054,p.drawerY,p.drawerZ);stage.position.set(p.stageX,0,p.stageZ);rotor.rotation.y=p.theta;tipHI.position.set(p.hiX,p.hiY,p.hiZ);tipLO.position.set(p.loX,p.loY,p.loZ);root.updateMatrixWorld(true);detail?.update(p)
}
export function createRig(canvas,{root,get},fixture,onAction,onInspect,onFault=()=>{}){
 const scene=new T.Scene();scene.add(root);
 const detail=addPhysicalDetail({root,get});
 let ren=null,lost=false,visualFault=false,departed=false,cameraInput=null,gesture=null,epoch=0;
 const owner=()=>canvas.ownerDocument===document&&canvas.getRootNode()===document&&canvas.isConnected===true;
 const nativeEvent=e=>e?.isTrusted===true&&e.target===canvas&&e.currentTarget===canvas&&owner()&&!!ren&&ren.domElement===canvas;
 const gate=e=>{const g=ren?.getContext(),good=nativeEvent(e)&&!!g&&(e.type==="webglcontextlost"?g.isContextLost()===true:lost&&g.isContextLost()===false);if(!good){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}};
 canvas.addEventListener("webglcontextlost",gate,true);canvas.addEventListener("webglcontextrestored",gate,true);
 const unguard=guardCanvasPointers(canvas);
 ren=new T.WebGLRenderer({canvas,antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;
 scene.add(new T.HemisphereLight(0xf5eee0,0x8b8175,2.6));for(const [x,y,z,p] of [[-.6,1,1,2.5],[1,1,.5,2.0],[.3,1,-1,2.0]]){let l=new T.DirectionalLight(0xfff5e5,p);l.position.set(x,y,z);scene.add(l)}
 const env=document.createElement("canvas");env.width=256;env.height=128;const c=env.getContext("2d"),gr=c.createLinearGradient(0,0,0,128);gr.addColorStop(0,"#e8e2d8");gr.addColorStop(.42,"#a8a49b");gr.addColorStop(.6,"#57534d");gr.addColorStop(1,"#302f2c");c.fillStyle=gr;c.fillRect(0,0,256,128);c.fillStyle="#fff4e3";c.fillRect(24,17,70,32);c.fillRect(158,15,72,32);const et=new T.CanvasTexture(env);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;scene.environment=et;scene.environmentIntensity=.85;
 const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({color:colors.dark.floor,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;scene.add(floor);
 const grid=new T.GridHelper(8,80,0xffffff,0xffffff);grid.material.color.setHex(colors.dark.grid);grid.material.toneMapped=false;grid.position.y=-.001;scene.add(grid);
 const camera=new T.OrthographicCamera(-1,1,1,-1,.00008,15),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.28;orbit.maxZoom=90;orbit.maxPolarAngle=Math.PI*.94;
 const door=get("door_pivot"),drawer=get("drawer"),stage=get("stage_xy"),rotor=get("rotor"),mount=get("coupon"),tipHI=get("tip_HI"),tipLO=get("tip_LO"),lead=get("smu_lead"),smu=get("smu"),console=get("console");
 const tray=new T.Group();tray.name="Authored_coupon_staging";tray.position.set(-.62,0,.29);root.add(tray);
 tray.add(box(.18,.017,.17,0x6a6254,0,.0085),box(.045,.102,.045,0x716d64,0,.068),box(.15,.015,.13,0x8a7a65,0,.1275),box(.06,.006,.055,0x9a8a6e,0,.138));
 const trayMount=new T.Group();trayMount.name="Authored_coupon_tray_mount";trayMount.position.set(0,.1416,0);tray.add(trayMount);
 const trayLabel=label("Authored_coupon_staging_label","COUPON / STAGING",.136,.026);trayLabel.position.set(0,.116,.075);tray.add(trayLabel);
 const body=makeCoupon(fixture);trayMount.add(body);
 // Authored in-scene display sits just above original source screen;
 // the original physical source geometry and authored plaques are intact.
 const panelTex=inkTexture(900,550,(g,w,h,s)=>{
   g.fillStyle="#25231e";g.fillRect(0,0,w,h);g.fillStyle="#efdfbf";g.font="bold 55px 'BTS Gothic',sans-serif";g.fillText("IDEAL SOURCE / DRY ONLY",30,80,w-60);g.font="44px 'BTS Gothic',sans-serif";
   if(!s){g.fillText("STATE UNKNOWN",30,174);g.fillText("NO READOUT",30,242);return}
   g.fillText(s.mechanical.connected?"HI / LO LOGICAL LINK":"LOGICAL LINK OPEN",30,162,w-60);
   g.fillText(s.specimen.sampleId+" / PHYSICAL R0",30,230,w-60);
   const r=s.report;g.fillText(r?("REPORT R1 / "+r.topology.toUpperCase()):"NO REPORT",30,300,w-60);g.fillText(r&&r.terminalOhm!==null?r.terminalOhm.toFixed(3)+" Ω":"—",30,370,w-60);
   g.font="34px 'BTS Gothic',sans-serif";g.fillText("Synthetic, not actual measurement",30,470,w-60)
 });
 const display=new T.Mesh(new T.PlaneGeometry(.125,.077),new T.MeshBasicMaterial({map:panelTex.tex,toneMapped:false}));display.name="Authored_ideal_source_readout";display.position.set(-.038,.113,.1521);display.raycast=noRay;smu.add(display);
 const labels={door:label("Authored_shield_label","DRY SHIELD",.15,.036),drawer:label("Authored_drawer_label","ROLLOUT",.13,.030),smu:label("Authored_source_label","IDEAL LINK",.12,.030),console:label("Authored_acquire_label","CALCULATE",.13,.032)};
 get("door").add(labels.door);labels.door.position.set(.35,.070,.024);
 drawer.add(labels.drawer);labels.drawer.position.set(0,.095,.405);
 smu.add(labels.smu);labels.smu.position.set(.076,.194,.154);
 console.add(labels.console);labels.console.position.set(.001,.051,.100);
 const tipLabels=[label("Authored_HI_datum_label","HI",.00042,.00020),label("Authored_LO_datum_label","LO",.00042,.00020)];
 for(const [i,t] of [tipHI,tipLO].entries()){t.add(tipLabels[i]);tipLabels[i].position.set(i?.00028:-.00028,.00045,.0006);
   const m=new T.Mesh(new T.RingGeometry(.000009,.000015,32),new T.MeshBasicMaterial({color:i?0x80c8d0:0xf2c36d,side:T.DoubleSide,toneMapped:false,depthTest:false}));m.name="Authored_point_datum_"+(i?"LO":"HI");m.renderOrder=22;m.raycast=noRay;t.add(m);m.position.set(0,0,0);
 }
 for(const name of Object.keys(DETAIL_ACTIONS)){
  const k=get(name),axis=DETAIL_ACTIONS[name].split("-").at(-1),stage=name.includes("_stage_");
  const l=label(name+"_axis_identity",axis==="theta"?"TH":axis.toUpperCase(),stage?.019:.014,stage?.009:.007);
  l.material.depthTest=true;l.material.depthWrite=false;l.rotation.x=-Math.PI/2;l.position.set(0,(stage?.024:.023)*.548,0);k.add(l);
 }
 for(const key of ["HI","LO"]){
  const l=label("Physical_"+key+"_positioner_identity",key,.047,.013);l.material.depthTest=true;l.material.depthWrite=false;l.position.set(0,.347,.05135);get("positioner_"+key).add(l)
 }
 const scale=labelScale();scale.position.set(.0556,.3076,.0229);root.add(scale);
 let current=null,active="broad",width=1.75,lastViewport=null;
 const rect=()=>{if(!owner()||document.hidden||departed)return null;const r=canvas.getBoundingClientRect();return [r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0&&Math.floor(r.width*ren.getPixelRatio())>0&&Math.floor(r.height*ren.getPixelRatio())>0?r:null};
 const ready=()=>!lost&&!visualFault&&!ren.getContext().isContextLost()&&!!rect()&&canvas.width>0&&canvas.height>0;
 const retireInput=()=>{gesture?.clear();cameraInput?.retire();epoch++};
 const motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:ready});
 function syncViewport(){
  const r=rect();if(!r||lost||visualFault||ren.getContext().isContextLost())return false;
  const ratio=r.width/r.height,dpr=ren.getPixelRatio(),bw=Math.floor(r.width*dpr),bh=Math.floor(r.height*dpr);
  const key=[r.width,r.height,width,dpr].join(":");if(lastViewport!==key||canvas.width!==bw||canvas.height!==bh){
   retireInput();ren.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();lastViewport=key;
  }
  return canvas.width===bw&&canvas.height===bh
 }
 function syncAnnotations(){
  for(const [n,l] of Object.entries(labels)){l.visible=!!current&&active===n;l.quaternion.copy(camera.quaternion)}
  trayLabel.visible=!!current&&active!=="contacts"&&active!=="pad";trayLabel.quaternion.copy(camera.quaternion);
  for(const [i,l] of tipLabels.entries()){l.visible=!!current&&["contacts","pad"].includes(active);l.quaternion.copy(camera.quaternion);const r=get("Authored_point_datum_"+(i?"LO":"HI"));r.visible=l.visible;r.quaternion.copy(camera.quaternion)}
  scale.visible=!!current&&active==="contacts";scale.quaternion.copy(camera.quaternion)
 }
 function render(){if(!syncViewport()||!ready())return false;syncAnnotations();ren.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){render()}
 function drawPose(p){applyPhysicalPose({root,get},p,detail)}
 function parentFor(s){return s.custody==="tray"?trayMount:mount}
 function place(s){const target=parentFor(s);target.add(body);body.position.set(0,s.custody==="tray"?0:SOURCE_HEIGHT,0);body.quaternion.identity();root.updateMatrixWorld(true)}
 function showParts(s){applyKnown(s,[door,drawer,stage,rotor,tipHI,tipLO,body]);lead.visible=!!s&&s.mechanical.connected;panelTex.update(s);syncAnnotations()}
 function canonical(s){current=s;if(s){drawPose(sourcePose(s));place(s)}showParts(s)}
 function fail(s,e){motion.cancel();let recovered=false,secondary="";try{canonical(s);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,animate=true){
  motion.cancel();retireInput();try{
   const prev=current;if(!s||!prev||!animate||s.held){canonical(s);return render()}
   const a=sourcePose(prev),b=sourcePose(s),moving=prev.custody!==s.custody,old=body.getWorldPosition(new T.Vector3());
   current=s;showParts(s);
   let failed=false;const settle=()=>{canonical(s);requireRender()},onError=e=>{failed=true;fail(s,e)};
   if(moving){
    const target=parentFor(s),dest=target.localToWorld(new T.Vector3(0,s.custody==="tray"?0:SOURCE_HEIGHT,0)),from=old.clone();
    // Keep the same body; move above staging, along the open drawer front and
    // down to its true datum. Authored visualization, not verified clearance.
    const trayWorld=(s.custody==="tray"?dest:from),chuckWorld=(s.custody==="chuck"?dest:from);
    const path=couponTransferPath(trayWorld,chuckWorld,s.custody==="tray");root.attach(body);
    motion.startOrdered(path.length-1,160,(i,f)=>{body.position.copy(root.worldToLocal(f===1?path[i+1].clone():path[i].clone().lerp(path[i+1],f)));root.updateMatrixWorld(true);requireRender()},settle,onError);
   }else if(Object.keys(a).some(k=>a[k]!==b[k])){
    if(a.drawerY!==b.drawerY||a.drawerZ!==b.drawerZ){
     const path=drawerPath(a,b);motion.startOrdered(path.length-1,240,(i,f)=>{drawPose(poseMix(path[i],path[i+1],f));requireRender()},settle,onError)
    }else motion.start(750,t=>{drawPose(poseMix(a,b,t));requireRender()},settle,onError);
   }else settle();
   return !failed&&!visualFault
  }catch(e){return fail(s,e)}
 }

 function pose(name){if(!ENHANCED_VIEWS[name])throw Error("Unknown camera pose");retireInput();active=name;const p=ENHANCED_VIEWS[name];camera.position.fromArray(p.position);orbit.target.fromArray(p.target);width=p.width;camera.zoom=1;
  orbit.update();resize()
 }
 function theme(which){const c=colors[which]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();
 const admit=()=>ready()&&!!current&&!motion.busy;
 gesture=createGesture(canvas,()=>{
  if(!admit()||!syncViewport())return null;camera.updateMatrixWorld(true);
  const b=canvas.getBoundingClientRect();return {epoch,view:active,source:root.uuid,box:{x:b.x,y:b.y,width:b.width,height:b.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice()}
 },e=>{
  if(!admit())return;const r=canvas.getBoundingClientRect();root.updateMatrixWorld(true);ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);
  const hit=firstVisibleHit(ray,root);if(!hit||hit.blocked)return;if(hit.action==="inspect"){onInspect(hit.index);return}
  onAction(hit.action,hit.name,e.shiftKey===true?-1:1)
 },admit);
 cameraInput=bindNativeOrbitPointers(orbit,canvas,gesture.clear,()=>ready()&&!motion.busy);
 gesture.install();
 function metrics(){const gl=ren.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");root.updateMatrixWorld(true);
  const world=o=>o.getWorldPosition(new T.Vector3()).toArray();
  return {physical:detail.metrics(),couponParent:current?body.parent.name:null,couponUUID:current?body.uuid:null,couponVisible:body.visible,doorVisible:door.visible,drawerVisible:drawer.visible,hiVisible:tipHI.visible,loVisible:tipLO.visible,leadVisible:lead.visible,scaleVisible:scale.visible,
    doorY:current?door.rotation.y:null,drawerPosition:current?drawer.position.toArray():null,stagePosition:current?stage.position.toArray():null,theta:current?rotor.rotation.y:null,couponWorld:current?world(body):null,tipWorld:current?[world(tipHI),world(tipLO)]:null,padWorld:current?fixture.pads.map(p=>body.localToWorld(new T.Vector3(p.xM,0,-p.yM)).toArray()):null,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
 }
 theme("dark");pose("broad");
 return {setState,pose,theme,get busy(){return motion.busy},get contextReady(){return ready()},acceptGraphics(e){return nativeEvent(e)&&(e.type==="webglcontextlost"?ren.getContext().isContextLost()===true:lost&&ren.getContext().isContextLost()===false)},lose(){lost=true;retireInput();motion.cancel();try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;retireInput();canonical(current);requireRender();resize()},depart(){departed=true;motion.cancel();gesture.dispose();cameraInput.dispose();unguard();canvas.removeEventListener("webglcontextlost",gate,true);canvas.removeEventListener("webglcontextrestored",gate,true)},
   project(name,local=[0,0,0]){return projectWhenRecovered(ready()&&current,()=>{root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]})},metrics};
}
