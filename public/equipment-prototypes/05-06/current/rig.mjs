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
const colors={dark:{bg:0x262725,floor:0x34332e,grid:0x555149},light:{bg:0xe7e0d4,floor:0xd5cec1,grid:0x9f978b}};
// Current site is expressed in the original sample plane (+x right, +y away =
// negative scene Z); exact legacy viewer transform maps that site onto the
// fixed source probe axis. No motors, force, electrical contact or clearances
// inferred from this pedagogical motion.
export function sourcePose(s){
 const {xM:x,yM:y}=s.site,r=Math.hypot(x,y),alpha=r>1e-9?Math.PI/2-Math.atan2(y,x):0;
 return {stageZ:.029+r,chuckY:alpha,yawY:alpha+s.angleRad,liftY:-.049+(s.headDown?0:.007),lidX:s.lidOpen?-1.7:0}
}
export function applyCustodyVisibility(s,{lid,stage,chuck,lift,yaw,film,tipsLabels},macro){
 const known=!!s;for(const o of [lid,stage,chuck,lift,yaw,film])o.visible=known;
 tipsLabels.visible=known&&macro;
}
export const projectWhenRecovered=(s,project)=>s?project():null;
export const POSES=Object.freeze({
 broad:{position:[.94,.72,1.05],target:[.055,.19,.015],width:1.43},
 front:{position:[.055,.19,1.4],target:[.055,.19,.015],width:1.43},
 side:{position:[1.4,.19,.015],target:[.055,.19,.015],width:1.43},
 rear:{position:[.055,.19,-1.4],target:[.055,.19,.015],width:1.43},
 photo:{position:[-.84,.63,1.05],target:[.055,.19,.015],width:1.43},
 cabinet:{position:[.38,.38,.70],target:[0,.16,.025],width:.58},
 shield:{position:[.25,.40,.70],target:[0,.20,.13],width:.42},
 chuck:{position:[.18,.38,.36],target:[0,.16,.029],width:.31},
 tray:{position:[-.20,.36,.38],target:[-.33,.15,.13],width:.24},
 head:{position:[.045,.21,.16],target:[0,.177,.029],width:.095},
 switch:{position:[.60,.14,-.10],target:[.153,.13,-.107],width:.105},
 host:{position:[.425,.30,.75],target:[.425,.278,-.118],width:.39}
});
const plank=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.23}));
function labelTexture(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d"),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return {tex,update:s=>{draw(ctx,w,h,s);tex.needsUpdate=true}}}
function labelMesh(name,text,w,h,px=140){
 const q=labelTexture(Math.ceil(220*w/h),220,(c,a,b)=>{c.fillStyle="#28251f";c.fillRect(0,0,a,b);c.fillStyle="#f0dfc4";c.font="bold "+px+"px 'BTS Gothic',sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(text,a/2,b*.53,a*.92)});q.update(null);
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:q.tex,side:T.DoubleSide,toneMapped:false}));o.name=name;return o
}
export const PITCH_M=.001,OUTER_SPAN_M=.003;
export function pitchReference(){
 const group=new T.Group();group.name="Authored_metric_tip_reference";
 const mat=new T.MeshBasicMaterial({color:0xe1cca2,toneMapped:false}),dark=new T.MeshBasicMaterial({color:0x28251f,toneMapped:false,side:T.DoubleSide});
 const plane=new T.Mesh(new T.PlaneGeometry(.0046,.0019),dark);plane.name="Authored_tip_pitch_backplate";plane.position.set(0,.2135,.014);group.add(plane);
 const bar=new T.Mesh(new T.BoxGeometry(PITCH_M,.000065,.000035),mat);bar.name="Authored_1mm_pitch_bar";bar.position.set(0,.21383,.01405);group.add(bar);
 for(const [i,x] of [-.0005,.0005].entries()){const tick=new T.Mesh(new T.BoxGeometry(.000065,.00024,.000035),mat);tick.name="Authored_pitch_tick_"+i;tick.position.set(x,.21383,.01405);group.add(tick)}
 return group
}
function poseInterpolate(a,b,t){return Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*t]))}
export function scanPoses(s,previous){
 const poses=[sourcePose(previous)];
 for(const row of s.result.rows){
  const q={...s,lidOpen:false,site:row.site,angleRad:row.angleRad};
  poses.push(sourcePose({...q,headDown:false}),sourcePose({...q,headDown:true}),sourcePose({...q,headDown:false}));
 }
 return poses
}
export function createRig(canvas,{root,get},onAct,onFault=()=>{}){
 const scene=new T.Scene();scene.add(root);const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.00008,15),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.28;orbit.maxZoom=90;orbit.maxPolarAngle=Math.PI*.94;
 scene.add(new T.HemisphereLight(0xf5eee0,0x8b8175,2.1));for(const [x,y,z,p] of [[-.7,1,1,2.1],[1,1,.5,1.7],[.5,1,-1,2]]){const l=new T.DirectionalLight(0xfff5e5,p);l.position.set(x,y,z);scene.add(l)}
 const env=document.createElement("canvas");env.width=256;env.height=128;const ec=env.getContext("2d"),gr=ec.createLinearGradient(0,0,0,128);gr.addColorStop(0,"#e8e2d8");gr.addColorStop(.42,"#a8a49b");gr.addColorStop(.6,"#57534d");gr.addColorStop(1,"#302f2c");ec.fillStyle=gr;ec.fillRect(0,0,256,128);ec.fillStyle="#fff4e3";ec.fillRect(24,17,70,32);ec.fillRect(158,15,72,32);const et=new T.CanvasTexture(env);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;scene.environment=et;scene.environmentIntensity=.7;
 const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({color:colors.dark.floor,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.0015;scene.add(floor);
 const grid=new T.GridHelper(8,80,0xffffff,0xffffff);grid.material.color.setHex(colors.dark.grid);grid.material.toneMapped=false;grid.position.y=-.001;scene.add(grid);
 const lid=get("shield_hinge"),shield=get("shield"),stage=get("stage_xz"),chuck=get("chuck_rotor"),lift=get("probe_lift"),yaw=get("probe_yaw"),film=get("film"),host=get("host"),runSwitch=get("run_switch");
 const stand=new T.Group();stand.name="Authored_film_staging_stand";stand.position.set(-.33,0,.13);root.add(stand);
 const base=plank(.19,.018,.19,0x776d59);base.position.y=.009;stand.add(base);const leg=plank(.048,.123,.048,0x8d8678);leg.position.y=.0795;stand.add(leg);
 const top=plank(.16,.012,.16,0x8b8272);top.position.y=.146;stand.add(top);const tray=plank(.125,.004,.125,0x957e59);tray.name="Authored_staging_tray";tray.position.y=.154;stand.add(tray);
 const trayMount=new T.Group();trayMount.name="Authored_tray_film_mount";trayMount.position.y=.156-.2074;stand.add(trayMount);
 const trayLabel=labelMesh("Authored_tray_name","FILM / STAGING",.135,.024,135);trayLabel.position.set(0,.136,.083);stand.add(trayLabel);
 const tipsLabels=pitchReference();yaw.add(tipsLabels);const pitchLabel=labelMesh("Authored_pitch_label","1 mm pitch",.0042,.00075,156);pitchLabel.position.set(0,.2130,.01410);tipsLabels.add(pitchLabel);
 for(let i=0;i<4;i++){const q=labelMesh("Authored_P"+(i+1)+"_label","P"+(i+1),.0009,.00065,156);q.position.set((i-1.5)*.001,.21055,.01410);tipsLabels.add(q)}
 const displayTex=labelTexture(1200,755,(c,w,h,data)=>{
  c.fillStyle="#24221e";c.fillRect(0,0,w,h);c.fillStyle="#f1e1c6";c.font="bold 53px 'BTS Gothic',sans-serif";c.fillText("RESMAP 178 / DRY TEACHING DISPLAY",34,65,w-65);
  c.font="37px 'BTS Gothic',sans-serif";if(!data?.s){c.fillText("SAVED FILM UNKNOWN · REFERENCE ONLY",34,132);c.fillText("NO DURABLE STATE / NO READOUT",34,197);return}
  const {s,row,phase}=data,r=s.result?.rows[row];c.fillText(s.specimen.sampleId+" / PHYSICAL R0 / "+s.custody.toUpperCase(),34,132);c.fillText((s.lidOpen?"SHIELD OPEN":"SHIELD CLOSED")+" / "+(s.headDown?"PROBE SEATED (DRY)":"PROBE RETRACTED"),34,190);
  c.fillText(r?"REPORT R1 · "+r.siteId+" · "+r.sheetOhmSq.toFixed(4)+" Ω/sq":"NO ANALYTICAL REPORT",34,250);c.font="31px 'BTS Gothic',sans-serif";c.fillText(r?"V+ "+(r.voltageV*1e3).toFixed(5)+" mV / V− "+(r.reversedVoltageV===null?"OFF":(r.reversedVoltageV*1e3).toFixed(5)+" mV"):"NO ACTUAL CONTACT, CURRENT OR MEASUREMENT",34,302);
  c.fillText(phase||"Authored controls / not manufacturer software",34,359,1120);const names=[s.lidOpen?"CLOSE SHIELD":"OPEN SHIELD",s.custody==="tray"?"PLACE FILM":"RETURN FILM",s.headDown?"RETRACT PROBE":"SEAT PROBE","PARK STAGE",s.recipe==="spot"?"CALCULATE SPOT":"CALCULATE SCAN","DRY HOLD / RELEASE"];
  const enabled=[!s.headDown&&s.site.xM===0&&s.site.yM===0&&s.angleRad===0,s.lidOpen&&!s.headDown,s.custody==="chuck"&&!s.lidOpen&&(s.headDown||(!s.result&&s.recipe==="spot")),s.custody==="chuck"&&!s.headDown&&!s.lidOpen&&!!(s.site.xM||s.site.yM||s.angleRad),s.custody==="chuck"&&!s.lidOpen&&!s.result&&(s.recipe==="spot"?s.headDown:!s.headDown),true];
  names.forEach((name,i)=>{let x=25+(i%3)*390,y=i<3?461:605;let ok=enabled[i]&&(!s.held||i===5);c.fillStyle=ok?"#796449":"#4c453a";c.fillRect(x,y,365,119);c.fillStyle=ok?"#ffeed1":"#b5a58d";c.font="bold 36px 'BTS Gothic',sans-serif";c.fillText(name,x+12,y+72,342)})
 });
 const screen=new T.Mesh(new T.PlaneGeometry(.324,.204),new T.MeshBasicMaterial({map:displayTex.tex,side:T.FrontSide,toneMapped:false}));screen.name="Authored_resmap_teaching_display";screen.position.set(0,.278,-.08130);host.add(screen);
 let current=null,row=0,width=1.43,lost=false,visualFault=false,active="broad",cutaway=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:ready});
 function render(){if(!ready())return false;renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.3,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function viewParts(){applyCustodyVisibility(current,{lid,stage,chuck,lift,yaw,film,tipsLabels},active==="tips");shield.visible=!!current&&!cutaway}
 function canonicalPose(p){lid.rotation.x=p.lidX;stage.position.z=p.stageZ;chuck.rotation.y=p.chuckY;yaw.rotation.y=p.yawY;lift.position.y=p.liftY;root.updateMatrixWorld(true)}
 const parentFor=s=>s.custody==="tray"?trayMount:chuck;
 function readouts(s){current=s;if(!s?.result)row=0;row=Math.max(0,Math.min(row,(s?.result?.rows.length??1)-1));viewParts();displayTex.update({s,row})}
 function canonical(s){if(!s){readouts(null);return}canonicalPose(sourcePose(s));parentFor(s).add(film);film.position.set(0,0,0);film.quaternion.identity();root.updateMatrixWorld(true);readouts(s)}
 function fail(s,e){motion.cancel();let recovered=false,secondary="";try{canonical(s);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault(Object.freeze({recovered,message:e.message,secondary}));return false}
 function setState(s,animate=true){
  motion.cancel();try{
   const prev=current;if(!s||!prev||!animate||s.held){canonical(s);return render()}
   const start={stageZ:stage.position.z,chuckY:chuck.rotation.y,yawY:yaw.rotation.y,liftY:lift.position.y,lidX:lid.rotation.x},end=sourcePose(s);
   const target=parentFor(s),changing=film.parent!==target,old=film.getWorldPosition(new T.Vector3()),newScan=!!s.result&&!prev.result&&s.recipe!=="spot";
   readouts(s);const settle=()=>{canonical(s);requireRender()};
   let step,duration=650,orderedSegments=0;
   if(changing){
    root.updateMatrixWorld(true);const dest=target.getWorldPosition(new T.Vector3()),trayEnd=s.custody==="tray"?dest:old,chuckEnd=s.custody==="chuck"?dest:old;
    const path=[trayEnd,trayEnd.clone().add(new T.Vector3(0,.16,0)),new T.Vector3(-.14,.10,.16),new T.Vector3(0,.09,.029),chuckEnd.clone().add(new T.Vector3(0,.13,0)),chuckEnd];
    const route=s.custody==="chuck"?path:path.reverse();root.attach(film);duration=1200;
    step=t=>{const q=transferSegment(t,route.length);film.position.copy(root.worldToLocal(route[q.index].clone().lerp(route[q.index+1],q.fraction)));root.updateMatrixWorld(true);requireRender()}
   }else if(newScan){
    // Source mathematical report was stored first: this dry display shows
    // ordered sites, raised travel, lower/raise at each; never a measurement.
    const path=scanPoses(s,prev);cutaway=true;viewParts();duration=150;orderedSegments=path.length-1;let lastPhase=-1;
    step=(index,fraction)=>{canonicalPose(fraction===0?path[index]:fraction===1?path[index+1]:poseInterpolate(path[index],path[index+1],fraction));if(index!==lastPhase){lastPhase=index;const i=Math.min(s.result.rows.length-1,Math.floor(index/3)),p=["RAISED TRAVEL","DRY SEAT","DRY RETRACT"][index%3];displayTex.update({s,row:i,phase:"ILLUSTRATIVE "+s.result.rows[i].siteId+" / "+p})}requireRender()}
   }else if(Object.keys(start).every(k=>start[k]===end[k])){settle();return true}
   else step=t=>{canonicalPose(poseInterpolate(start,end,t));requireRender()};
   let failed=false;const onError=e=>{failed=true;fail(s,e)};
   if(orderedSegments)motion.startOrdered(orderedSegments,duration,step,settle,onError);else motion.start(duration,step,settle,onError);
   return !failed&&!visualFault;
  }catch(e){return fail(s,e)}
 }
 function setPose(name){
  active=name;cutaway=["chuck","head","tips"].includes(name);viewParts();root.updateMatrixWorld(true);
  if(name==="tips"){
   const target=yaw.localToWorld(new T.Vector3(0,.2107,.005)),pos=yaw.localToWorld(new T.Vector3(0,.2143,.065));
   camera.position.copy(pos);orbit.target.copy(target);width=.016;
  }else{const p=POSES[name];if(!p)throw Error("Unknown pose");camera.position.fromArray(p.position);orbit.target.fromArray(p.target);width=p.width}
  camera.zoom=1;orbit.update();resize()
 }
 function theme(which){const c=colors[which]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 const ray=new T.Raycaster();let down=null;
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!ready()){down=null;return}down=null;
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
  const hit=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
  if(!current||!hit||motion.busy)return;const obj=hit.object;let cmd=null,name=obj.name;
  if(obj===screen&&hit.uv?.y<.39){const col=Math.min(2,Math.floor(hit.uv.x*3)),idx=hit.uv.y>.21?col:col+3;cmd=["lid",current.custody==="tray"?"load":"remove","head","park",current.recipe==="spot"?"run":"scan",current.held?"release":"hold"][idx]}
  else if(obj===tray){cmd="load";name=tray.name}
  else for(let o=obj;o;o=o.parent){
   if(o===film){cmd=current.custody==="tray"?"load":current.lidOpen?"remove":null;name="film";break}
   if(o===shield){cmd="lid";name="shield";break}
   if(o===lift){cmd="head";name="probe_lift";break}
   if(o===runSwitch){cmd=current.recipe==="spot"?"run":null;name="run_switch";break}
  }
  if(cmd)onAct(cmd,null,"model:"+name)
 });
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 canonical(null);setPose("broad");theme("dark");
 return {setState,setPose,theme,toggleCutaway(){cutaway=!cutaway;viewParts();render();return cutaway},inspectRow(i){row=i;displayTex.update({s:current,row});render()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current);requireRender();resize()},project(name,local=[0,0,0]){return projectWhenRecovered(current,()=>{root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]})},metrics(){const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");root.updateMatrixWorld(true);return {filmParent:current?film.parent.name:null,filmUUID:current?film.uuid:null,filmVisible:film.visible,lidVisible:lid.visible,stageVisible:stage.visible,chuckVisible:chuck.visible,liftVisible:lift.visible,yawVisible:yaw.visible,tipsLabelsVisible:tipsLabels.visible,lidX:current?lid.rotation.x:null,stagePosition:current?stage.position.toArray():null,chuckY:current?chuck.rotation.y:null,yawY:current?yaw.rotation.y:null,liftY:current?lift.position.y:null,tipWorld:current?[1,2,3,4].map(i=>get("P"+i).getWorldPosition(new T.Vector3()).toArray()):null,filmWorld:current?film.localToWorld(new T.Vector3(0,.2082,0)).toArray():null,cutaway,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}};
}
