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
// A source cabinet can be inspected without a recovered session, but its
// movable components and wafer cannot be displayed as a guessed dry state.
export function applyCustodyVisibility(s,{lid,carrier,gate,wafer,marker,bundle,sectionAnchor}){
 const known=!!s;
 lid.visible=carrier.visible=wafer.visible=marker.visible=bundle.visible=known;
 gate.visible=known&&!s.gate;sectionAnchor.visible=known&&!!s.result;
}
export function projectWhenRecovered(s,project){return s?project():null}
export const SECTION_SCALE=.003,AXIAL_VIEW_UM=20,BOTTOM_VIEW_UM=3;
export const LOADLOCK_POSITION=Object.freeze([0,1.066,.605]),CHAMBER_POSITION=Object.freeze([0,1.16,.02]);
export const POSES=Object.freeze({
 broad:{position:[3.6,2.6,3.8],target:[.18,.88,.04],width:3.75},
 front:{position:[.18,.87,3.8],target:[.18,.87,.04],width:3.75},
 side:{position:[-4.2,.87,.04],target:[.18,.87,.04],width:3.75},
 rear:{position:[.18,.87,-4],target:[.18,.87,.04],width:3.75},
 photo:{position:[-3,2.05,3.6],target:[.18,.88,.04],width:3.75},
 loadlock:{position:[.66,1.8,1.65],target:[0,1.13,.59],width:1.0},
 chamber:{position:[.65,1.85,.88],target:[0,1.31,.02],width:.93},
 chuck:{position:[.38,1.47,.55],target:[0,1.16,.02],width:.38},
 tray:{position:[-.46,1.58,1.38],target:[-.79,1.065,.92],width:.42},
 panel:{position:[-.79,1.01,2],target:[-.79,.97,1.073],width:.52},
 section:{position:[1.93,1.29,1.52],target:[1.76,1.11,.66],width:.38}
});
const plank=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.59,metalness:.35}));
function silhouette(points){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s}
// In a separate magnified teaching scene, use the exact solver's all wall
// vertices. X is source x, -Y is source +z into Si, scene Z is an arbitrary
// illustrative 20 µm axial span, not a measured etched feature length.
// Equal x/z scale; never alter or copy the original wafer geometry.
export function makeTrenchSection(result){
 if(!result||!Array.isArray(result.wall)||result.wall.length<2||result.depthUm<=0||result.remainingMaskUm<=0)throw Error("Exact analytical wall report required");
 const wall=result.wall,depth=result.depthUm,bottom=depth+BOTTOM_VIEW_UM;
 const xExtent=Math.max(...wall.map(w=>Math.max(Math.abs(w.leftXUm),Math.abs(w.rightXUm))))+6,zLast=wall.at(-1);
 const leftPoints=[[-xExtent,0],...wall.map(w=>[w.leftXUm,-w.zUm]),[zLast.leftXUm,-bottom],[-xExtent,-bottom]];
 const rightPoints=[[xExtent,0],...wall.map(w=>[w.rightXUm,-w.zUm]),[zLast.rightXUm,-bottom],[xExtent,-bottom]];
 const group=new T.Group();group.name="Authored_exact_trench_section";
 const silicon=new T.MeshStandardMaterial({color:0x898f90,roughness:.65,metalness:.17,side:T.DoubleSide}),maskMat=new T.MeshStandardMaterial({color:0xc5a46c,roughness:.72,metalness:.15});
 for(const [n,points] of [["Analytical_left_silicon",leftPoints],["Analytical_right_silicon",rightPoints]]){
  const geo=new T.ExtrudeGeometry(silhouette(points),{depth:AXIAL_VIEW_UM,steps:1,bevelEnabled:false,curveSegments:1});const o=new T.Mesh(geo,silicon);o.name=n;o.position.z=-AXIAL_VIEW_UM/2;group.add(o)
 }
 const gap=zLast.rightXUm-zLast.leftXUm,floor=new T.Mesh(new T.BoxGeometry(gap,BOTTOM_VIEW_UM,AXIAL_VIEW_UM),silicon);floor.name="Analytical_illustrative_floor";floor.position.set((zLast.leftXUm+zLast.rightXUm)/2,-depth-BOTTOM_VIEW_UM/2,0);group.add(floor);
 const opening=result.inputs.openingUm/2,mw=xExtent-opening,thick=result.remainingMaskUm;
 for(const sign of [-1,1]){const m=new T.Mesh(new T.BoxGeometry(mw,thick,AXIAL_VIEW_UM),maskMat);m.name=sign<0?"Analytical_left_remaining_mask":"Analytical_right_remaining_mask";m.position.set(sign*(opening+xExtent)/2,thick/2,0);group.add(m)}
 return {group,xExtent,depth,bottom,mask:thick,axialViewUm:AXIAL_VIEW_UM,scale:SECTION_SCALE};
}
// Authored scientific reference, independent of the exact etched geometry.
// All section-local coordinates are in µm; the section group supplies the
// unchanged 0.003 m/µm (3000×) isotropic teaching scale.
export function sectionReferenceLayout(sec){
 const z=AXIAL_VIEW_UM/2+4,x=-sec.xExtent-3,y=sec.mask+3,axisLength=8,cx=sec.xExtent+18,cy=-sec.depth/2;
 return {axisOrigin:[x,y,z],axisLength,board:{name:"Analytical_scale_backplate",width:16,height:8,x:cx,y:cy,z},
  bar:{name:"Analytical_scale_bar",lengthUm:10,width:10,height:.30,depth:.10,x:cx,y:cy+1.9,z:z+.12},
  ticks:[-1,1].map(sign=>({name:sign<0?"Analytical_scale_tick_left":"Analytical_scale_tick_right",width:.30,height:1.35,depth:.10,x:cx+sign*5,y:cy+1.9,z:z+.12})),
  labels:[
   {name:"Analytical_x_label",text:"+x",width:6,height:3.8,x:x+axisLength/2+.8,y:y+6,z:z+.20},
   {name:"Analytical_z_label",text:"+z into Si",width:16,height:3.8,x:x-9,y:y-axisLength/2,z:z+.20},
   {name:"Analytical_scale_label",text:"10 µm",width:13,height:3.8,x:cx,y:cy-1.45,z:z+.20}
  ]};
}
export function makeSectionScaleGeometry(layout){
 const group=new T.Group();group.name="Authored_analytical_scale_reference";
 const dark=new T.MeshBasicMaterial({color:0x26231f,toneMapped:false,side:T.DoubleSide}),tan=new T.MeshBasicMaterial({color:0xe1cca2,toneMapped:false});
 const b=layout.board,board=new T.Mesh(new T.PlaneGeometry(b.width,b.height),dark);board.name=b.name;board.position.set(b.x,b.y,b.z);group.add(board);
 for(const s of [layout.bar,...layout.ticks]){
  const o=new T.Mesh(new T.BoxGeometry(s.width,s.height,s.depth),tan);o.name=s.name;o.position.set(s.x,s.y,s.z);group.add(o)
 }
 return group
}
function sectionLabelMesh(s){
 // Texture aspect matches the physical label plane; center substantial
 // glyphs instead of applying a small left-aligned desktop sign texture.
 const h=240,w=Math.ceil(h*s.width/s.height),q=labelTexture(w,h,(c,a,b)=>{
  c.fillStyle="#26231f";c.fillRect(0,0,a,b);c.fillStyle="#ebd9bc";
  c.font="bold 156px 'BTS Gothic',sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(s.text,a/2,b*.53,a*.90)
 });
 q.update(null);const o=new T.Mesh(new T.PlaneGeometry(s.width,s.height),new T.MeshBasicMaterial({map:q.tex,side:T.DoubleSide,toneMapped:false}));o.name=s.name;o.position.set(s.x,s.y,s.z);return o
}
function labelTexture(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d"),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return {tex,update:s=>{draw(ctx,w,h,s);tex.needsUpdate=true}}}
function labelMesh(text,w=.14,h=.036){const q=labelTexture(640,160,(c,a,b)=>{c.fillStyle="#26231f";c.fillRect(0,0,a,b);c.fillStyle="#ebd9bc";c.font="bold 52px 'BTS Gothic',sans-serif";c.fillText(text,23,100,a-46)});q.update(null);return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:q.tex,side:T.DoubleSide,toneMapped:false}))}
export function createRig(canvas,{root,get},onAct,onFault=()=>{}){
 const scene=new T.Scene();scene.add(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.00015,25),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.35;orbit.maxZoom=80;
 scene.add(new T.HemisphereLight(0xf7efe1,0x877b68,2.6));
 for(const [x,y,z,p] of [[-2,4,4,3],[2,4,2,2],[1,4,-3,2.7]]){const l=new T.DirectionalLight(0xfff3df,p);l.position.set(x,y,z);scene.add(l)}
 const env=document.createElement("canvas");env.width=256;env.height=128;const ec=env.getContext("2d"),grad=ec.createLinearGradient(0,0,0,128);grad.addColorStop(0,"#e4ddd1");grad.addColorStop(.42,"#b4b0a7");grad.addColorStop(.58,"#4f4d48");grad.addColorStop(1,"#34332f");ec.fillStyle=grad;ec.fillRect(0,0,256,128);ec.fillStyle="#f7eee0";ec.fillRect(32,15,60,28);ec.fillRect(149,22,65,34);
 const et=new T.CanvasTexture(env);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;scene.environment=et;scene.environmentIntensity=.6;
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({color:colors.dark.floor,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;scene.add(floor);
 const grid=new T.GridHelper(10,40,0xffffff,0xffffff);grid.material.color.setHex(colors.dark.grid);grid.material.toneMapped=false;grid.position.y=-.003;scene.add(grid);
 const lid=get("lid_pivot"),carrier=get("carrier"),wafer=get("wafer_150mm"),marker=get("pattern_marker"),gate=get("transfer_gate"),cover=get("source_cover"),base=get("chamber_base"),vessel=get("dielectric_plasma_vessel");
 const process=get("process_module"),coil=[];root.traverse(o=>{if(o.name.startsWith("coil_turn_"))coil.push(o)});
 const bundle=new T.Group();bundle.name="Authored_wafer_same_body_mount";carrier.add(bundle);bundle.add(wafer,marker);
 // Source brand text is plain authored identification, not a photo texture or OEM UI.
 const brandTex=labelTexture(1024,170,(c,w,h)=>{c.fillStyle="#213867";c.fillRect(0,0,w,h);c.fillStyle="#f4eee2";c.font="bold 68px 'BTS Gothic',sans-serif";c.fillText("OXFORD INSTRUMENTS",25,82,970);c.font="42px 'BTS Gothic',sans-serif";c.fillText("PlasmaPro 100 Cobra",28,140,950)});
 brandTex.update(null);const brand=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:brandTex.tex,toneMapped:false}));brand.name="Authored_plain_identity_text";brand.position.z=.502;get("brand_front").add(brand);
 const stand=new T.Group();stand.name="Authored_dry_staging_stand";stand.position.set(-.79,0,.92);root.add(stand);
 const foot=plank(.34,.045,.34,0x665e51);foot.position.y=.025;stand.add(foot);
 const support=plank(.09,.96,.09,0x8a8378);support.position.y=.52;stand.add(support);
 const deck=plank(.30,.035,.28,0x8a8272);deck.position.y=1.02;stand.add(deck);
 const tray=plank(.21,.008,.21,0x897257);tray.name="Authored_wafer_tray";tray.position.y=1.0415;stand.add(tray);
 const trayMount=new T.Group();trayMount.name="Authored_tray_wafer_mount";trayMount.position.y=1.038;stand.add(trayMount);
 const panelTex=labelTexture(1440,530,(c,w,h,s)=>{
  c.fillStyle="#27241e";c.fillRect(0,0,w,h);c.fillStyle="#eee0c7";c.font="bold 52px 'BTS Gothic',sans-serif";c.fillText("DRY DISPLAY • NOT OEM CONTROL",28,62);
  c.font="38px 'BTS Gothic',sans-serif";
  if(!s){c.fillText("SAVED WAFER UNKNOWN",28,130);c.fillText("NO DURABLE STATE RECOVERED",28,190);c.fillText("REFERENCE ONLY / INPUT HELD",28,250);return}
  c.fillText(s.specimen.id+" / PHYSICAL R0 • "+s.custody.toUpperCase(),28,125);c.fillText(s.result?"ANALYTICAL REPORT R1 / NO PHYSICAL ETCH":"NO PLASMA / NO VACUUM / NO PHYSICAL ETCH",28,177);
  const names=[s.lid?"CLOSE LID":"OPEN LID",s.custody==="tray"?"PLACE WAFER":"REMOVE WAFER",s.gate?"CLOSE DISPLAY GATE":"SHOW DISPLAY GATE",s.custody==="chamber"?"RETURN CARRIER":"TRANSFER CARRIER","CALCULATE"];
  const enabled=[!s.gate&&s.custody!=="chamber",s.lid&&!s.gate&&s.custody!=="chamber",!s.lid&&s.custody!=="tray",!s.lid&&s.gate&&s.custody!=="tray",!s.lid&&!s.gate&&s.custody==="chamber"&&!s.result];
  names.forEach((label,i)=>{const x=24+(i%3)*470,y=i<3?274:398;c.fillStyle=enabled[i]&&!s.held?"#756146":"#4a4438";c.fillRect(x,y,446,108);c.fillStyle=enabled[i]&&!s.held?"#fff1d5":"#b3a58d";c.font="bold 44px 'BTS Gothic',sans-serif";c.fillText(label,x+16,y+69,413)});
 });
 const panel=new T.Mesh(new T.PlaneGeometry(.37,.136),new T.MeshBasicMaterial({map:panelTex.tex,side:T.FrontSide,toneMapped:false}));panel.name="Authored_teaching_panel";panel.position.set(0,.97,.153);stand.add(panel);
 // Separate teaching inspection platform; no second wafer or instrument.
 const bench=new T.Group();bench.name="Authored_section_inspection_platform";bench.position.set(1.76,0,.66);root.add(bench);
 const benchBase=plank(.43,.045,.37,0x665e51);benchBase.position.y=.025;bench.add(benchBase);
 const benchLeg=plank(.11,.88,.1,0x8a8378);benchLeg.position.y=.48;bench.add(benchLeg);
 const benchTop=plank(.43,.04,.34,0x858073);benchTop.position.y=.94;bench.add(benchTop);
 const benchLabel=labelMesh("MAGNIFIED ANALYTICAL SECTION",.40,.047);benchLabel.name="Authored_section_platform_front_plate";benchLabel.position.set(0,.89,.176);bench.add(benchLabel);
 const sectionAnchor=new T.Group();sectionAnchor.name="Authored_section_anchor";bench.add(sectionAnchor);
 let section=null,lastReport=null,current=null,width=3.75,lost=false,visualFault=false,cutaway=false,chuckView=false,sectionPose=false;
 function disposeSection(){if(section){section.group.traverse(o=>{o.geometry?.dispose();if(o.isMesh||o.isSprite){if(o.material?.map)o.material.map.dispose();o.material?.dispose()}});sectionAnchor.remove(section.group);section=null}}
 function decorateSection(sec){
  const layout=sectionReferenceLayout(sec),p=new T.Vector3(...layout.axisOrigin),L=layout.axisLength;
  const a=new T.ArrowHelper(new T.Vector3(1,0,0),p.clone(),L,0xd8bf8e,2.5,1.8),b=new T.ArrowHelper(new T.Vector3(0,-1,0),p.clone(),L,0xd8bf8e,2.5,1.8);
  a.name="Analytical_x_axis";b.name="Analytical_z_axis";sec.group.add(a,b,makeSectionScaleGeometry(layout));
  for(const spec of layout.labels)sec.group.add(sectionLabelMesh(spec));
 }
 function updateSection(s){
  // Journal state is rebuilt by exact replay, so use a stable report key.
  const k=s?.result?JSON.stringify(s.result.inputs):null;
  if(k!==lastReport||(!s&&section)){disposeSection();lastReport=k;
   if(s?.result){section=makeTrenchSection(s.result);decorateSection(section);section.group.scale.setScalar(SECTION_SCALE);sectionAnchor.position.set(0,.962+section.bottom*SECTION_SCALE,0);sectionAnchor.add(section.group)}
  }
  sectionAnchor.visible=!!s?.result;
 }
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now(),available:ready});
 function render(){if(!ready())return false;renderer.render(scene,camera);return ready()}
 function requireRender(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const r=canvas.getBoundingClientRect(),ratio=Math.max(.3,r.width/r.height);renderer.setSize(r.width,r.height,false);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix();render()}
 function viewParts(){cover.visible=!cutaway;base.visible=!cutaway;vessel.visible=!chuckView;for(const o of coil)o.visible=!chuckView;benchLabel.visible=!sectionPose||!current?.result;applyCustodyVisibility(current,{lid,carrier,gate,wafer,marker,bundle,sectionAnchor})}
 function setPose(name){
  sectionPose=name==="section"||name==="scallops";
  if(sectionPose){
   cutaway=false;chuckView=false;viewParts();root.updateMatrixWorld(true);
   if(section){
    const target=name==="scallops"?section.group.localToWorld(new T.Vector3(current.result.wall.at(-1).rightXUm,-Math.max(0,current.result.depthUm-current.result.cycleData.at(-1).stepUm*4),AXIAL_VIEW_UM/2)):section.group.localToWorld(new T.Vector3(0,-section.depth/2,0));
    const offset=name==="scallops"?new T.Vector3(.010,.013,.075):new T.Vector3(.15,.12,.46);
    camera.position.copy(target).add(offset);orbit.target.copy(target);width=name==="scallops"?.022:.38;
   }else{const p=POSES.section;camera.position.fromArray(p.position);orbit.target.fromArray(p.target);width=p.width}
  }else{
   const p=POSES[name];if(!p)throw Error("Unknown pose");cutaway=name==="chamber"||name==="chuck";chuckView=name==="chuck";viewParts();camera.position.fromArray(p.position);orbit.target.fromArray(p.target);width=p.width;
  }
  camera.zoom=1;orbit.update();resize();
 }
 function theme(which){const c=colors[which]||colors.dark;scene.background=new T.Color(c.bg);floor.material.color.setHex(c.floor);grid.material.color.setHex(c.grid);render()}
 const carrierFor=s=>new T.Vector3(...(s?.custody==="chamber"?CHAMBER_POSITION:LOADLOCK_POSITION));
 const parentFor=s=>s?.custody==="tray"||!s?trayMount:carrier;
 function readouts(s){current=s;viewParts();panelTex.update(s);updateSection(s)}
 function canonical(s){if(!s){readouts(null);return}lid.rotation.x=s?.lid?-Math.PI*.44:0;carrier.position.copy(carrierFor(s));parentFor(s).add(bundle);bundle.position.set(0,0,0);bundle.quaternion.identity();root.updateMatrixWorld(true);readouts(s)}
 function failure(s,error){motion.cancel();let recovered=false,secondary="";try{canonical(s);requireRender();recovered=true}catch(e){secondary=e.message;visualFault=true}onFault(Object.freeze({recovered,message:error.message,secondary}));return false}
 function setState(s,animate=true){
  motion.cancel();try{
   const prev=current,startLid=lid.rotation.x,endLid=s?.lid?-Math.PI*.44:0,startCarrier=carrier.position.clone(),endCarrier=carrierFor(s),target=parentFor(s),changing=bundle.parent!==target;
   const oldWorld=bundle.getWorldPosition(new T.Vector3());
   if(!s||!prev||!animate||s.held){canonical(s);return render()}
   const movingCarrier=!startCarrier.equals(endCarrier);
   if(movingCarrier){cutaway=true;chuckView=true}
   readouts(s);const settle=()=>{canonical(s);requireRender()};
   if(!changing&&!movingCarrier&&startLid===endLid){settle();return true}
   let step;
   if(changing){
    // Move only the wafer+marker bundle; original carrier stays in the loadlock.
    // This reference path passes above the open lid/tray assembly. No physical
    // clearance or handling mechanism qualification is asserted.
    root.updateMatrixWorld(true);const end=target.getWorldPosition(new T.Vector3()),trayEnd=s.custody==="tray"?end:oldWorld,loadEnd=s.custody==="loadlock"?end:oldWorld;
    const route=[trayEnd,trayEnd.clone().add(new T.Vector3(0,.18,0)),new T.Vector3(.0,1.32,.92),new T.Vector3(.0,1.32,loadEnd.z),loadEnd];
    const path=s.custody==="loadlock"?route:route.reverse();root.attach(bundle);
    step=t=>{const q=transferSegment(t,path.length);bundle.position.copy(root.worldToLocal(path[q.index].clone().lerp(path[q.index+1],q.fraction)));root.updateMatrixWorld(true);requireRender()};
   }else if(movingCarrier){
    // Original viewer endpoints, display-only interpolated carrier motion.
    // Solid source envelope stand-ins are suppressed in cutaway, not
    // interpreted as measured chamber cavity or verified collision clearance.
    step=t=>{carrier.position.copy(startCarrier.clone().lerp(endCarrier,t));root.updateMatrixWorld(true);requireRender()};
   }else step=t=>{lid.rotation.x=startLid+(endLid-startLid)*t;root.updateMatrixWorld(true);requireRender()};
   let failed=false;motion.start(changing||movingCarrier?1200:650,step,settle,e=>{failed=true;failure(s,e)});return !visualFault&&!failed;
  }catch(e){return failure(s,e)}
 }
 const ray=new T.Raycaster();let down=null;
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!ready()){down=null;return}down=null;
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
  const hit=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
  if(!current||!hit||motion.busy)return;const obj=hit.object;let act=null;
  if(obj===panel&&hit.uv?.y<.49){
   const col=Math.min(2,Math.floor(hit.uv.x*3)),idx=hit.uv.y>.255?col:col+3;
   act=["lid",current.custody==="tray"?"load":"remove","gate",current.custody==="chamber"?"return":"transfer","calculate",null][idx];
  }else if(obj===tray)act="load";
  else for(let o=obj;o;o=o.parent){
   if(o===bundle){act=current.custody==="tray"?"load":current.custody==="loadlock"&&current.lid?"remove":null;break}
   if(o===lid&&(obj.name==="lid_handle"||obj.name==="loadlock_lid")){act="lid";break}
   if(o===gate){act="gate";break}
  }
  if(act)onAct(act,null,"model:"+obj.name)
 });
 orbit.addEventListener("change",render);new ResizeObserver(resize).observe(canvas);
 canonical(null);setPose("broad");theme("dark");
 return {setState,setPose,theme,toggleCutaway(){cutaway=!cutaway;chuckView=false;viewParts();render();return cutaway},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();try{canonical(current)}catch{visualFault=true}},restore(){lost=false;visualFault=false;canonical(current);requireRender();resize()},project(name,local=[0,0,0]){return projectWhenRecovered(current,()=>{root.updateMatrixWorld(true);const p=get(name).localToWorld(new T.Vector3(...local)).project(camera),r=canvas.getBoundingClientRect();return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]})},metrics(){const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");return {waferParent:current?bundle.parent.name:null,waferUUID:current?wafer.uuid:null,markerUUID:current?marker.uuid:null,waferVisible:bundle.visible&&wafer.visible,markerVisible:bundle.visible&&marker.visible,lidVisible:lid.visible,carrierVisible:carrier.visible,carrierPosition:current?carrier.position.toArray():null,lidX:current?lid.rotation.x:null,gateVisible:gate.visible,sectionVisible:sectionAnchor.visible,platformPlateVisible:benchLabel.visible,sectionScale:section?SECTION_SCALE:null,sectionDepthUm:section?section.depth:null,webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}};
}
