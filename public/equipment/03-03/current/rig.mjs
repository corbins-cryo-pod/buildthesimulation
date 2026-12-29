// Exact frozen glTF primitive mesh decoding, not a substitute model.
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
export function decodeModel(g,source){
 const bytes=Uint8Array.from(atob(g.buffers[0].uri.split(",")[1]),c=>c.charCodeAt(0));
 if(g.buffers.length!==1||bytes.length!==g.buffers[0].byteLength||g.nodes.length!==source.nodes.length)throw Error("Unexpected original mesh contract");
 const read=id=>{
  const a=g.accessors[id],v=g.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null;
  if(!C||v.buffer!==0||v.byteStride||!["VEC3","SCALAR"].includes(a.type))throw Error("Unsupported frozen accessor");
  return new C(bytes.buffer,(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==="VEC3"?3:1));
 };
 const materials=g.materials.map(m=>{const p=m.pbrMetallicRoughness;return new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...p.baseColorFactor.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor})});
 const meshes=g.meshes.map(m=>{if(m.primitives.length!==1)throw Error("Unexpected multi-primitive mesh");const p=m.primitives[0],geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(read(p.attributes.POSITION),3));geo.setAttribute("normal",new THREE.BufferAttribute(read(p.attributes.NORMAL),3));geo.setIndex(new THREE.BufferAttribute(read(p.indices),1));return [geo,materials[p.material]];
 });
 const byName=new Map(),nodes=g.nodes.map(n=>{
  const original=source.nodes.find(x=>x.name===n.name);if(!original||byName.has(n.name))throw Error("Source part missing/duplicate");
  const o=n.mesh===undefined?new THREE.Group():new THREE.Mesh(...meshes[n.mesh]);o.name=n.name;o.position.fromArray(n.translation||[0,0,0]);o.scale.fromArray(n.scale||[1,1,1]);if(n.rotation)o.quaternion.fromArray(n.rotation);
  byName.set(o.name,o);return o;
 });g.nodes.forEach((n,i)=>{for(const j of n.children||[])nodes[i].add(nodes[j])});
 const model=new THREE.Group();model.name="frozen-03-03";for(const i of g.scenes[g.scene].nodes)model.add(nodes[i]);
 return {model,byName};
}
export function makeRig(canvas,g,source,onPick,onLoss,onRestore,onFrame=()=>{}){
 const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const camera=new THREE.PerspectiveCamera(35,1,.03,25);const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.minDistance=.45;controls.maxDistance=6;
 const {model,byName}=decodeModel(g,source);scene.add(model);const key=n=>{const o=byName.get(n);if(!o)throw Error("Missing registered part: "+n);return o};
 const door=key("door_pivot"),stage=key("stage_pivot"),shutter=key("shutter_pivot"),coupon=key("sample_wafer");
 const mountedPosition=coupon.position.clone(),mountedScale=coupon.scale.clone(),mountedQuaternion=coupon.quaternion.clone();
 const rack=new THREE.Group();rack.name="authored-inert-rack";rack.position.set(.78,.97,.5);scene.add(rack);
 const mesh=(geometry,color,x,y,z,name)=>{let o=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.56,metalness:.20}));o.position.set(x,y,z);o.name=name;rack.add(o);return o};
 mesh(new THREE.BoxGeometry(.32,.035,.28),0x5b5752,0,-.035,0,"rack-base");
 mesh(new THREE.BoxGeometry(.14,.015,.14),0xb8a17b,0,-.011,0,"rack-inert-seat");
 function plaque(width,height,draw){
  const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d");const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex}));return {m,update:(...args)=>{draw(ctx,c,...args);tex.needsUpdate=true;}};
 }
 const screen=plaque(.354,.244,(ctx,c,s)=>{
  ctx.fillStyle="#23221e";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#ecddbb";ctx.font='bold 43px "BTS Gothic", sans-serif';
  ctx.fillText("PVD 75  /  DRY STUDY",45,68);ctx.fillStyle="#b9ad91";ctx.fillRect(45,90,934,4);
  ctx.font='34px "BTS Gothic",sans-serif';for(const [i,line] of [
   "CHAMBER       "+(s.door?"OPEN":"CLOSED"),
   "BODY          "+s.bodyId+" / "+s.custody.toUpperCase(),
   "SHUTTER       "+(s.shutter?"INSPECT":"PARK"),
   "STAGE         "+s.angle+" DEG  /  INERT",
   "STATUS        "+(s.held?"HELD":"NO POWER"),
   "MAP           "+s.map.toUpperCase()
  ].entries())ctx.fillText(line,45,146+i*56);
 });screen.m.name="dry-teaching-console";screen.m.position.set(.306,1.43,.506);model.add(screen.m);
 const badge=plaque(.259,.038,(ctx,c)=>{ctx.fillStyle="#252522";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#f0e9dc";ctx.font='bold 188px "BTS Gothic",sans-serif';ctx.fillText("KJL   PVD 75",80,330)});
 badge.m.position.set(-.39,1.856,.452);model.add(badge.m);badge.update();document.fonts.ready.then(()=>badge.update());
 const rackLabel=plaque(.26,.056,(ctx,c)=>{ctx.fillStyle="#4b453c";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#f3e5c8";ctx.font='bold 135px "BTS Gothic",sans-serif';ctx.fillText("INERT WITNESS",36,309)});
 rackLabel.m.position.set(0,-.025,.145);rack.add(rackLabel.m);rackLabel.update();document.fonts.ready.then(()=>rackLabel.update());
 const floor=new THREE.GridHelper(7,28,0x807466,0x756e66);floor.position.y=-.002;floor.material.opacity=.23;floor.material.transparent=true;scene.add(floor);
 scene.add(new THREE.HemisphereLight(0xfff7e5,0x686b70,2.4));const light=new THREE.DirectionalLight(0xfff3e4,3);light.position.set(2,4,5);scene.add(light);
 const fill=new THREE.DirectionalLight(0xe5eefa,1.5);fill.position.set(-3,2,-2);scene.add(fill);
 const labels={
  door_handle:["door","Door handle · inferred pivot"],sample_wafer:["transfer","Same 100 mm witness body · move"],substrate_platen:["rotate","Stage platen · dry orientation"],source_shutter:["shutter","Source shutter · dry position"],
  emergency_stop:["stop","Emergency stop rendering · teaching hold"],emergency_stop_ring:["stop","Hold"],dry_teaching_console:["compare","Teaching console · synthetic comparison"]
 };labels["dry-teaching-console"]=labels.dry_teaching_console;
 const parts=[...byName.keys()].filter(n=>["door_handle","substrate_platen","sample_wafer","source_shutter","target_face_0","qcm_sensor","pressure_gauge_body","turbo_pump","emergency_stop"].includes(n));
 function theme(dark){scene.background=new THREE.Color(dark?0x292825:0xe5ded1);}
 const poses={front:[[0,1.12,3.4],[.12,1.03,0]],rear:[[0,1.12,-3.4],[0,1.03,0]],side:[[3.5,1.12,0],[0,1.03,0]],oblique:[[2.35,1.85,3.0],[.1,1.03,0]],chamber:[[-.18,1.38,1.67],[-.28,1.29,.06]],rack:[[1.22,1.48,1.27],[.78,.97,.5]],console:[[.35,1.56,1.70],[.25,1.25,.42]]};
 function view(name){const p=poses[name];if(!p)throw Error("Unknown view");camera.position.fromArray(p[0]);controls.target.fromArray(p[1]);controls.update();}
 view("oblique");
 let context=true,raf=0,latest=null,targetDoor=0,targetStage=0,targetShutter=0;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w>0&&h>0){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);resize();
 function pose(s){
  latest=s;targetDoor=s.door?-1.9:0;targetStage=s.angle*Math.PI/180;targetShutter=s.shutter?-1.45:0;
  if(s.custody==="stage"&&coupon.parent!==stage){stage.add(coupon);coupon.position.copy(mountedPosition);coupon.scale.copy(mountedScale);coupon.quaternion.copy(mountedQuaternion);}
  if(s.custody==="rack"&&coupon.parent!==rack){rack.add(coupon);coupon.position.set(0,0,0);coupon.scale.copy(mountedScale);coupon.quaternion.copy(mountedQuaternion);}
  screen.update(s);
 }
 function frame(){if(!context)return;try{
  if(renderer.getContext().isContextLost())throw Error("Context lost");
  door.rotation.y+=(targetDoor-door.rotation.y)*.22;stage.rotation.y+=(targetStage-stage.rotation.y)*.22;shutter.rotation.y+=(targetShutter-shutter.rotation.y)*.22;controls.update();renderer.render(scene,camera);onFrame();raf=requestAnimationFrame(frame);
 }catch(e){context=false;onLoss();}}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let start=null;
 canvas.addEventListener("pointerdown",e=>{start=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!context||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
  const b=canvas.getBoundingClientRect();pointer.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObjects([model,rack],true)[0];if(hit){const n=hit.object.name,action=labels[n]?.[0];onPick(action||null,n);}
 });
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();context=false;cancelAnimationFrame(raf);onLoss();});
 canvas.addEventListener("webglcontextrestored",()=>{context=true;try{resize();if(latest)pose(latest);renderer.render(scene,camera);frame();onRestore();}catch{context=false;onLoss();}});
 frame();
 return {pose,view,theme,ready:()=>context&&!renderer.getContext().isContextLost(),parts,object:name=>byName.get(name)||scene.getObjectByName(name),camera,scene,renderer};
}
