import * as T from "../../../vendor/three/three.module.js";
import {CHANNELS,PORTS,excerpt} from "./state.mjs";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
export {T};
const decoder=new TextDecoder(), req=(v,msg)=>{if(!v)throw Error(msg)};
export const ROOT="Original_33622A_source",LCD=Object.freeze({center:[-.049,.054,.1475],width:.099,height:.051,faceZ:.14812});
const palette={dark:{bg:0x26231e,floor:0x302c26,grid:0x796a52},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes){
 const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");
 const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB chunks");
 const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===20&&j.meshes.length===19&&j.materials.length===12&&!j.images,"Unexpected original 33622A model");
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
const region=(name,center,rx,ry,rz)=>Object.freeze({name,node:"Static front switches",center,rx:rx+.000002,ry:ry+.000002,rz:rz+.000002,expect:188});
export const STATIC_REGIONS=Object.freeze([
 ...[-.088,-.07,-.052,-.034,-.016,.002].map((x,i)=>region("Derived_soft_"+i,[x,.022,.1442],.0075,.0035,.0025)),
 ...Array.from({length:7},(_,i)=>region("Derived_fixed_"+i,[.017,.078-i*.01,.1443],.007,.0035,.0025)),
 ...Array.from({length:12},(_,i)=>region("Derived_key_"+i,[.037+i%3*.015,.078-Math.floor(i/3)*.0102,.1443],.005,.0038,.0024)),
 ...[.092,.107].map((x,i)=>region("Derived_cursor_"+i,[x,.042,.1443],.006,.0038,.0024))
]);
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
export const SOFT_NAMES=Object.freeze(["SINE","SQUARE","TRIANGLE","DC","CH1","CH2"]);
const fixedNames=["FUNC","PARAM","UNITS","MOD","SWEEP","BURST","SYS"],keyNames=["1","2","3","4","5","6","7","8","9",".","0","±"];
const fixedPart=Object.freeze({
 front_power:{action:"power"},front_trigger:{action:"capture"},front_ch1:{action:"toggle",channel:"CH1"},front_ch2:{action:"toggle",channel:"CH2"},front_dial:{action:"step",direction:1},
 front_lcd:{action:"inspect",label:"Source display / authored dry waveform preview"}
});
export const SOURCE_CONTROLS=Object.freeze({...fixedPart,...Object.fromEntries(SOFT_NAMES.map((name,i)=>["Derived_soft_"+i,i<4?{action:"waveform",value:["sine","square","triangle","dc"][i]}:{action:"focus",channel:name}])),...Object.fromEntries(fixedNames.map((name,i)=>["Derived_fixed_"+i,i===0?{action:"cycle-waveform"}:{action:"inspect",label:"Source "+name+" key; outside modeled virtual action"}])),...Object.fromEntries(keyNames.map((name,i)=>["Derived_key_"+i,{action:"inspect",label:"Source keypad "+name+"; use accessible dry numeric fields"}])),Derived_cursor_0:{action:"inspect",label:"Source left cursor key; inspection only"},Derived_cursor_1:{action:"inspect",label:"Source right cursor key; inspection only"}});
export const PORT_ANCHORS=Object.freeze({
 port_ch1:{center:[.069,.018,.1465],action:"port",channel:"CH1",label:"CH1 output; named virtual source only"},
 port_ch2:{center:[.097,.018,.1465],action:"port",channel:"CH2",label:"CH2 output; named virtual source only"},
 port_sync:{center:[.04,.018,.1465],action:"inspect",label:"SYNC: ideal event timestamps only; no voltage model"},
 rear_ext_trigger:{center:[.071,.032,-.1465],action:"inspect",label:"EXT TRIG: inspection only"},
 rear_ref_in:{center:[.091,.074,-.1465],action:"inspect",label:"10 MHz IN: source builder geometry only"},
 rear_ref_out:{center:[.071,.074,-.1465],action:"inspect",label:"10 MHz OUT: source builder geometry only"},
 rear_mod_in:{center:[.091,.032,-.1465],action:"inspect",label:"MOD IN: source builder geometry only"}
});
function actionForPort(n){const {center,...a}=PORT_ANCHORS[n];return a}
export function sourceHit(ray,g){
 const {root,get}=g;root.updateMatrixWorld(true);
 const first=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
 if(!first)return null;
 const o=first.object,n=o.name,source=o.userData.sourceNode??"",p=first.point;
 if(SOURCE_CONTROLS[n])return {node:n,source,action:SOURCE_CONTROLS[n],point:p.toArray()};
 if(PORT_ANCHORS[n])return {node:n,source,action:actionForPort(n),point:p.toArray()};
 // Labels on the physical source key are valid first hits only within its
 // own documented builder envelope, never transparent through another part.
 if(source==="Panel legends"){
  for(const q of STATIC_REGIONS)if(Math.abs(p.x-q.center[0])<=q.rx&&Math.abs(p.y-q.center[1])<=q.ry&&Math.abs(p.z-q.center[2])<=q.rz+.001)return {node:q.name,source,action:SOURCE_CONTROLS[q.name],point:p.toArray()};
 }
 if(["Static · Nickel-plated connectors","Static · Socket recesses","Static · BNC center conductor"].includes(source)){
  for(const [name,v] of Object.entries(PORT_ANCHORS)){const c=v.center;if(Math.hypot(p.x-c[0],p.y-c[1])<=.0062&&Math.abs(p.z-c[2])<=.0044)return {node:name,source,action:actionForPort(name),point:p.toArray()}}
 }
 return {node:n,source,point:p.toArray(),blocked:true}
}
export function controlPose(s,n){
 const q={rotation:0,dy:0,dz:0};if(!s)return q;
 if(n==="front_dial")q.rotation=(s.channels[s.focus].frequencyHz-1000)/100*.12;
 if(n==="front_ch1"||n==="front_ch2")q.dz=s.channels[n==="front_ch1"?"CH1":"CH2"].enabled?-.0008:0;
 return q
}
export const POSES=Object.freeze({
 overall:{position:[.35,.24,.42],target:[0,.052,0],width:.52},front:{position:[0,.052,.55],target:[0,.052,0],width:.52},
 rear:{position:[0,.052,-.55],target:[0,.052,0],width:.52},side:{position:[.55,.052,0],target:[0,.052,0],width:.52},
 installation:{position:[-.35,.24,.42],target:[0,.052,0],width:.52},
 controls:{position:[.04,.055,.55],target:[.04,.055,.146],width:.19},lcd:{position:[-.049,.058,.55],target:[-.049,.058,.148],width:.145},
 ports:{position:[.068,.029,.55],target:[.068,.029,.146],width:.115},rearPorts:{position:[.078,.057,-.55],target:[.078,.057,-.146],width:.13}
});
const noRay=()=>{},chColors={CH1:"#e7b94d",CH2:"#75c888"};
function labelTexture(text,w=512,h=128,{back="#24211c",ink="#f1dcae",border=true,font=39}={}){
 const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");ctx.fillStyle=back;ctx.fillRect(0,0,w,h);
 if(border){ctx.strokeStyle="#c1a978";ctx.lineWidth=3;ctx.strokeRect(4,4,w-8,h-8)}
 ctx.fillStyle=ink;ctx.font="bold "+font+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,w/2,h/2,w-16);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
function board(name,text,x,y,z,w,h,style={}){
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:labelTexture(text,512,128,style),toneMapped:false,depthTest:false,depthWrite:false}));o.name=name;o.position.set(x,y,z);o.raycast=noRay;o.renderOrder=30;return o
}
function makeScreen(){
 const c=document.createElement("canvas");c.width=1188;c.height=612;const ctx=c.getContext("2d"),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 function txt(t,x,y,size=30,color="#e9dec4",align="left"){ctx.fillStyle=color;ctx.font="bold "+size+"px Arial";ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,x,y)}
 function fmt(v,d=4){return Number.isFinite(v)?String(Number(v.toFixed(d))):"—"}
 function draw(s,result,views){
  ctx.fillStyle="#101a1f";ctx.fillRect(0,0,1188,612);ctx.strokeStyle="#6d725a";ctx.lineWidth=3;ctx.strokeRect(2,2,1184,608);
  if(!s){txt("REFERENCE DISPLAY",594,292,45,"#97977c","center");texture.needsUpdate=true;return}
  txt("33622A  /  DRY SOURCE",25,27,34);txt(s.powered?"VIRTUAL ON":"STANDBY",1162,28,30,s.powered?"#e6dcad":"#85856e","right");
  for(const [i,k] of CHANNELS.entries()){const x=25+i*577,ch=s.channels[k];ctx.strokeStyle=chColors[k];ctx.lineWidth=s.focus===k?5:2;ctx.strokeRect(x,56,557,110);
   txt(k+"  "+(ch.enabled?"ON":"OFF")+(s.focus===k?"  • FOCUS":""),x+15,81,30,chColors[k]);txt(ch.function.toUpperCase()+"  "+fmt(ch.frequencyHz)+" Hz",x+15,115,28);txt(fmt(views[k].amplitudeVpp)+" Vpp ref / "+(ch.enabled?fmt(views[k].actualVpp)+" Vpp modeled":"no output samples"),x+15,144,24);
  }
  const data=result?.channels?.length?excerpt(result):null,x0=105,x1=1161,y0=211,y1=504,mid=(y0+y1)/2;
  ctx.fillStyle="#101d23";ctx.fillRect(x0,y0,x1-x0,y1-y0);ctx.strokeStyle="#485456";ctx.lineWidth=2;
  for(let i=0;i<=8;i++){let x=x0+(x1-x0)*i/8;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke()}
  for(let i=0;i<=4;i++){let y=y0+(y1-y0)*i/4;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke()}
  txt("Modeled load V",x0,186,26);txt("Time preview (ms)",x1,186,26,"#e9dec4","right");
  if(data){
   txt("+"+fmt(data.bound),x0-10,y0,24,"#e9dec4","right");txt("0",x0-10,mid,24,"#e9dec4","right");txt("−"+fmt(data.bound),x0-10,y1,24,"#e9dec4","right");
   txt("0",x0,524,23);txt(fmt(data.windowS*1000),x1,524,23,"#e9dec4","right");
   ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
   for(const ch of result.channels){ctx.strokeStyle=chColors[ch.id];ctx.lineWidth=4;ctx.beginPath();for(const [j,i] of data.indices.entries()){const x=x0+(x1-x0)*i/data.end,y=mid-(y1-y0)/2*ch.samples[i]/data.bound;if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.stroke()}ctx.restore()
  }else txt(s.powered?"NO VALID MODELED PREVIEW":"VIRTUAL OUTPUTS OFF",(x0+x1)/2,mid,31,"#9ea594","center");
  for(const [i,n] of SOFT_NAMES.entries()){const x=8+i*196;ctx.fillStyle="#31382e";ctx.fillRect(x,552,188,52);ctx.strokeStyle="#777e62";ctx.strokeRect(x,552,188,52);txt(n,x+94,578,24,i>=4?chColors[n]:"#e9dec4","center")}
  texture.needsUpdate=true
 }
 draw(null,null,null);return {texture,draw}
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
 const geo=makeGeometry(model),{root,get}=geo,regions=revealSourceRegions(geo),scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 scene.add(new T.HemisphereLight(0xfff1db,0x85949a,2.25));const key=new T.DirectionalLight(0xfff0d5,2.4);key.position.set(.28,.58,.38);scene.add(key);const fill=new T.DirectionalLight(0xd7eaff,1.25);fill.position.set(-.3,.23,-.3);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshStandardMaterial({color:palette.dark.floor,roughness:.94}));floor.rotation.x=-Math.PI/2;floor.position.y=-.0018;floor.raycast=noRay;scene.add(floor);
 const grid=new T.GridHelper(2.6,52,palette.dark.grid,palette.dark.grid);grid.position.y=-.0008;grid.material.transparent=true;grid.material.opacity=.20;grid.raycast=noRay;scene.add(grid);
 const screen=makeScreen(),glass=new T.Mesh(new T.PlaneGeometry(LCD.width,LCD.height),new T.MeshBasicMaterial({map:screen.texture,toneMapped:false}));glass.name="Authored_LCD_surface";glass.position.set(LCD.center[0],LCD.center[1],LCD.faceZ);glass.raycast=noRay;root.add(glass);
 const controls=Object.keys(SOURCE_CONTROLS).filter(n=>n!=="front_lcd"),base={};
 for(const n of controls){const o=get(n);base[n]={pos:o.position.clone(),quat:o.quaternion.clone()}}
 const dial=get("front_dial"),mark=new T.Mesh(new T.BoxGeometry(.0012,.0004,.0036),new T.MeshBasicMaterial({color:0xe8c67e,toneMapped:false}));mark.name="Authored_dial_index";mark.position.set(0,.00525,-.009);mark.raycast=noRay;dial.add(mark);
 const mats={};for(const n of ["front_ch1","front_ch2","front_power"]){const o=get(n);o.material=o.material.clone();mats[n]=o.material}
 const numericLabels=keyNames.map((name,i)=>{const o=board("Authored_key_legend_"+i,name,0,0,.0026,.0078,.0039,{back:"#343a3c",ink:"#efedce",border:false,font:92});get("Derived_key_"+i).add(o);return o});
 const cursorLabels=[["←",0],["→",1]].map(([name,i])=>{const o=board("Authored_cursor_legend_"+i,name,0,0,.0026,.0085,.004,{back:"#343a3c",ink:"#efedce",border:false,font:92});get("Derived_cursor_"+i).add(o);return o});
 const labels=[["SYNC",.04],["CH1",.069],["CH2",.097]].map(([t,x])=>{const o=board("Authored_port_"+t,t,x,-.006,.154,.024,.006);root.add(o);return o});
 const ring=new T.Mesh(new T.TorusGeometry(.0074,.00047,8,48),new T.MeshBasicMaterial({color:0xebd5a5,toneMapped:false}));ring.name="Authored_named_focus_ring";ring.raycast=noRay;root.add(ring);
 const scaleGroup=new T.Group();scaleGroup.name="Authored_10mm_scale";scaleGroup.position.set(-.049,.101,.157);root.add(scaleGroup);
 const bg=new T.Mesh(new T.PlaneGeometry(.048,.013),new T.MeshBasicMaterial({color:0x24211c,toneMapped:false,depthTest:false,depthWrite:false}));bg.raycast=noRay;bg.renderOrder=31;bg.position.y=.001;scaleGroup.add(bg);
 function scalePart(name,x,y,w,h){const o=new T.Mesh(new T.BoxGeometry(w,h,.0003),new T.MeshBasicMaterial({color:0xefd6a4,toneMapped:false,depthTest:false,depthWrite:false}));o.name=name;o.position.set(x,y,.001);o.raycast=noRay;o.renderOrder=32;scaleGroup.add(o);return o}
 scalePart("Authored_10mm_bar",0,-.002,.01,.0005);scalePart("Authored_10mm_tick_0",-.005,-.002,.0005,.0026);scalePart("Authored_10mm_tick_1",.005,-.002,.0005,.0026);
 const scaleLabel=board("Authored_10mm_label","10 mm",0,.0047,.002,.034,.0085);scaleLabel.renderOrder=33;scaleGroup.add(scaleLabel);
 const camera=new T.OrthographicCamera(-.26,.26,.2,-.2,.0002,10),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.45;orbit.maxZoom=8;
 let current=null,currentResult=null,currentViews=null,active="overall",width=.52,lost=false,visualFault=false,down=null;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 function display(s,result,views){
  screen.draw(s,result,views);mark.visible=!!s;
  ring.visible=!!s&&s.powered;if(s?.powered){ring.position.copy(get(s.focus==="CH1"?"port_ch1":"port_ch2").getWorldPosition(new T.Vector3()));ring.position.z+=.0043}
  for(const [n,m] of Object.entries(mats)){const on=n==="front_power"?!!s?.powered:!!s?.channels[n==="front_ch1"?"CH1":"CH2"].enabled;const c=n==="front_ch1"?0xe7b94d:n==="front_ch2"?0x75c888:0x8cc4ac;m.emissive.setHex(on?c:0x000000);m.emissiveIntensity=on?.32:0}
 }
 function annotations(){for(const o of labels)o.visible=!!current&&active==="ports";for(const o of [...numericLabels,...cursorLabels])o.visible=!!current&&(active==="controls"||active==="front");scaleGroup.visible=!!current&&active==="lcd"}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function drawPose(n,p){const o=get(n),b=base[n];o.position.copy(b.pos);o.position.y+=p.dy;o.position.z+=p.dz;o.quaternion.copy(b.quat).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.rotation))}
 function canonical(s,result,views){current=s;currentResult=result;currentViews=views;for(const n of controls)drawPose(n,controlPose(s,n));root.updateMatrixWorld(true);display(s,result,views);annotations()}
 function fail(s,result,views,e){motion.cancel();let recovered=false,secondary="";try{canonical(s,result,views);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 // Momentary source-key press has two separately rendered endpoints;
 // canonical record restoration never fabricates a press operation.
 function setState(s,result,views,animate=true,pressedName=null){
  motion.cancel();try{const old=current;if(!s||!old||!animate){canonical(s,result,views);return render()}
   const changes=controls.map(n=>({n,a:controlPose(old,n),b:controlPose(s,n)})).filter(x=>JSON.stringify(x.a)!==JSON.stringify(x.b));
   const momentary=controls.includes(pressedName)&&pressedName!=="front_dial"&&!changes.some(x=>x.n===pressedName),count=momentary?2:1;
   current=s;currentResult=result;currentViews=views;display(s,result,views);annotations();
   if(!changes.length&&!momentary){canonical(s,result,views);return render()}
   let failed=false;const settle=()=>{canonical(s,result,views);requireRender()},onError=e=>{failed=true;fail(s,result,views,e)};
   motion.startOrdered(count,160,(seg,f)=>{
    for(const x of changes)drawPose(x.n,seg>0||f===1?x.b:{rotation:x.a.rotation+(x.b.rotation-x.a.rotation)*f,dy:x.a.dy+(x.b.dy-x.a.dy)*f,dz:x.a.dz+(x.b.dz-x.a.dz)*f});
    if(momentary){const p=controlPose(s,pressedName);p.dz-=.0014*(seg===0?f:1-f);drawPose(pressedName,p)}
    root.updateMatrixWorld(true);requireRender()
   },settle,onError);return !failed&&!visualFault
  }catch(e){return fail(s,result,views,e)}
 }
 function pose(name){req(Object.hasOwn(POSES,name),"Unknown camera");active=name;const q=POSES[name];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;orbit.update();resize()}
 function theme(v){const p=palette[v]||palette.dark;scene.background=new T.Color(p.bg);floor.material.color.setHex(p.floor);if(grid.geometry.attributes.color){const c=new T.Color(p.grid),a=grid.geometry.attributes.color;for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b);a.needsUpdate=true}render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready())return;
  const r=canvas.getBoundingClientRect();root.updateMatrixWorld(true);ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);const hit=sourceHit(ray,geo);if(hit&&!hit.blocked)onInput(hit)
 });
 function metrics(){const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");root.updateMatrixWorld(true);const known=!!current;return {instrumentUUID:known?root.uuid:null,sourceBodyUUID:known?get("Main metal chassis").uuid:null,lcdSurfaceUUID:known?glass.uuid:null,sourceTriangles:triangleCount(root),derivedRegions:regions,controls:known?Object.fromEntries(controls.map(n=>{const o=get(n);return [n,{uuid:o.uuid,position:o.position.toArray(),quaternion:o.quaternion.toArray(),pose:controlPose(current,n)}]})):null,focus:known?current.focus:null,enabled:known?CHANNELS.filter(k=>current.channels[k].enabled):null,focusRingVisible:ring.visible,focusRingWorld:ring.visible?ring.position.toArray():null,previewChannels:known&&currentResult?currentResult.channels.map(c=>c.id):[],previewPoints:known&&currentResult?currentResult.channels[0].samples.length:0,scaleVisible:scaleGroup.visible,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 theme("dark");pose("overall");canonical(null,null,null);render();
 return {setState,pose,theme,metrics,get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();try{canonical(current,currentResult,currentViews)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current,currentResult,currentViews);requireRender();resize()},project(name,local=[0,0,0]){if(!current)return null;root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.x+(p.x+1)*r.width/2,r.y+(1-p.y)*r.height/2]}}
}
