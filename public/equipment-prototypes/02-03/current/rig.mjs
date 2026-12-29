import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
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
const colors={dark:{bg:0x262725,floor:0x3b3832,grid:0x625d52},light:{bg:0xe7e0d4,floor:0xc6bfb0,grid:0x8c8579}};
export const POSES=Object.freeze({
 broad:{position:[3.9,2.5,4.4],target:[.13,1.02,0],width:3.3},
 front:{position:[0,1.15,5],target:[0,1.15,0],width:3.3},
 rear:{position:[0,1.15,-5],target:[0,1.15,0],width:3.3},
 side:{position:[5,1.15,0],target:[0,1.15,0],width:3.3},
 panel:{position:[.62,1.33,1.48],target:[.52,1.08,.65],width:.62},
 stage:{position:[.22,1.59,1.38],target:[-.07,1.13,.19],width:1.02},
 coupon:{position:[.08,1.37,.67],target:[-.10,1.143,.195],width:.12},
 tray:{position:[1.07,1.32,.8],target:[.84,.96,.28],width:.28},
 console:{position:[1.22,1.55,1.45],target:[1.08,1.34,-.06],width:.79}
});
const plane=(w,h,map)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.FrontSide}));
function label(w,h,draw){
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d");
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 return {texture,update(...args){draw(ctx,w,h,...args);texture.needsUpdate=true;}};
}
export function createRig(canvas,geometry,onAct){
 const {root,n}=geometry;
 const scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const camera=new T.OrthographicCamera(-2,2,1.5,-1.5,.005,30);
 const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.4;orbit.maxZoom=50;orbit.enablePan=true;
 scene.add(new T.HemisphereLight(0xe8e7dd,0x67533b,2.9));
 for(const [x,y,z,intensity] of [[3,4,4,4],[-4,3,-1,2],[1,5,-4,2]]){const l=new T.DirectionalLight(0xfff4e5,intensity);l.position.set(x,y,z);scene.add(l)}
 const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:colors.dark.floor,roughness:.83}));floor.rotation.x=-Math.PI/2;floor.position.y=-.005;scene.add(floor);
 const grid=new T.GridHelper(14,28,colors.dark.grid,colors.dark.grid);grid.position.y=-.003;scene.add(grid);
 const stage=n("stage"),window=n("loading_window"),coupon=n("coupon"),aid=n("small_coupon_adjustment_aid"),sample=n("coupon_surface");
 const inspectionLamp=new T.PointLight(0xffdd9a,0,0.85,1.5);inspectionLamp.position.set(0,1.47,.36);root.add(inspectionLamp);
 const tray=new T.Group();tray.name="authored_transfer_tray";tray.position.set(.84,.954,.28);root.add(tray);
 const trayBase=new T.Mesh(new T.BoxGeometry(.075,.006,.052),new T.MeshStandardMaterial({color:0x544d42,roughness:.68}));trayBase.position.y=.003;tray.add(trayBase);trayBase.name="authored_tray_base";
 const rackPoint=new T.Vector3(0,.006,0),chuckPoint=new T.Vector3(0,1.141,0);
 const title=label(1024,160,(c,w,h)=>{c.fillStyle="#e8e2d5";c.fillRect(0,0,w,h);c.fillStyle="#322a25";c.font="bold 78px 'BTS Gothic',sans-serif";c.fillText("HEIDELBERG MLA 150",35,91);c.font="34px 'BTS Gothic',sans-serif";c.fillText("02–03  /  MASKLESS ALIGNER",38,140)});
 title.update();let nameplate=plane(.72,.112,title.texture);nameplate.position.set(-.08,1.77,.651);root.add(nameplate);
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
 const controls=new Map([["window_button","window"],["vacuum_push","vacuum"],["light_button","light"],["emergency_button","stop"],["coupon_surface","transfer"],["authored_tray_base","mount"],["aid_handle","aid"],["aid_knob","aid"]]);
 let current, width=3.3, busy=false, raf=0, lost=false;
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.3,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render();}
 function render(){if(!lost)renderer.render(scene,camera)}
 function setPose(name){const p=POSES[name];if(!p)throw Error("Unknown pose");width=p.width;camera.position.fromArray(p.position);orbit.target.fromArray(p.target);camera.zoom=1;orbit.update();resize();}
 function theme(name){const c=colors[name]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 function setState(s,animate=true){
  current=s;screenUI.update(s);lowerUI.update(s);
  n("vacuum_push").material.emissive.setHex(s.vacuum?0x386f3b:0x000000);
  // Physical UV and emission indicators remain inert; only authored inspection illumination changes.
  n("light_button").material.emissive.setHex(s.light?0x998052:0x000000);inspectionLamp.intensity=s.light?2.0:0;
  aid.visible=s.aid;
  const parent=s.custody==="rack"?tray:stage,goal=s.custody==="rack"?rackPoint:chuckPoint;
  root.updateMatrixWorld(true);
  const start={wy:window.position.y,sz:stage.position.z,cp:coupon.getWorldPosition(new T.Vector3())};
  const target={wy:s.window?-.72:0,sz:.075+(s.window ? .12 : 0),cp:goal};
  const changingParent=coupon.parent!==parent;
  function settle(){window.position.y=target.wy;stage.position.z=target.sz;parent.add(coupon);coupon.position.copy(goal);root.updateMatrixWorld(true);render();}
  const motion=Math.abs(start.wy-target.wy)+Math.abs(start.sz-target.sz);
  cancelAnimationFrame(raf);busy=animate&&!s.stopped&&(motion>1e-6||changingParent);
  if(!busy){settle();return}
  if(changingParent){
   // Authored transfer in front of the open aperture; no duplicate wafer and no
   // direct shortcut through the cabinet side. This is a visual handling path only.
   root.attach(coupon);root.updateMatrixWorld(true);
   const end=parent.localToWorld(goal.clone());
   const rackEnd=s.custody==="rack"?end:start.cp;
   const chuckEnd=s.custody==="chuck"?end:start.cp;
   const fromRack=[rackEnd,new T.Vector3(rackEnd.x,1.31,.82),new T.Vector3(chuckEnd.x,1.31,.82),new T.Vector3(chuckEnd.x,1.19,chuckEnd.z),chuckEnd];
   const path=s.custody==="chuck"?fromRack:fromRack.reverse();
   const begin=performance.now(),tick=time=>{if(lost){busy=false;return}const t=Math.min(1,(time-begin)/1050),u=t*(path.length-1),i=Math.min(path.length-2,Math.floor(u)),v=u-i;coupon.position.copy(root.worldToLocal(path[i].clone().lerp(path[i+1],v)));root.updateMatrixWorld(true);render();if(t<1)raf=requestAnimationFrame(tick);else{settle();busy=false}};raf=requestAnimationFrame(tick);
  }else{
   const step=t=>{window.position.y=T.MathUtils.lerp(start.wy,target.wy,t);stage.position.z=T.MathUtils.lerp(start.sz,target.sz,t);root.updateMatrixWorld(true);render()};
   const begin=performance.now(),tick=time=>{if(lost){busy=false;return}let t=Math.min(1,(time-begin)/530);step(t*t*(3-2*t));if(t<1)raf=requestAnimationFrame(tick);else{settle();busy=false}};raf=requestAnimationFrame(tick);
  }
 }
 let down=null;const ray=new T.Raycaster();
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||lost){down=null;return}down=null;
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
  const first=ray.intersectObject(root,true).find(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent}return true});
  if(!first)return;let action=controls.get(first.object.name);
  if(first.object===screen&&first.uv?.y<.36)action=first.uv.x<.5?"register":"calculate";
  if(action==="transfer")action=current.custody==="rack"?"mount":"retrieve";
  if(action&&(!busy||action==="stop"))onAct(action,null,"model:"+first.object.name);
 });
 orbit.addEventListener("change",render);
 new ResizeObserver(resize).observe(canvas);
 setPose("broad");theme("dark");
 return {setState,setPose,theme,get busy(){return busy},get contextReady(){return !lost&&!renderer.getContext().isContextLost()},lose(){lost=true;busy=false;cancelAnimationFrame(raf)},restore(){lost=false;setState(current,false);resize()},project(name,local=[0,0,0]){root.updateMatrixWorld(true);const p=n(name).localToWorld(new T.Vector3(...local)).project(camera);const r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]},metrics(){return {windowY:window.position.y,stageZ:stage.position.z,couponParent:coupon.parent.name,couponUUID:sample.uuid,details:geometry.extra,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)}}};
}
