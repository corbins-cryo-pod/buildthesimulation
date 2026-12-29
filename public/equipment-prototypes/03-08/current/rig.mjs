import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {makeExterior,makeStudio,REFINED_PARTS} from "./exterior.mjs";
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
  g.setIndex(accessor(primitive.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(primitive,g);return g;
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
export function makeGeometry(original,installed){
 const source=glb(original),reader=meshReader(source),root=new T.Group();
 const nodes=source.json.nodes.map(n=>reader.node(n));
 for(let i=0;i<nodes.length;i++)for(const c of source.json.nodes[i].children||[])nodes[i].add(nodes[c]);
 for(const i of source.json.scenes[source.json.scene??0].nodes)root.add(nodes[i]);
 const get=name=>{const o=root.getObjectByName(name);if(!o)throw Error("Missing source part "+name);return o};
 root.updateMatrixWorld(true);
 // Installed comparator's side vents are the only compatible extra details:
 // source and prior model share cabinet width/depth center. Keep exact
 // transforms; negative polygon offset avoids coplanar raster interference.
 // Alternate chamber/fixture/lid/control strip are NOT transplanted.
 const native=glb(installed),nativeReader=meshReader(native),extra=[];
 for(const n of native.json.nodes.filter(n=>n.name?.startsWith("Side_vent_"))){
  const o=nativeReader.node(n);
  if(root.getObjectByName(n.name)||!n.matrix)throw Error("Duplicate or unsupported installed detail");
  o.userData.inferredInstalledDetail=true;o.material=o.material.clone();o.material.flatShading=true;o.material.polygonOffset=true;o.material.polygonOffsetFactor=-2;o.material.polygonOffsetUnits=-2;
  root.add(o);extra.push(n.name);
 }
 if(extra.length!==32)throw Error("Unexpected compatible native detail count");
 root.updateMatrixWorld(true);
 return {root,get,extra};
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
 broad:{position:[1.25,1.52,2.15],target:[0,.66,0],width:1.85},
 front:{position:[0,.66,3],target:[0,.66,0],width:1.85},
 rear:{position:[0,.66,-3],target:[0,.66,0],width:1.85},
 side:{position:[3,.66,0],target:[0,.66,0],width:1.85},
 chamber:{position:[.35,1.34,.78],target:[0,1.04,.073],width:.54},
 coupon:{position:[.017,1.024,.098],target:[0,1.005,.072],width:.019},
 tray:{position:[.33,1.12,.47],target:[.18,.884,.245],width:.12},
 panel:{position:[.1,.79,.85],target:[0,.67,.31],width:.53},
 fascia:{position:[0,.79,2],target:[0,.79,.303],width:.56},
 fasciaOblique:{position:[.75,1.13,1.8],target:[0,.79,.303],width:.56},
 viewport:{position:[.13,1.1562,1],target:[0,1.1562,.169],width:.22}
});
const plaque=(w,h,texture)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.FrontSide}));
function texture(w,h,draw){
 const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d"),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 return {tex,update:(...args)=>{draw(ctx,w,h,...args);tex.needsUpdate=true}};
}
// Same visible nearest intersection used by production pointer and read-only QA.
export function firstVisibleHit(ray,root){
 return ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
}
function exteriorText(lines,aspect){
 const width=768,height=Math.max(64,Math.round(width/aspect));
 const {tex,update}=texture(width,height,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle="#eee9dc";c.textAlign="center";c.textBaseline="middle";
  const fill=lines.length>1?.70:.76,line=h/lines.length;
  c.font="bold "+Math.floor(line*fill)+"px Arial,sans-serif";
  for(const [i,text] of lines.entries())c.fillText(text,w/2,(i+.5)*line,w*.96);
 });
 update();return tex;
}
export function createRig(canvas,{root,get,extra},readWitness,onAct,onFault=()=>{}){
 const scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.0002,20),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.4;orbit.maxZoom=50;
 scene.add(new T.HemisphereLight(0xf5ede0,0x82786b,2.35));
 for(const [x,y,z,p] of [[-2,4,3,3],[2,3,1,1.7],[0,4,-3,2.4]]){const l=new T.DirectionalLight(0xfff3df,p);l.position.set(x,y,z);scene.add(l)}
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({color:colors.dark.floor,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;scene.add(floor);
 const grid=new T.GridHelper(10,40,0xffffff,0xffffff);grid.material.color.setHex(colors.dark.grid);grid.material.toneMapped=false;grid.position.y=-.003;scene.add(grid);
 const cover=get("CHAMBER_PANE"),holder=get("CHAMBER"),coupon=get("WITNESS_COUPON"),sample=get("WITNESS_RECT"),holderPoint=coupon.position.clone();
 // Authored staging tray on the front right workdeck; not part of manufacturer hardware.
 const tray=new T.Group();tray.name="authored_dry_transfer_tray";tray.position.set(.18,.876,.245);root.add(tray);
 const trayBase=new T.Mesh(new T.BoxGeometry(.062,.006,.038),new T.MeshStandardMaterial({color:0x665744,roughness:.79}));trayBase.position.y=.003;trayBase.name="authored_dry_tray_base";tray.add(trayBase);
 const trayPoint=new T.Vector3(0,.006,0);
 const markers=new Map();for(const [id,face] of [["TOP-EXPOSED","top"],["SIDE-EXPOSED","side"],["P1","p1"]]){
  const marker=new T.Mesh(new T.SphereGeometry(.00017,16,10),new T.MeshStandardMaterial({color:0xd7bd81,emissive:0x6f522e,roughness:.5}));
  marker.name="authored_tag_"+face;marker.userData.faceId=id;coupon.add(marker);markers.set(id,marker);
 }
 const panelTex=texture(1024,352,(c,w,h,s)=>{
  c.fillStyle="#26231e";c.fillRect(0,0,w,h);c.fillStyle="#ead9bc";c.font="bold 44px 'BTS Gothic',sans-serif";c.fillText("DRY WITNESS • NOT OEM CONTROL",25,53);
  if(!s){c.font="32px 'BTS Gothic',sans-serif";c.fillText("SAVED WITNESS UNKNOWN",25,112);c.fillText("NO DURABLE STATE RECOVERED",25,168);c.fillText("REFERENCE ONLY / INPUT HELD",25,235);return}
  c.font="32px 'BTS Gothic',sans-serif";c.fillText(s.specimen.id+"   /   R"+s.specimen.materialRevision+"  •  "+s.custody.toUpperCase(),25,105);c.fillText("NO DEPOSITION / NO HEAT / NO VACUUM",25,150);
  const enabled=[!s.held,s.cutaway&&!s.held,s.cutaway&&s.custody==="holder"&&!s.held];
  for(const [i,label] of [s.cutaway?"SHOW SLEEVE":"CUTAWAY",s.custody==="tray"?"DRY PLACE":"RETURN", "READ TAGS"].entries()){
   c.fillStyle=enabled[i]?"#756146":"#4a4438";c.fillRect(25+i*333,220,310,100);c.fillStyle=enabled[i]?"#fff1d5":"#b3a58d";c.font="bold 40px 'BTS Gothic',sans-serif";c.fillText(label,42+i*333,281,275);
  }
 });
 const panel=plaque(.29,.10,panelTex.tex);panel.position.set(0,.595,.316);panel.name="authored_dry_teaching_panel";root.add(panel);
 const exterior=makeExterior(root,get,extra,exteriorText),studio=makeStudio();
 const floating=canvas.parentElement.querySelector("#floating-labels");
 let labelsOn=false,namedPose="broad";
 const labelElements=new Map();
 function updateLabels(){
  if(!floating)return;
  if(!labelsOn||exterior.variant!=="refined"){floating.hidden=true;return}
  floating.hidden=false;
  const anchors=exterior.anchors;
  const ids=namedPose==="fascia"||namedPose==="fasciaOblique"?["furnace","chamber-gauge","vaporizer","vacuum"]:
   namedPose==="viewport"?["viewport"]:["broad","front","side","rear"].includes(namedPose)?["viewport","nameplate","latch"]:[];
  for(const label of labelElements.values())label.hidden=true;
  const w=canvas.clientWidth,h=canvas.clientHeight,placed=[];
  for(const id of ids){
   const anchor=anchors.get(id);
   if(!anchor)continue;
   let visible=true;for(let n=anchor.object;n;n=n.parent)if(!n.visible)visible=false;
   const p=anchor.object.getWorldPosition(new T.Vector3()).project(camera);
   if(!visible||p.z<-1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
   const labelRay=new T.Raycaster();labelRay.setFromCamera(new T.Vector2(p.x,p.y),camera);
   let hit=firstVisibleHit(labelRay,root)?.object;while(hit&&hit!==anchor.object)hit=hit.parent;if(!hit)continue;
   let e=labelElements.get(id);if(!e){e=document.createElement("span");e.className="floating-label";e.textContent=anchor.text;floating.append(e);labelElements.set(id,e)}
   e.hidden=false;const x=(p.x+1)*w/2,y=(1-p.y)*h/2;
   const ew=e.offsetWidth,eh=e.offsetHeight,left=Math.max(3,Math.min(w-ew-3,x-ew/2));
   const candidates=[y-18-eh,y+18,y-24-2*eh,y+24+eh].map(top=>Math.max(3,Math.min(h-eh-3,top)));
   const top=candidates.find(top=>placed.every(b=>left+ew+4<=b.left||b.left+b.w+4<=left||top+eh+4<=b.top||b.top+b.h+4<=top));
   if(top===undefined){e.hidden=true;continue}
   placed.push({left,top,w:ew,h:eh});e.style.left=left+"px";e.style.top=top+"px";
  }
 }
 function setVariant(mode){
  exterior.setVariant(mode);scene.environment=mode==="refined"?studio:null;render();return mode;
 }
 function setLabels(on){labelsOn=on===true;updateLabels();return labelsOn;}
 let current,width=1.85,lost=false,visualFault=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost();
 const motion=createFrameMotion({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:ready});
 function render(){if(!ready())return false;renderer.render(scene,camera);updateLabels();return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.3,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function setPose(name){const p=POSES[name];if(!p)throw Error("Unknown inspection pose");namedPose=name;width=p.width;camera.position.fromArray(p.position);orbit.target.fromArray(p.target);camera.zoom=1;orbit.update();resize()}
 function theme(which){const c=colors[which]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 function markerPoint(f){
  // Authored witness frame is X-right, Y-rear, Z-top; source glTF Y-up.
  // The dot is deliberately raised 0.22 mm along its normal for visibility,
  // not a physical coating or a measured location.
  const [x,y,z]=f.after,[nx,ny,nz]=f.normal;
  return new T.Vector3(x*1e-6+nx*.00022,z*1e-6+nz*.00022,-y*1e-6-ny*.00022);
 }
 function readouts(s){
  coupon.visible=!!s;cover.visible=!s||!s.cutaway;panelTex.update(s);
  if(!s){for(const marker of markers.values())marker.visible=false;return}
  for(const f of readWitness(s.which).faces){
   const marker=markers.get(f.id),active=s.face===f.id;marker.position.copy(markerPoint(f));
   marker.visible=s.cutaway&&s.custody==="holder";
   marker.material.color.setHex(active?0xf5ce88:0xa69675);marker.material.emissive.setHex(active?0x98733b:0x402e1b);
  }
 }
 function targetFor(s){return s.custody==="tray"?{parent:tray,point:trayPoint}:{parent:holder,point:holderPoint}}
 function canonical(s){const t=targetFor(s);t.parent.add(coupon);coupon.position.copy(t.point);root.updateMatrixWorld(true)}
 function failure(s,error){motion.cancel();let recovered=false,secondary="";
  try{canonical(s);readouts(s);requireRender();recovered=true}catch(e){secondary=e.message;visualFault=true}
  onFault(Object.freeze({recovered,message:error.message,secondary}));return false;
 }
 function setState(s,animate=true){
  motion.cancel();current=s;
  try{
   readouts(s);root.updateMatrixWorld(true);
   if(!s)return render();
   const target=targetFor(s),changing=coupon.parent!==target.parent,start=coupon.getWorldPosition(new T.Vector3());
   const settle=()=>{canonical(s);requireRender()};
   if(!animate||s.held||!changing){settle();return true}
   // Dry teaching transfer above deck with sleeve hidden. No actual lid
   // operation, machine fixture release, vacuum, heating, or deposition.
   root.attach(coupon);root.updateMatrixWorld(true);
   const end=target.parent.localToWorld(target.point.clone());
   const trayEnd=s.custody==="tray"?end:start,holderEnd=s.custody==="holder"?end:start;
   const fromTray=[trayEnd,new T.Vector3(trayEnd.x,1.13,.265),new T.Vector3(holderEnd.x,1.13,.265),new T.Vector3(holderEnd.x,1.08,holderEnd.z),holderEnd];
   const path=s.custody==="holder"?fromTray:fromTray.reverse();
   let immediateFailure=false;
   motion.start(1050,t=>{const {index,fraction}=transferSegment(t,path.length);coupon.position.copy(root.worldToLocal(path[index].clone().lerp(path[index+1],fraction)));root.updateMatrixWorld(true);requireRender()},settle,e=>{immediateFailure=true;failure(s,e)});
   return !visualFault&&!immediateFailure;
  }catch(e){return failure(s,e)}
 }
 const ray=new T.Raycaster();let down=null;
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!ready()){down=null;return}down=null;
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
  const hit=firstVisibleHit(ray,root);
  if(!current||!hit||motion.busy||hit.object.userData.staticExterior)return;
  let action=null,payload=null,source=hit.object.name;
  if(hit.object===panel&&hit.uv?.y<.38){
   const i=Math.min(2,Math.floor(hit.uv.x*3));action=["cutaway",current.custody==="tray"?"mount":"retrieve","inspect"][i];
  }else if(hit.object.userData.faceId){action="face";payload=hit.object.userData.faceId}
  else if(hit.object.name==="authored_dry_tray_base")action="mount";
  else if(hit.object.name==="P1_MARK"&&current.custody==="holder"){action="face";payload="P1"}
  else{
   for(let o=hit.object;o;o=o.parent){
    if(o===cover){action="cutaway";break}
    if(o===coupon){action=current.custody==="tray"?"mount":"inspect";break}
   }
  }
  if(action)onAct(action,payload,"model:"+source);
 });
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 readouts(null);setVariant("refined");setPose("broad");theme("dark");
 return {setState,setPose,theme,setVariant,setLabels,firstHit(name,local=[0,0,0]){root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera);ray.setFromCamera(new T.Vector2(p.x,p.y),camera);return firstVisibleHit(ray,root)?.object.name??null;},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();if(current)try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;if(!setState(current,false)||!ready())throw Error("Canonical dry scene restore failed");resize()},project(name,local=[0,0,0]){root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]},metrics(){return {couponParent:current?coupon.parent.name:null,couponUUID:current?sample.uuid:null,sleeveVisible:current?cover.visible:null,witnessVisible:coupon.visible,details:extra,exterior:{variant:exterior.variant,labelsOn,details:Object.keys(REFINED_PARTS),bounds:exterior.visibleBounds(),pose:namedPose,position:camera.position.toArray(),target:orbit.target.toArray(),width,zoom:camera.zoom},webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)}}};
}
