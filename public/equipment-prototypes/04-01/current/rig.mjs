import * as T from "../../../vendor/three/three.module.js";import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
export {T};
export const DATUM=Object.freeze([0,1.122,-.03]),TRAY=Object.freeze([-.73,1.0305,.76]),PIVOT=Object.freeze([-.34,1.13,-.11]),LIFT=.16,ANGLE=-Math.PI/2;
export const ORIGINAL_WAFER_SCALE=Object.freeze([.2,.001,.2]),FIXED_WAFER_SCALE=Object.freeze([.1,.001,.1]);
const req=(v,m)=>{if(!v)throw Error(m)};
export function makeGeometry(bytes){
 const j=JSON.parse(new TextDecoder().decode(bytes));req(j.asset?.version==="2.0"&&j.nodes.length===79&&j.meshes.length===17&&j.materials.length===14&&j.buffers.length===1,"Unexpected original RIE source");
 const uri=j.buffers[0].uri;req(uri.startsWith("data:application/octet-stream;base64,"),"Embedded original buffer required");
 const b=Uint8Array.from(atob(uri.split(",")[1]),c=>c.charCodeAt(0));req(b.length===14688&&b.length===j.buffers[0].byteLength,"Unexpected source buffer length");
 const attr=id=>{const a=j.accessors[id],v=j.bufferViews[a.bufferView],offset=(v.byteOffset??0)+(a.byteOffset??0);req(a.componentType===5126&&a.type==="VEC3"&&!v.byteStride&&offset%4===0&&offset+a.count*12<=b.byteLength,"Unsupported original source accessor");const f=new Float32Array(b.buffer,offset,a.count*3);req(f.every(Number.isFinite),"Invalid source geometry");return new T.BufferAttribute(new Float32Array(f),3)};
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness;req(!p.baseColorTexture&&p.baseColorFactor.length===4,"Unexpected source material");return new T.MeshStandardMaterial({color:new T.Color().setRGB(...p.baseColorFactor.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor})});
 const meshes=j.meshes.map(m=>m.primitives.map(p=>{req(!p.indices&&(p.mode??4)===4&&Object.keys(p.attributes).sort().join(",")==="NORMAL,POSITION","Unexpected original primitive");const g=new T.BufferGeometry();g.setAttribute("position",attr(p.attributes.POSITION));g.setAttribute("normal",attr(p.attributes.NORMAL));g.computeBoundingBox();g.computeBoundingSphere();return {g,mat:materials[p.material]}}));
 const root=new T.Group(),nodes=j.nodes.map(n=>{const o=new T.Group();o.name=n.name;o.userData.sourceNode=n.name;if(n.translation)o.position.fromArray(n.translation);if(n.scale)o.scale.fromArray(n.scale);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.mesh!==undefined)for(const [i,p] of meshes[n.mesh].entries()){const m=new T.Mesh(p.g,p.mat);m.name=n.name+":draw"+i;m.userData.sourceNode=n.name;o.add(m)}return o});
 for(const [i,n] of j.nodes.entries())for(const c of n.children??[])nodes[i].add(nodes[c]);
 for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);
 const get=name=>{const o=root.getObjectByName(name);if(!o)throw Error("Missing source part "+name);return o};root.updateMatrixWorld(true);return {root,get,json:j};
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

export const POSES=Object.freeze({
 overall:{position:[2.2,1.79,2.7],target:[.11,.9,.10],width:2.9},
 front:{position:[.11,.9,3.8],target:[.11,.9,.10],width:2.9},
 rear:{position:[.11,.9,-3.8],target:[.11,.9,.10],width:2.9},
 side:{position:[3.8,.9,.10],target:[.11,.9,.10],width:2.9},
 installation:{position:[-2.1,1.71,2.65],target:[.11,.9,.10],width:2.9},
 console:{position:[0,1.56,1.12],target:[0,1.03,.418],width:1.02},
 hoist:{position:[-1.15,1.85,1.34],target:[-.21,1.40,.09],width:1.58},
 stage:{position:[0,1.95,.50],target:[.07,1.12,.025],width:.54},
 tray:{position:[-.73,1.38,1.10],target:[-.73,1.031,.76],width:.28},
 monitor:{position:[.73,1.40,.72],target:[.73,1.23,-.107],width:.57}
});
export const visible=o=>{for(let v=o;v;v=v.parent)if(!v.visible)return false;return true};
const SOURCE_ACT=Object.freeze({"control-0":"pair-a","control-4":"pair-b","control-1":"inspect","control-2":"inspect","control-3":"inspect",wafer:"wafer",screen:"checkpoint","chamber-lid":"inspect-lid","lower-electrode":"inspect-stage","view-port":"inspect","hoist-column":"inspect"});
export function firstVisibleHit(ray,root){const h=ray.intersectObject(root,true).find(v=>visible(v.object));if(!h)return null;let o=h.object;while(o&&o!==root&&!SOURCE_ACT[o.name])o=o.parent;if(!o||o===root)return {blocked:true,object:h.object.name};return {name:o.name,action:SOURCE_ACT[o.name],point:h.point.toArray()}}
export const projectWhenRecovered=(s,fn)=>s?fn():null;
export function hoistPose(open){return {y:PIVOT[1]+(open?LIFT:0),angle:open?ANGLE:0}}
export function hoistPath(open){const p=[{y:PIVOT[1],angle:0},{y:PIVOT[1]+LIFT,angle:0},{y:PIVOT[1]+LIFT,angle:ANGLE}];return open?p:p.reverse()}
export function waferPath(reverse=false){const p=[TRAY,[-.73,1.21,.76],[0,1.21,.76],[0,1.21,-.03],DATUM].map(v=>new T.Vector3(...v));return reverse?p.reverse():p}
export function setWaferDisplay(wafer){req(wafer.name==="wafer"&&wafer.scale.toArray().every((v,i)=>v===ORIGINAL_WAFER_SCALE[i]),"Original 200 mm reference node changed");wafer.scale.fromArray(FIXED_WAFER_SCALE);wafer.userData.witness="SiN-coupon-001";wafer.userData.physicalRevision="r0";return wafer}
const material=(color,roughness=.62,metalness=.12)=>new T.MeshStandardMaterial({color,roughness,metalness});
function box(w,h,d,color,x=0,y=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);return m}
const noRay=()=>{};
function ink(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d"),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;function update(data){draw(ctx,w,h,data);tex.needsUpdate=true}update(null);return {tex,update}}
function label(name,words,w,h){const t=ink(900,240,(c,W,H)=>{c.fillStyle="#25231e";c.fillRect(0,0,W,H);c.fillStyle="#f1e2c3";c.font="bold 112px 'BTS Gothic',sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(words,W/2,H/2,W-55)});const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t.tex,toneMapped:false,depthTest:false}));m.name=name;m.renderOrder=22;m.raycast=noRay;return m}
function scaleBoard(){const g=new T.Group();g.name="Authored_100mm_scale_group";const bg=new T.Mesh(new T.PlaneGeometry(.15,.057),new T.MeshBasicMaterial({color:0x25231e,depthTest:false,toneMapped:false}));bg.renderOrder=20;bg.raycast=noRay;g.add(bg);
 const mat=new T.MeshBasicMaterial({color:0xeed6a3,depthTest:false,toneMapped:false}),bar=new T.Mesh(new T.BoxGeometry(.10,.002,.0001),mat);bar.name="Authored_100mm_bar";bar.position.set(0,.012,.001);bar.raycast=noRay;bar.renderOrder=21;g.add(bar);
 for(let i=0;i<2;i++){const t=new T.Mesh(new T.BoxGeometry(.002,.009,.0001),mat);t.position.set((i-.5)*.1,.012,.001);t.name="Authored_100mm_tick_"+i;t.raycast=noRay;t.renderOrder=21;g.add(t)}
 const l=label("Authored_100mm_label","100 mm",.13,.027);l.position.set(0,-.013,.002);g.add(l);return g}
export {scaleBoard};
const palettes={dark:{bg:0x252623,floor:0x34332e,grid:0x514d43},light:{bg:0xe6e0d3,floor:0xd5cdc0,grid:0x978f84}};
// Record restoration is inspection, not a new dry operation. This
// display policy is also used by the actual app for normal operations.
export function drawRecoveredState(rig,state,{updateModel=true,held=false,animateModel=true}={}){
 if(!updateModel&&!held)return true;
 return rig?.setState(state,updateModel&&animateModel&&!held&&!state.held)
}
export function createRig(canvas,model,onAction,onFault){
 const ren=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(1);ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.25;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.00008,15),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.zoomSpeed=.8;orbit.enablePan=true;orbit.maxZoom=11;orbit.minZoom=.22;
 scene.add(new T.HemisphereLight(0xf9f4e9,0x88847b,2.2));const key=new T.DirectionalLight(0xffffff,2.7);key.position.set(3,5,4);scene.add(key);const fill=new T.DirectionalLight(0xf3e5d0,1.1);fill.position.set(-3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({color:palettes.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.006;scene.add(floor);const grid=new T.GridHelper(20,80,palettes.dark.grid,palettes.dark.grid);grid.position.y=-.004;scene.add(grid);
 scene.add(model.root);const {root,get}=model,wafer=setWaferDisplay(get("wafer")),pivot=get("hoist-pivot");
 const tray=new T.Group();tray.name="Authored_staging_support";tray.position.set(TRAY[0],0,TRAY[2]);root.add(tray);tray.add(box(.25,.035,.23,0x655e50,0,.0175),box(.06,1,.06,0x9d9585,0,.51),box(.20,.02,.18,0xaaa08b,0,1.02));
 const trayMount=new T.Group();trayMount.name="Authored_wafer_tray_mount";trayMount.position.set(0,TRAY[1],0);tray.add(trayMount);
 const stageMount=new T.Group();stageMount.name="Authored_source_wafer_datum";stageMount.position.fromArray(DATUM);root.add(stageMount);
 const trayLabel=label("Authored_tray_label","100 mm DRY WITNESS",.18,.038);trayLabel.position.set(0,.93,.10);tray.add(trayLabel);
 const badge=label("Authored_instrument_name","PLASMAPRO 80 · RIE",.30,.055);badge.position.set(0,.72,.477);root.add(badge);
 const pairA=label("Authored_dry_pair_A","DRY A",.102,.030),pairB=label("Authored_dry_pair_B","DRY B",.102,.030);pairA.position.set(-.31,1.067,.442);pairB.position.set(.31,1.067,.442);root.add(pairA,pairB);
 const scale=scaleBoard();scale.position.set(.205,1.155,.142);root.add(scale);
 const screenTex=ink(960,560,(c,w,h,s)=>{c.fillStyle="#24221e";c.fillRect(0,0,w,h);c.fillStyle="#efdfbf";c.font="bold 64px 'BTS Gothic',sans-serif";c.fillText("DRY TEACHING WITNESS",36,94,w-72);c.font="46px 'BTS Gothic',sans-serif";if(!s){c.fillText("STATE UNKNOWN",36,192);return}c.fillText(s.hoistOpen?"ACCESS OPEN":"ACCESS CLOSED",36,196);c.fillText(s.custody==="stage"?"WAFER ON SOURCE DATUM":"WAFER IN STAGING",36,264);c.fillText(s.receipt?"PINNED STRIP RECEIPT":"NO ANALYTICAL RECEIPT",36,332);c.font="38px 'BTS Gothic',sans-serif";c.fillText("PHYSICAL R0 / NO LIVE CONTROL",36,440,w-72)});
 const display=new T.Mesh(new T.PlaneGeometry(.39,.228),new T.MeshBasicMaterial({map:screenTex.tex,toneMapped:false}));display.name="Authored_dry_screen";display.position.set(.73,1.23,-.102);display.raycast=noRay;root.add(display);
 let current=null,active="overall",width=2.9,lost=false,visualFault=false,down=null;
 const ready=()=>!lost&&!visualFault&&!ren.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:ready});
 function annotations(){trayLabel.visible=!!current&&["overall","installation","tray"].includes(active);badge.visible=!!current&&["overall","front","installation"].includes(active);pairA.visible=pairB.visible=!!current&&active==="console";scale.visible=!!current&&active==="stage"&&current.hoistOpen;for(const o of [trayLabel,badge,pairA,pairB,scale])o.quaternion.copy(camera.quaternion)}
 function render(){if(!ready())return false;annotations();ren.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.25,r.width/r.height);ren.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function drawHoist(p){pivot.position.y=p.y;pivot.rotation.y=p.angle;root.updateMatrixWorld(true)}
 function place(s){(s.custody==="stage"?stageMount:trayMount).add(wafer);wafer.position.set(0,0,0);wafer.quaternion.identity();root.updateMatrixWorld(true)}
 function showParts(s){wafer.visible=pivot.visible=!!s;screenTex.update(s);annotations()}
 function canonical(s){current=s;if(s){drawHoist(hoistPose(s.hoistOpen));place(s)}showParts(s)}
 function fail(s,e){motion.cancel();let recovered=false,secondary="";try{canonical(s);requireRender();recovered=true}catch(x){secondary=x.message;visualFault=true}onFault({recovered,message:e.message,secondary});return false}
 function setState(s,animate=true){
  motion.cancel();try{const old=current;if(!s||!old||!animate||s.held){canonical(s);return render()}current=s;showParts(s);
   let failed=false;const settle=()=>{canonical(s);requireRender()},onError=e=>{failed=true;fail(s,e)};
   if(old.custody!==s.custody){const path=waferPath(s.custody==="tray");root.attach(wafer);motion.startOrdered(path.length-1,180,(i,f)=>{wafer.position.copy(root.worldToLocal(f===1?path[i+1].clone():path[i].clone().lerp(path[i+1],f)));root.updateMatrixWorld(true);requireRender()},settle,onError)}
   else if(old.hoistOpen!==s.hoistOpen){const path=hoistPath(s.hoistOpen);motion.startOrdered(path.length-1,420,(i,f)=>{const a=path[i],b=path[i+1];drawHoist(f===1?b:{y:a.y+(b.y-a.y)*f,angle:a.angle+(b.angle-a.angle)*f});requireRender()},settle,onError)}
   else settle();return !failed&&!visualFault;
  }catch(e){return fail(s,e)}
 }
 function pose(name){if(!POSES[name])throw Error("Unknown camera pose");active=name;const p=POSES[name];camera.position.fromArray(p.position);orbit.target.fromArray(p.target);width=p.width;camera.zoom=1;orbit.update();resize()}
 function theme(which){const c=palettes[which]||palettes.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 const ray=new T.Raycaster();
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready())return;const r=canvas.getBoundingClientRect();root.updateMatrixWorld(true);ray.setFromCamera(new T.Vector2((e.clientX-r.x)*2/r.width-1,1-(e.clientY-r.y)*2/r.height),camera);const hit=firstVisibleHit(ray,root);if(hit&&!hit.blocked)onAction(hit.action,hit.name)});
 function metrics(){const gl=ren.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");root.updateMatrixWorld(true);return {waferUUID:current?wafer.uuid:null,waferParent:current?wafer.parent.name:null,waferWorld:current?wafer.getWorldPosition(new T.Vector3()).toArray():null,waferVisible:wafer.visible,waferScale:current?wafer.scale.toArray():null,hoistVisible:pivot.visible,hoistY:current?pivot.position.y:null,hoistAngle:current?pivot.rotation.y:null,scaleVisible:scale.visible,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 theme("dark");pose("overall");
 return {setState,pose,theme,get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current);requireRender();resize()},metrics,
 project(name,local=[0,0,0]){return projectWhenRecovered(current,()=>{root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.x+(p.x+1)*r.width/2,r.y+(1-p.y)*r.height/2]})}};
}
