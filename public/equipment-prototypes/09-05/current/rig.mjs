import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
export {T};
const decoder=new TextDecoder(), req=(v,msg)=>{if(!v)throw Error(msg)};
export const ROOT="Original_465B_source", CRT=Object.freeze({center:[0,.09,.2125],width:.1,height:.08,division:.01,faceZ:.21312});
const palette={dark:{bg:0x26231e,floor:0x302c26,grid:0x796a52},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes){
 const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");
 const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB chunks");
 const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===37&&j.meshes.length===28&&j.materials.length===14&&!j.images,"Unexpected original 465B model");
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
export const STATIC_REGIONS=Object.freeze([
 {name:"Derived_CH2_vdiv",node:"Static · Soft-touch switches",center:[-.101,.047,.214],rx:.013002,ry:.013002,rz:.004002,expect:156},
 {name:"Derived_CH2_position",node:"Static · Soft-touch switches",center:[-.127,.065,.214],rx:.006602,ry:.006602,rz:.003002,expect:156},
 {name:"Derived_CH2_coupling",node:"Static · Ivory front switches",center:[-.104,.036,.213],rx:.001702,ry:.002002,rz:.001502,expect:188},
 {name:"Derived_CH1_select",node:"Static · Ivory front switches",center:[-.080,.094,.2125],rx:.003002,ry:.003002,rz:.002002,expect:188},
 {name:"Derived_CH2_select",node:"Static · Ivory front switches",center:[-.080,.057,.2125],rx:.003002,ry:.003002,rz:.002002,expect:188}
].map(x=>Object.freeze(x)));
// Recover exact component triangles from joined material meshes by the
// original Blender builder's declared source envelopes. No new knob solid.
export function revealSourceRegions(g){
 const {root,get}=g;root.updateMatrixWorld(true);const records=[];
 for(const s of STATIC_REGIONS){
  const old=get(s.node);req(old.isMesh&&old.geometry.index,"Unexpected joined source mesh");
  const geom=old.geometry,idx=geom.index.array,keep=[],part=[],v=new T.Vector3(),c=new T.Vector3(...s.center);
  const inside=i=>{v.fromBufferAttribute(geom.attributes.position,i).applyMatrix4(old.matrixWorld);return Math.abs(v.x-c.x)<=s.rx&&Math.abs(v.y-c.y)<=s.ry&&Math.abs(v.z-c.z)<=s.rz};
  for(let i=0;i<idx.length;i+=3){const tri=[idx[i],idx[i+1],idx[i+2]];(tri.every(inside)?part:keep).push(...tri)}
  req(part.length===s.expect*3&&keep.length+part.length===idx.length,"Source component triangle region mismatch: "+s.name+" "+part.length/3);
  const slice=indices=>{const x=geom.clone();x.setIndex(indices);const y=x.toNonIndexed();x.dispose();y.computeBoundingBox();y.computeBoundingSphere();return y};
  // Retain indexed unused attributes in the remaining source mesh so further
  // region extraction refers to the same direct source vertex coordinates.
  const rest=geom.clone();rest.setIndex(keep);rest.computeBoundingBox();old.geometry=rest;
  const component=slice(part);component.applyMatrix4(old.matrixWorld);component.translate(-c.x,-c.y,-c.z);component.computeBoundingBox();
  const obj=new T.Mesh(component,old.material);obj.name=s.name;obj.userData={sourceNode:s.node,derivedRegion:s.name};obj.position.copy(c);root.add(obj);root.updateMatrixWorld(true);
  records.push({name:s.name,source:s.node,triangles:part.length/3,center:s.center})
 }
 return records;
}
export const SOURCE_CONTROLS=Object.freeze({
 front_vdiv:{action:"step-y",target:"CH1"},Derived_CH2_vdiv:{action:"step-y",target:"CH2"},
 front_position:{action:"step-position",target:"CH1"},Derived_CH2_position:{action:"step-position",target:"CH2"},
 front_coupling:{action:"cycle-coupling",target:"CH1"},Derived_CH2_coupling:{action:"cycle-coupling",target:"CH2"},
 front_time:{action:"step-x",target:"GLOBAL"},front_level:{action:"step-level",target:"GLOBAL"},
 front_slope:{action:"cycle-slope",target:"GLOBAL"},front_intensity:{action:"step-intensity",target:"GLOBAL"},front_focus:{action:"step-focus",target:"GLOBAL"},
 front_power:{action:"power"},front_auto:{action:"mode",value:"AUTO"},front_normal:{action:"mode",value:"NORM"},front_single:{action:"arm"},
 Derived_CH1_select:{action:"select",value:"CH1"},Derived_CH2_select:{action:"select",value:"CH2"},front_calibrator:{action:"source",value:"cal"}
});
const PORTS=Object.freeze({in_ch1:"CH1",in_ch2:"CH2",ext_a:"EXT A (inspection)",ext_b:"EXT B (inspection)",rear_gate_a:"A + GATE (inspection)",rear_gate_b:"B + GATE (inspection)",rear_ch1_out:"CH1 OUT (inspection)",rear_z:"EXT Z (inspection)"});
export const portNames=Object.freeze(Object.keys(PORTS));
export function sourceHit(ray,g){
 const {root,get}=g;root.updateMatrixWorld(true);
 const first=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
 if(!first)return null;const o=first.object,n=o.name,source=o.userData.sourceNode??"";
 if(SOURCE_CONTROLS[n])return {node:n,source,action:SOURCE_CONTROLS[n],point:first.point.toArray()};
 // The red cap is part of the source's combined group; classify an ACTUAL
 // first hit by its declared physical center, never an invisible proxy.
 if(source==="Static · Variable knob red caps"){for(const name of ["front_vdiv","Derived_CH2_vdiv","front_time"]){const p=get(name).getWorldPosition(new T.Vector3());if(Math.hypot(first.point.x-p.x,first.point.y-p.y)<.006&&Math.abs(first.point.z-p.z-.005)<.004)return {node:name,source,action:SOURCE_CONTROLS[name],point:first.point.toArray()}}}
 if(["Static · Nickel-plated connectors","Static · Socket recesses","Static · BNC center conductor"].includes(source)){
  for(const name of portNames){const p=get(name).getWorldPosition(new T.Vector3());if(Math.hypot(first.point.x-p.x,first.point.y-p.y)<=.0062&&Math.abs(first.point.z-p.z)<=.0043)return {node:name,source,action:{action:["in_ch1","in_ch2"].includes(name)?"port":"inspect",value:PORTS[name]},point:first.point.toArray()}}
  const c=get("front_calibrator").getWorldPosition(new T.Vector3());if(Math.abs(first.point.x-c.x)<.008&&Math.abs(first.point.y-c.y)<.003&&Math.abs(first.point.z-c.z)<.004)return {node:"front_calibrator",source,action:SOURCE_CONTROLS.front_calibrator,point:first.point.toArray()}
 }
 return {node:n,source,point:first.point.toArray(),blocked:true}
}
export function controlPose(s,part){
 if(!s)return {rotation:0,dy:0,dz:0};
 const c=part.startsWith("Derived_CH2")?"CH2":"CH1",ch=s.channels[c],u=s.global;
 const angle=(v,lo,hi)=>-2.1+4.2*(v-lo)/(hi-lo);
 const vs=[.005,.01,.02,.05,.1,.2,.5,1,2,5],ts=[.1,.2,.5,1,2,5];
 let rotation=0,dy=0,dz=0;
 if(["front_vdiv","Derived_CH2_vdiv"].includes(part))rotation=angle(vs.indexOf(ch.vDiv),0,9);
 else if(["front_position","Derived_CH2_position"].includes(part))rotation=angle(ch.posDiv,-4,4);
 else if(["front_coupling","Derived_CH2_coupling"].includes(part))dy=(part==="Derived_CH2_coupling"?-.0027:-.0020)+(["AC","GND","DC"].indexOf(ch.coupling)-1)*.00065;
 else if(part==="front_time")rotation=angle(ts.indexOf(u.msDiv),0,5);
 else if(part==="front_level")rotation=angle(u.levelV,-5,5);
 else if(part==="front_intensity")rotation=angle(u.intensity,.1,1);
 else if(part==="front_focus")rotation=angle(u.focus,0,1);
 else if(part==="front_slope")dy=u.slope==="rising"?.0007:-.0007;
 else if(part==="front_power")dz=s.power?.0012:0;
 else if(part==="front_auto")dz=u.mode==="AUTO"?-.001:0;
 else if(part==="front_normal")dz=u.mode==="NORM"?-.001:0;
 else if(part==="front_single")dz=u.mode==="SINGLE"?-.001:0;
 else if(part==="Derived_CH1_select")dz=s.selected==="CH1"?-.001:0;
 else if(part==="Derived_CH2_select")dz=s.selected==="CH2"?-.001:0;
 return {rotation,dy,dz}
}
export const POSES=Object.freeze({
 overall:{position:[.46,.28,.5],target:[0,.08,0],width:.72},
 front:{position:[0,.08,.8],target:[0,.08,0],width:.72},
 rear:{position:[0,.08,-.8],target:[0,.08,0],width:.72},
 side:{position:[.8,.08,0],target:[0,.08,0],width:.72},
 installation:{position:[-.46,.27,.50],target:[0,.08,0],width:.72},
 controls:{position:[0,.08,.8],target:[0,.08,.213],width:.36},
 left:{position:[-.112,.082,.8],target:[-.112,.082,.213],width:.15},
 right:{position:[.110,.083,.8],target:[.110,.083,.213],width:.15},
 crt:{position:[0,.09,.8],target:[0,.09,.213],width:.16},
 rearPorts:{position:[.05,.09,-.8],target:[.05,.09,-.213],width:.14}
});
const noRay=()=>{};
function labelTexture(text,w=512,h=128){
 const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");ctx.fillStyle="#24211c";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#c1a978";ctx.lineWidth=3;ctx.strokeRect(4,4,w-8,h-8);ctx.fillStyle="#f1dcae";ctx.font="bold 39px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,w/2,h/2,w-16);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
function board(name,text,x,y,z,w,h){const n=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:labelTexture(text),toneMapped:false,depthTest:false}));n.name=name;n.position.set(x,y,z);n.raycast=noRay;n.renderOrder=30;return n}
function makeScreen(){
 const c=document.createElement("canvas");c.width=1000;c.height=800;const ctx=c.getContext("2d");const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 function draw(s,result){const w=1000,h=800;ctx.fillStyle="#112a2d";ctx.fillRect(0,0,w,h);const grad=ctx.createRadialGradient(500,400,60,500,400,650);grad.addColorStop(0,"#214b4b");grad.addColorStop(1,"#102c30");ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 ctx.lineWidth=2;ctx.strokeStyle="#477071";for(let i=0;i<=10;i++){ctx.beginPath();ctx.moveTo(i*100,0);ctx.lineTo(i*100,h);ctx.stroke()}for(let i=0;i<=8;i++){ctx.beginPath();ctx.moveTo(0,i*100);ctx.lineTo(w,i*100);ctx.stroke()}
 ctx.strokeStyle="#6f9a90";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,400);ctx.lineTo(w,400);ctx.moveTo(500,0);ctx.lineTo(500,h);ctx.stroke();
 ctx.strokeStyle="#638780";ctx.lineWidth=1.5;for(let i=0;i<=50;i++){ctx.beginPath();ctx.moveTo(i*20,393);ctx.lineTo(i*20,407);ctx.stroke()}for(let i=0;i<=40;i++){ctx.beginPath();ctx.moveTo(493,i*20);ctx.lineTo(507,i*20);ctx.stroke()}
 if(s?.power&&result?.screen?.length){ctx.save();ctx.beginPath();ctx.rect(2,2,w-4,h-4);ctx.clip();ctx.beginPath();for(const [i,p] of result.screen.entries()){const x=100*p.spotXDiv,y=400-100*p.spotYDiv;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}
 const alpha=.45+.55*s.global.intensity,blur=2+9*(1-s.global.focus);ctx.strokeStyle="rgba(105,255,174,"+alpha+")";ctx.shadowColor="#64ffb5";ctx.shadowBlur=blur*2;ctx.lineWidth=3+blur*.7;ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle="rgba(216,255,217,"+alpha+")";ctx.lineWidth=1.6+blur*.2;ctx.stroke();ctx.restore()}
 texture.needsUpdate=true;}
 draw(null,null);return {texture,draw}
}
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

export function createRig(canvas,model,onInput,onFault=()=>{},beforeDraw=()=>true){
 const geo=makeGeometry(model),{root,get}=geo,regions=revealSourceRegions(geo);
 const scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
 scene.add(new T.HemisphereLight(0xfdf4e3,0x71848a,2.45));const key=new T.DirectionalLight(0xfff1d7,2.5);key.position.set(.35,.65,.40);scene.add(key);const fill=new T.DirectionalLight(0xd7ecff,1.3);fill.position.set(-.4,.25,-.35);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshStandardMaterial({color:palette.dark.floor,roughness:.92}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;floor.raycast=noRay;scene.add(floor);
 const grid=new T.GridHelper(3,60,palette.dark.grid,palette.dark.grid);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.24;grid.raycast=noRay;scene.add(grid);
 const screen=makeScreen(),glass=new T.Mesh(new T.PlaneGeometry(CRT.width,CRT.height),new T.MeshBasicMaterial({map:screen.texture,toneMapped:false}));glass.name="Authored_CRT_trace_surface";glass.position.set(0,.09,CRT.faceZ);glass.raycast=noRay;root.add(glass);
 const controls=Object.keys(SOURCE_CONTROLS).filter(n=>SOURCE_CONTROLS[n].action!=="source"),base={};
 for(const n of controls){const o=get(n);base[n]={pos:o.position.clone(),quat:o.quaternion.clone()}}
 // A screen-visible setting index is an authored teaching indication,
 // not an OEM measured shaft angle. It follows the actual source knob.
 const markerMat=new T.MeshBasicMaterial({color:0xe5d5a4,toneMapped:false}),markerNames=["front_vdiv","Derived_CH2_vdiv","front_time","front_position","Derived_CH2_position","front_level","front_intensity","front_focus"],markers=[];
 for(const n of markerNames){const o=get(n),large=["front_vdiv","Derived_CH2_vdiv","front_time"].includes(n),m=new T.Mesh(new T.BoxGeometry(.0008,large?.0034:.0024,.00045),markerMat);m.name="Authored_index_"+n;m.position.set(0,large?.0095:.0045,large?.00465:.00355);m.raycast=noRay;o.add(m);markers.push(m)}
 const leds={};for(const n of ["led_power","led_ready","led_trigger"]){const o=get(n);o.material=o.material.clone();leds[n]=o.material}
 const routeRing=new T.Mesh(new T.TorusGeometry(.0073,.0006,8,48),new T.MeshBasicMaterial({color:0xefd38b,toneMapped:false}));routeRing.name="Authored_virtual_port_indicator";routeRing.raycast=noRay;root.add(routeRing);
 const labels=[
  {view:"left",o:board("Authored_CH1_port_label","CH 1 OR X",-.165,.085,.222,.037,.009)},
  {view:"left",o:board("Authored_CH2_port_label","CH 2 OR Y",-.165,.032,.222,.037,.009)},
  {view:"right",o:board("Authored_EXT_A_label","EXT A",.165,.033,.222,.027,.008)},
  {view:"right",o:board("Authored_EXT_B_label","EXT B",.165,.103,.222,.027,.008)}
 ];for(const l of labels)root.add(l.o);
 const scaleGroup=new T.Group();scaleGroup.name="Authored_10mm_scale";scaleGroup.position.set(0,.143,.225);root.add(scaleGroup);
 const scaleBg=new T.Mesh(new T.PlaneGeometry(.052,.014),new T.MeshBasicMaterial({color:0x24211c,toneMapped:false,depthTest:false}));scaleBg.raycast=noRay;scaleBg.renderOrder=31;scaleBg.material.depthWrite=false;scaleBg.position.y=.002;scaleGroup.add(scaleBg);
 function scalePart(name,x,y,w,h){const o=new T.Mesh(new T.BoxGeometry(w,h,.0003),new T.MeshBasicMaterial({color:0xeed6a3,toneMapped:false,depthTest:false}));o.name=name;o.position.set(x,y,.001);o.raycast=noRay;o.renderOrder=32;scaleGroup.add(o);return o}
 scalePart("Authored_10mm_bar",0,-.002,.01,.0005);scalePart("Authored_10mm_tick_0",-.005,-.002,.0005,.0028);scalePart("Authored_10mm_tick_1",.005,-.002,.0005,.0028);
 const scaleLabel=board("Authored_10mm_label","10 mm / division",0,.005,.002,.044,.009);scaleLabel.renderOrder=33;scaleGroup.add(scaleLabel);
 const camera=new T.OrthographicCamera(-.36,.36,.3,-.3,.0002,10),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.45;orbit.maxZoom=8;
 let current=null,currentPreview=null,active="overall",width=.72,lost=false,visualFault=false,down=null;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 function display(s,result){
  const trace=!!s?.power&&!!result?.screen?.length&&s.selected===s.route?.target;
  screen.draw(s,trace?result:null);
  routeRing.visible=!!s?.route;if(s?.route){const port=get(s.route.target==="CH1"?"in_ch1":"in_ch2");routeRing.position.copy(port.getWorldPosition(new T.Vector3()));routeRing.position.z+=.004}
  for(const [n,m] of Object.entries(leds)){const on=n==="led_power"?!!s?.power:n==="led_ready"?!!s?.armed:!!trace&&result?.outcome==="triggered";m.color.setHex(on?0x69e387:0x314434);m.emissive.setHex(on?0x22b95a:0x000000);m.emissiveIntensity=on?.6:0}
  for(const m of markers)m.visible=!!s;
 }
 function annotations(){for(const l of labels)l.o.visible=!!current&&active===l.view;scaleGroup.visible=!!current&&active==="crt"}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function drawPose(n,p){const o=get(n),b=base[n];o.position.copy(b.pos);o.position.y+=p.dy;o.position.z+=p.dz;o.quaternion.copy(b.quat).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),p.rotation))}
 function canonical(s,result){current=s;currentPreview=result;for(const n of controls)drawPose(n,controlPose(s,n));root.updateMatrixWorld(true);display(s,result);annotations()}
 function fail(s,result,e){motion.cancel();let recovered=false,secondary="";try{canonical(s,result);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,result,animate=true){
  motion.cancel();try{const old=current;if(!s||!old||!animate){canonical(s,result);return render()}
   const changes=controls.map(n=>({n,a:controlPose(old,n),b:controlPose(s,n)})).filter(x=>JSON.stringify(x.a)!==JSON.stringify(x.b));current=s;currentPreview=result;display(s,result);annotations();
   if(!changes.length){canonical(s,result);return render()}
   let failed=false;const settle=()=>{canonical(s,result);requireRender()},onError=e=>{failed=true;fail(s,result,e)};
   motion.startOrdered(1,180,(_,f)=>{for(const x of changes)drawPose(x.n,f===1?x.b:{rotation:x.a.rotation+(x.b.rotation-x.a.rotation)*f,dy:x.a.dy+(x.b.dy-x.a.dy)*f,dz:x.a.dz+(x.b.dz-x.a.dz)*f});root.updateMatrixWorld(true);requireRender()},settle,onError);
   return !failed&&!visualFault;
  }catch(e){return fail(s,result,e)}
 }
 function pose(name){req(Object.hasOwn(POSES,name),"Unknown camera");active=name;const q=POSES[name];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;orbit.update();resize()}
 function theme(v){const p=palette[v]||palette.dark;scene.background=new T.Color(p.bg);floor.material.color.setHex(p.floor);if(grid.geometry.attributes.color){const c=new T.Color(p.grid),a=grid.geometry.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true}render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready())return;
  const r=canvas.getBoundingClientRect();root.updateMatrixWorld(true);ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);const hit=sourceHit(ray,geo);if(hit&&!hit.blocked)onInput(hit)
 });
 function metrics(){const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");root.updateMatrixWorld(true);const known=!!current;return {instrumentUUID:known?root.uuid:null,sourceBodyUUID:known?get("Blue metal wrap").uuid:null,traceSurfaceUUID:known?glass.uuid:null,sourceTriangles:triangleCount(root),derivedRegions:regions,controls:known?Object.fromEntries(controls.map(n=>{const o=get(n);return [n,{uuid:o.uuid,position:o.position.toArray(),quaternion:o.quaternion.toArray(),pose:controlPose(current,n)}]})):null,route:known?current.route:null,routeRingVisible:routeRing.visible,routeRingWorld:routeRing.visible?routeRing.position.toArray():null,traceVisible:known&&current.power&&!!currentPreview?.screen?.length,tracePoints:known&&current.power?currentPreview?.screen?.length??0:0,traceOutcome:known&&current.power?currentPreview?.outcome??null:null,scaleVisible:scaleGroup.visible,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 theme("dark");pose("overall");canonical(null,null);render();
 return {setState,pose,theme,metrics,get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();try{canonical(current,currentPreview)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current,currentPreview);requireRender();resize()},project(name,local=[0,0,0]){if(!current)return null;root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.x+(p.x+1)*r.width/2,r.y+(1-p.y)*r.height/2]}}
}
