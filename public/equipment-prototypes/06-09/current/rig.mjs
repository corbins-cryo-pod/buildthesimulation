// Original source geometry and explicitly separate authored solid/volume display.
import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {DISPLAY_SCALE,FIXTURE} from "./state.mjs";
export {T};
const decoder=new TextDecoder(),req=(v,m)=>{if(!v)throw Error(m)},noRay=()=>{};
export const ROOT="Original_NE1000_metric_source",HISTORY="Original_Palace_dormant_comparator",WITNESS="Authored_detached_dry_volume_geometry";
const palette={dark:{bg:0x39342c,floor:0x40392e,grid:0x88795c},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes,historical=false){const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB");const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===(historical?25:23)&&j.meshes.length===(historical?25:20)&&j.materials.length===8&&!j.images,"Unexpected original dormant NE-1000 source");return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))}}
export function makeGeometry(bytes,historical=false){const {json:j,binary}=parseGLB(bytes,historical),geos=new Map(),mats=new Map(),root=new T.Group();root.name=historical?HISTORY:ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected original accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const n={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(n,"Unexpected source attribute");g.setAttribute(n,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.baseColorTexture&&!p.metallicRoughnessTexture&&!m.normalTexture,"Unexpected source texture");const v=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...f.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide});if(m.emissiveFactor)v.emissive.setRGB(...m.emissiveFactor);mats.set(i,v);return v}
 const nodes=j.nodes.map(n=>{const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=n.name;a.name=n.name+"_"+a.material.name;o.add(a)}o.name=n.name;o.userData.sourceNode=n.name;if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
 for(let i=0;i<nodes.length;i++)for(const c of j.nodes[i].children||[])nodes[i].add(nodes[c]);for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);const get=n=>{const o=root.getObjectByName(n);req(o,"Missing source part "+n);return o};return {root,get,nodes,json:j}}
export function triangleCount(root){let n=0;root.traverse(o=>{if(o.isMesh&&o.userData.sourceNode)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return n}
export const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
const clamp=v=>Math.max(0,Math.min(1,v));
export function motionProgress(time,begin,duration){req([time,begin,duration].every(Number.isFinite)&&duration>0,"Invalid motion timing");return clamp((time-begin)/duration)}
export function createFrameMotion({request,cancel,now,available=()=>true}){let generation=0,handle=null,busy=false;const stop=()=>{generation++;busy=false;if(handle!==null){cancel(handle);handle=null}};
 function startOrdered(count,duration,step,settle,onError){stop();const token=generation;busy=true;let index=0,begin=now(),last=0;function fail(e){if(token!==generation)return;stop();onError(e)}
  function orderedTick(time){if(token!==generation)return;handle=null;try{req(available()&&Number.isFinite(time),"Rendering context or animation timestamp unavailable");if(index===count){settle();stop();return}let f=Math.max(last,motionProgress(time,begin,duration));if(f===1&&last===0)f=.5;step(index,f);if(token!==generation)return;if(f===1){index++;begin=Math.max(begin,time);last=0}else last=f;handle=request(orderedTick)}catch(e){fail(e)}}
  try{req(integerCount(count)&&Number.isFinite(duration)&&duration>0,"Invalid ordered motion");handle=request(orderedTick)}catch(e){fail(e)}}
 return Object.freeze({startOrdered,cancel:stop,get busy(){return busy}})
}
const integerCount=v=>Number.isInteger(v)&&v>0;
export function installFinalRenderGuard(renderer,permit){const attached=renderer.render.bind(renderer);let active=false;renderer.render=function(...args){if(active)return false;active=true;try{if(permit()!==true)return false;attached(...args);return true}finally{active=false}}}
export const POSES=Object.freeze({
 overall:{position:[.55,.36,.92],target:[.23,.08,.03],width:.94,mode:"all",ruler:[100,1]},
 front:{position:[0,.04,.65],target:[0,.04,0],width:.34,mode:"source",ruler:[50,1]},
 rear:{position:[0,.04,-.65],target:[0,.04,0],width:.34,mode:"source",ruler:[50,1]},
 side:{position:[.65,.04,0],target:[0,.04,0],width:.34,mode:"source",ruler:[50,1]},
 plan:{position:[0,.65,.00001],target:[0,.04,0],width:.34,mode:"source",ruler:[50,1]},
 three:{position:[.33,.23,.53],target:[0,.04,0],width:.34,mode:"source",ruler:[50,1]},
 historical:{position:[.33,.23,.53],target:[0,.04,0],width:.34,mode:"history",ruler:[50,1]},
 historicalFront:{position:[0,.04,.65],target:[0,.04,0],width:.34,mode:"history",ruler:[50,1]},
 card:{position:[.221,.119,.63],target:[.221,.097,.042],width:.28,mode:"card",ruler:[30,1]},
 witness:{position:[.46,.145,.65],target:[.46,.067,.02],width:.36,mode:"witness",ruler:[10,DISPLAY_SCALE]}
});
export const bounds=o=>{const b=new T.Box3().setFromObject(o);return[b.min.toArray(),b.max.toArray()]};
const dims=b=>b[1].map((x,i)=>x-b[0][i]),near=(a,b,t=1e-6)=>Math.abs(a-b)<=t;
export function sourceCheck(g,h){
 req(triangleCount(g.root)===2074&&triangleCount(h.root)===2485,"Original source triangle scope differs");
 const chassis=g.get("CHASSIS_SKIN_DATUM"),feet=g.get("RUBBER_FEET_DATUM"),body=g.get("NE1000_DORMANT_CHASSIS"),screen=g.get("DIMENSION_SCREEN"),reader=g.get("DETACHED_DIMENSION_CARD");
 for(const [o,expected] of [[chassis,[.22225,.073152,.145796]],[feet,[.0162,.007366,.0162]],[body,[.22225,.080518,.145796]]]){const d=dims(bounds(o));req(d.every((x,i)=>near(x,expected[i],.00005)),"Original source dimensions differ "+o.name)}
 req(near(dims(bounds(screen))[0],.143,.00005),"Original screen dimension differs");
 const originalHistoryBounds=bounds(h.root),[lo,hi]=originalHistoryBounds;
 const translation=[-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2];h.root.position.fromArray(translation);h.root.updateMatrixWorld(true);
 req(dims(bounds(h.root)).every((x,i)=>near(x,dims(originalHistoryBounds)[i],1e-8)),"Archived source translation changed the scale");
 return {chassis,feet,body,screen,reader,originalHistoryBounds,translation};
}
export function displayGeometry(s,travel=s.travelUm){
 req(s&&Number.isFinite(travel)&&travel>=0&&travel<=s.lengthUm,"Invalid dry displayed travel");
 const u=DISPLAY_SCALE*1e-6,L=s.lengthUm*u,R=s.boreUm*u/2,x0=-L/2,a=travel*u;
 return {displayScale:DISPLAY_SCALE,sceneBoreM:2*R,sceneLengthM:L,sceneTravelM:a,planeX:x0+a,sweptLengthM:a,sweptCenterX:x0+a/2,remainingLengthM:L-a,remainingCenterX:x0+a+(L-a)/2,initialX:x0,endX:L/2,radiusM:R};
}
export function firstHit(ray,source,authored,blocks=[]){
 const all=ray.intersectObjects([source.root,authored,...blocks],true).find(h=>visible(h.object));if(!all)return null;
 const node=all.object.name,n=all.object.userData.sourceNode??node;
 const action=["READ_A","READ_B","READ_C"].includes(n)?{type:"read",mark:n.slice(-1)}:["Authored_advance_geometry_key","Authored_advance_key_label"].includes(node)?{type:"advance"}:null;
 return {node:n,visibleNode:node,material:all.object.material?.name??null,action,blocked:!action,point:all.point.toArray()};
}
export function projectVisible(scene,camera,n,local,rect){scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const q=o.localToWorld(new T.Vector3(...local)).project(camera);return [rect.x+(q.x+1)*rect.width/2,rect.y+(1-q.y)*rect.height/2,q.z]}
function plaque(n,text,w,h){const c=document.createElement("canvas");c.width=768;c.height=184;const x=c.getContext("2d");x.fillStyle="#28231e";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#cfb990";x.lineWidth=5;x.strokeRect(4,4,c.width-8,c.height-8);x.font="bold 68px Arial";x.fillStyle="#f0dbb0";x.textAlign="center";x.textBaseline="middle";x.fillText(text,c.width/2,c.height/2,c.width-42);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name=n;return o}
const material=(name,color,metalness=0,roughness=.54,extra={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,...extra});
function box(n,a,b,c,xyz,mat,parent){const o=new T.Mesh(new T.BoxGeometry(a,b,c),mat);o.name=n;o.position.fromArray(xyz);parent.add(o);return o}
function cylinder(n,mat,parent,thetaStart=0,thetaLength=2*Math.PI,open=false){const o=new T.Mesh(new T.CylinderGeometry(1,1,1,64,1,open,thetaStart,thetaLength),mat);o.name=n;o.rotation.z=-Math.PI/2;parent.add(o);return o}
function ring(n,mat,parent){const o=new T.Mesh(new T.TorusGeometry(1,.035,12,64),mat);o.name=n;o.rotation.y=Math.PI/2;parent.add(o);return o}
export function buildWitness(labelFactory=plaque){
 const root=new T.Group();root.name=WITNESS;root.position.set(.46,0,.02);
 const metal=material("Authored brushed dry teaching steel",0x8a8272,.58,.34),dark=material("Authored matte charcoal",0x332f29,.1,.68),rimMat=material("Authored amber geometric datums",0xcbb06a,.36,.45),sweepMat=material("Authored swept mathematical section",0x9c7242,.05,.63,{transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide}),remainingMat=material("Authored remaining mathematical section",0x63828b,.05,.63,{transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide}),shellMat=material("Authored transparent back section, not a fluid vessel",0xd6c8ab,.04,.36,{transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide});
 box("Authored_detached_witness_base",.29,.013,.134,[0,.0065,0],metal,root);for(const x of [-.115,.115])for(const z of [-.047,.047])box("Authored_witness_foot_"+x+"_"+z,.019,.009,.019,[x,-.0045,z],dark,root);
 box("Authored_witness_rail",.225,.012,.023,[0,.027,-.020],dark,root);
 const supportL=box("Authored_left_witness_support",.014,.04,.022,[-.09,.034,-.018],metal,root),supportR=box("Authored_right_witness_support",.014,.04,.022,[.09,.034,-.018],metal,root);
 const shell=cylinder("Authored_sectioned_geometric_shell",shellMat,root,Math.PI/2,Math.PI,true),left=ring("Authored_start_datum",rimMat,root),right=ring("Authored_end_datum",rimMat,root);
 const disk=cylinder("Authored_same_solid_datum_disk",rimMat,root),swept=cylinder("Authored_swept_geometric_section",sweepMat,root,Math.PI/2,Math.PI,false),remaining=cylinder("Authored_remaining_geometric_section",remainingMat,root,Math.PI/2,Math.PI,false);
 const sweptFace=box("Authored_swept_section_face",1,1,.00045,[0,.068,.00025],sweepMat,root),remainingFace=box("Authored_remaining_section_face",1,1,.00045,[0,.068,.00025],remainingMat,root);
 const key=box("Authored_advance_geometry_key",.074,.018,.008,[0,.029,.064],rimMat,root);
 const base=labelFactory("Authored_volume_witness_label","DRY VOLUME GEOMETRY",.21,.039);base.position.set(0,.119,-.013);root.add(base);
 const keylabel=labelFactory("Authored_advance_key_label","ADVANCE GEOMETRY",.066,.013);keylabel.position.set(0,.029,.0682);root.add(keylabel);
 const scale=labelFactory("Authored_section_display_label","4× DISPLAY · NO FLUID",.16,.024);scale.position.set(0,.156,-.026);root.add(scale);
 function apply(s,travel=s.travelUm){
  const d=displayGeometry(s,travel),Y=.068,R=d.radiusM,L=d.sceneLengthM;
  shell.scale.set(R,L,R);shell.position.set(0,Y,0);
  left.scale.set(R,R,R);left.position.set(d.initialX,Y,0);right.scale.set(R,R,R);right.position.set(d.endX,Y,0);
  disk.scale.set(R,.0024,R);disk.position.set(d.planeX,Y,0);
  supportL.position.x=d.initialX;supportR.position.x=d.endX;
  for(const [o,face,len,center] of [[swept,sweptFace,d.sweptLengthM,d.sweptCenterX],[remaining,remainingFace,d.remainingLengthM,d.remainingCenterX]]){
   o.visible=face.visible=len>0;o.scale.set(R,Math.max(len,1e-9),R);o.position.set(center,Y,0);face.scale.set(Math.max(len,1e-9),2*R,1);face.position.set(center,Y,.00025);
  }
  return d;
 }
 return {root,disk,shell,left,right,swept,remaining,key,keylabel,apply};
}
export const rulerLayout=(n,width)=>({boardWidth:width*(n==="card"?.18:.30),height:width*(n==="card"?.08:.105),xFraction:n==="card"?.395:-.31,yFraction:-.39});
// View-facing teaching scale: move only along the orthographic view axis,
// in front of the floor/source. Its metric length and projected XY do not change.
export function placeRuler(r,camera,target,n,width,ratio){
 const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
 const vh=width/Math.max(.25,ratio)/camera.zoom,layout=rulerLayout(n,width),targetDepth=target.clone().sub(camera.position).dot(dir);
 r.quaternion.copy(camera.quaternion);r.position.copy(target).addScaledVector(right,width/camera.zoom*layout.xFraction).addScaledVector(up,vh*layout.yFraction).addScaledVector(dir,.05-targetDepth);
}

function ruler(n,amount,scale,width){
 const name="Authored_scale_"+n,physicalM=amount*scale/1000,g=new T.Group();g.name=name;
 const layout=rulerLayout(n,width),h=layout.height,w=layout.boardWidth;
 const bg=new T.Mesh(new T.PlaneGeometry(w,h*1.3),new T.MeshBasicMaterial({color:0x28231e,toneMapped:false,side:T.DoubleSide}));bg.name=name+"_board";g.add(bg);
 const text=plaque(name+"_label",amount+" mm"+(scale===1?" scene":" · 4× display"),w*.96,h*.55);text.position.set(0,h*.28,.002);g.add(text);
 const mk=(s,a,b,x,y)=>box(name+"_"+s,a,b,.0006,[x,y,.0026],new T.MeshBasicMaterial({color:0xf0dbb0,toneMapped:false}),g);
 mk("bar",physicalM,h*.035,0,-h*.16);mk("tickL",h*.022,h*.24,-physicalM/2,-h*.16);mk("tickR",h*.022,h*.24,physicalM/2,-h*.16);
 return g;
}
const part=o=>({name:o.name,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),visible:visible(o),bounds:bounds(o)});
export function createRig(canvas,model,historical,onInput,onFault=()=>{},beforeDraw=()=>true,onSettled=()=>{}){
 const g=makeGeometry(model),h=makeGeometry(historical,true),src=sourceCheck(g,h),w=buildWitness(),scene=new T.Scene();scene.add(g.root,h.root,w.root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const hemi=new T.HemisphereLight(0xf7ead0,0xb6a89a,2.25);scene.add(hemi);const sun=new T.DirectionalLight(0xfff5e3,2.8);sun.position.set(-.45,.7,.6);scene.add(sun);const fill=new T.DirectionalLight(0xe7f0fa,1.5);fill.position.set(.8,.5,-.6);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.013;floor.raycast=noRay;scene.add(floor);const grid=new T.GridHelper(3,60,palette.dark.grid,palette.dark.grid);grid.position.y=-.012;grid.material.transparent=true;grid.material.opacity=.12;grid.raycast=noRay;scene.add(grid);
 const display=document.createElement("canvas");display.width=768;display.height=448;const dc=display.getContext("2d"),displayTex=new T.CanvasTexture(display);displayTex.colorSpace=T.SRGBColorSpace;
 const overlay=new T.Mesh(new T.PlaneGeometry(.138,.079),new T.MeshBasicMaterial({name:"Authored immutable card readout",map:displayTex,toneMapped:false}));overlay.name="Authored_card_screen_readout";overlay.position.z=.00165;src.screen.add(overlay);
 const cardLabel=plaque("Authored_reader_label","DETACHED DIMENSION CARD",.16,.027);cardLabel.position.set(.221,.18,.044);scene.add(cardLabel);
 const sourceLabel=plaque("Authored_dormant_case_label","NE-1000 · DORMANT CASE",.185,.027);sourceLabel.position.set(0,.122,.043);scene.add(sourceLabel);
 const historyLabel=plaque("Authored_historical_label","ARCHIVED DORMANT CASE",.185,.027);historyLabel.position.set(0,.122,.043);scene.add(historyLabel);
 const rulers=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,ruler(n,...q.ruler,q.width)]));for(const q of Object.values(rulers))scene.add(q);
 const keys=Object.fromEntries(["A","B","C"].map(k=>[k,{key:g.get("READ_"+k),tag:g.get("TAG_READ_"+k)}]));const rests=Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,{key:v.key.position.clone(),tag:v.tag.position.clone()}]));const witnessKeyRest=w.key.position.clone(),witnessLabelRest=w.keylabel.position.clone();
 const camera=new T.OrthographicCamera(-.47,.47,1,-1,.0002,12),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.45;orbit.maxZoom=8;
 let current=null,card=null,drawGeometry=null,active="overall",width=.94,lost=false,visualFault=false,down=null,receipt=null,frames=[],suppressOrbit=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function screenDraw(){
  dc.fillStyle="#27231e";dc.fillRect(0,0,768,448);dc.strokeStyle="#cdb68b";dc.lineWidth=4;dc.strokeRect(12,12,744,424);dc.fillStyle="#f0d9ad";dc.font="bold 42px Arial";dc.fillText("DETACHED CARD"+(card?" / "+card.tag:""),28,62);
  if(card){const m=13.5,cx=384,cy=236;dc.strokeStyle="#e3c58e";dc.lineWidth=4;dc.setLineDash([12,7]);dc.strokeRect(cx-28*m/2,cy-17*m/2,28*m,17*m);dc.setLineDash([]);dc.strokeStyle=card.status==="interference"?"#f09a83":"#7dc4c2";dc.lineWidth=5;dc.strokeRect(cx-card.sectionMm[0]*m/2,cy-card.sectionMm[1]*m/2,card.sectionMm[0]*m,card.sectionMm[1]*m);dc.fillStyle="#f0d9ad";dc.font="bold 30px Arial";dc.fillText(card.sectionMm.join(" × ")+" mm · "+card.status.toUpperCase(),28,399)}
  else{dc.font="32px Arial";dc.fillText("No recovered card selection",28,230)}
  displayTex.needsUpdate=true;
 }
 function projection(){const b=canvas.getBoundingClientRect(),ratio=Math.max(.25,b.width/b.height);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix()}
 function configure(n){active=n;const q=POSES[n];camera.position.fromArray(q.position);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;suppressOrbit=true;try{orbit.update()}finally{suppressOrbit=false}projection()}
 function visibility(){
  const mode=POSES[active].mode,known=!!current;g.root.visible=mode==="all"||mode==="source"||(mode==="card"&&known);
  src.body.visible=mode==="all"||mode==="source";src.reader.visible=known&&(mode==="all"||mode==="card");h.root.visible=mode==="history";w.root.visible=known&&(mode==="all"||mode==="witness");
  sourceLabel.visible=mode==="all"||["front","three"].includes(active);cardLabel.visible=known&&(mode==="all"||mode==="card");historyLabel.visible=mode==="history";
  if(!known&&(mode==="card"||mode==="witness")){configure("overall");return visibility()}
  for(const [n,o] of Object.entries(rulers))o.visible=n===active;
 }
 function annotations(){const b=canvas.getBoundingClientRect();placeRuler(rulers[active],camera,orbit.target,active,width,b.width/b.height)}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;annotations();return renderer.render(scene,camera)===true&&ready()}
 function requireDraw(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);projection();return render()}
 function press(k,d){keys[k].key.position.copy(rests[k].key).add(new T.Vector3(0,0,-d));keys[k].tag.position.copy(rests[k].tag).add(new T.Vector3(0,0,-d))}
 function canonical(s,c){current=s;card=c;for(const k of Object.keys(keys))press(k,0);w.key.position.copy(witnessKeyRest);w.keylabel.position.copy(witnessLabelRest);visibility();if(s)drawGeometry=w.apply(s);else drawGeometry=null;screenDraw();scene.updateMatrixWorld(true)}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed source view");if(!current&&["card","witness"].includes(n))return false;configure(n);visibility();return resize()===true}
 const frame=()=>({disk:part(w.disk),key:part(w.key),sourceKeys:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,{key:part(v.key),tag:part(v.tag)}])),geometry:drawGeometry});
 function fail(s,c,error){motion.cancel();receipt=null;frames=[];try{canonical(s,c);requireDraw();onFault({recovered:true,error:error.message})}catch{visualFault=true;onFault({recovered:false,error:error.message})}}
 function setState(s,c,animate=true,op=null){
  const previous=current;motion.cancel();receipt=null;frames=[];
  if(!ready()){canonical(s,c);return false}
  try{
   const can=!!(animate&&s&&previous&&["read","advance"].includes(op));
   if(can&&op==="read"&&!["overall","card"].includes(active))configure("card");
   if(can&&op==="advance"&&!["overall","witness"].includes(active))configure("witness");
   canonical(s,c);if(!can){requireDraw();return true}
   let path,apply;
   if(op==="read"){const k=s.mark;path=[0,.002,0];apply=v=>press(k,v)}
   else{path=[[previous.travelUm,0],[previous.travelUm,.002],[s.travelUm,.002],[s.travelUm,0]];apply=([v,d])=>{w.key.position.copy(witnessKeyRest).add(new T.Vector3(0,0,-d));w.keylabel.position.copy(witnessLabelRest).add(new T.Vector3(0,0,-d));drawGeometry=w.apply(s,v)}}
   apply(path[0]);requireDraw();frames.push({phase:0,...frame()});
   motion.startOrdered(path.length-1,op==="read"?170:420,(j,f)=>{const value=Array.isArray(path[j])?path[j].map((v,i)=>v+(path[j+1][i]-v)*f):path[j]+(path[j+1]-path[j])*f;apply(value);scene.updateMatrixWorld(true);requireDraw();if(f===1)frames.push({phase:j+1,...frame()})},()=>{canonical(s,c);requireDraw();receipt={operation:op,path:path.slice(),units:op==="read"?"scene m positive inward":"[virtual µm, authored key scene m positive inward]",frames:frames.slice(),authoredDry:true,notPhysicalTiming:true};queueMicrotask(()=>{if(!motion.busy&&current===s)onSettled()})},error=>fail(s,c,error));return !visualFault;
  }catch(error){if(s&&ready())fail(s,c,error);return false}
 }
 function theme(n){const a=palette[n]??palette.dark;scene.background=new T.Color(a.bg);floor.material.color.set(a.floor);grid.material.color.set(a.grid);render()}
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.x)*2/b.width-1,1-(e.clientY-b.y)*2/b.height),camera);scene.updateMatrixWorld(true);const hit=firstHit(ray,g,w.root,[h.root,sourceLabel,cardLabel,historyLabel,...Object.values(rulers)]);if(hit)onInput(hit)});
 orbit.addEventListener("change",()=>{if(!suppressOrbit)render()});new ResizeObserver(()=>resize()).observe(canvas);
 configure("overall");canonical(null,null);theme("dark");resize();
 function metrics(){scene.updateMatrixWorld(true);const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),b=canvas.getBoundingClientRect(),known=!!current,q=POSES[active];return{known,contextReady:ready(),sourceTriangles:2074,historicalTriangles:2485,sourceRoot:known?g.root.uuid:null,chassis:known?part(src.chassis):null,body:known?part(src.body):null,reader:known?part(src.reader):null,screen:known?part(src.screen):null,sourceKeys:known?frame().sourceKeys:null,historical:known?{body:part(h.root),translation:src.translation,sourceBounds:src.originalHistoryBounds}:null,witness:known?{fixtureId:FIXTURE,root:part(w.root),disk:part(w.disk),shell:part(w.shell),left:part(w.left),right:part(w.right),swept:part(w.swept),remaining:part(w.remaining),geometry:drawGeometry}:null,scaleVisible:known?{pose:active,amountMm:q.ruler[0],displayScale:q.ruler[1],sceneLengthM:q.ruler[0]*q.ruler[1]/1000}:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[b.x,b.y,b.width,b.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,l=[0,0,0]){return current?projectVisible(scene,camera,n,l,canvas.getBoundingClientRect()):null}
 function withdraw(){motion.cancel();receipt=null;frames=[];canonical(null,null)}
 return Object.freeze({setState,pose,theme,metrics,project,withdraw,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;frames=[];canonical(current,card)},restore(){lost=false;visualFault=false;canonical(current,card);requireDraw();resize()}})
}
