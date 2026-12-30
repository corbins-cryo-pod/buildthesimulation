// Exact original closed Countess donor and independently authored disconnected badge board.
import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {TILE_NAMES,IDS,COLORS,centerPose,CARDS} from "./state.mjs";
export {T};
const decoder=new TextDecoder(),req=(v,m)=>{if(!v)throw Error(m)},noRay=()=>{};
export const ROOT="Original_Countess3FL_metric_source",HISTORY="Original_Countess_Palace_dormant_comparator",WITNESS="Detached_original_badge_board";
export const REVIEW_OUTLINE="Authored_badge_outlines_nonphysical";
export const REVIEW_GROUP1=Object.freeze([100,64,26]); // dark amber presentation, exact 2D COLORS retained
export const REVIEW_OUTLINE_STYLE=Object.freeze({insetM:.00065,widthM:.0006,offsetM:.00008,color:0x392b1c});
export const reviewColor=group=>group===1?REVIEW_GROUP1:COLORS[group];
const palette={dark:{bg:0x39342c,floor:0x40392e,grid:0x88795c},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes,historical=false){const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB");const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===(historical?11:26)&&j.meshes.length===(historical?11:26)&&j.materials.length===(historical?8:10)&&!j.images&&!j.extensionsUsed,"Unexpected original Countess source");return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))}}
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
 overview:{eye:[.60,.40,.75],target:[.105,.105,.024],width:.76,mode:"review",ruler:100},
 front:{eye:[0,.15,.75],target:[0,.145,0],width:.52,mode:"cabinet",ruler:100},
 three:{eye:[-.48,.39,.60],target:[0,.145,0],width:.56,mode:"cabinet",ruler:100},
 rear:{eye:[.30,.30,-.60],target:[0,.145,0],width:.54,mode:"cabinet",ruler:100},
 display:{eye:[-.20,.58,.47],target:[-.004,.22,.00],width:.34,mode:"cabinet",ruler:50},
 slot:{eye:[.08,.22,.65],target:[.05,.17,.08],width:.28,mode:"cabinet",ruler:50},
 board:{eye:[.254,.43,.30],target:[.254,.075,.045],width:.32,mode:"review",ruler:50},
 boardTop:{eye:[.254,.68,.065],target:[.254,.061,.035],width:.34,mode:"review",ruler:50},
 donor:{eye:[.60,.40,.75],target:[.105,.105,.024],width:.76,mode:"donor",ruler:100},
 archivedFront:{eye:[0,.15,.75],target:[0,.145,0],width:.52,mode:"historical",ruler:100},
 archivedThree:{eye:[-.48,.39,.60],target:[0,.145,0],width:.56,mode:"historical",ruler:100},
});
const near=(a,b,t=.000001)=>Math.abs(a-b)<=t,vectorNear=(a,b,t=.000001)=>a.length===b.length&&a.every((x,i)=>near(x,b[i],t));
export const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return [b.min.toArray(),b.max.toArray()]};
export const dims=b=>b[1].map((v,i)=>v-b[0][i]);
export function sourceCheck(g,h){
 req(triangleCount(g.root)===5246&&triangleCount(h.root)===7227,"Original exact triangle scope differs");
 const cabinet=new T.Group(),board=new T.Group();cabinet.name="Original_sealed_cabinet";board.name=WITNESS;g.root.add(cabinet,board);
 for(const o of g.nodes){req(o.parent===g.root&&/^(Countess_|Offline_)/.test(o.name),"Unexpected detached source node");(o.name.startsWith("Countess_")?cabinet:board).add(o)}
 req(cabinet.children.length===19&&board.children.length===7,"Unexpected original cabinet/board scope");
 const cb=bounds(cabinet),bb=bounds(board),plate=g.get("Offline_count_plate"),tiles=TILE_NAMES.map(g.get),tileRest=tiles.map(o=>o.position.clone()),tileMaterial=tiles.map(o=>o.material),tilePaint=tileMaterial.map(o=>o.clone());
 req(vectorNear(dims(cb),[.24384,.23876,.171],.000001)&&vectorNear(dims(bb),[.178,.0623,.147],.000001)&&cb[1][0]<bb[0][0],"Original cabinet and detached board envelope differs");
 req(vectorNear(dims(bounds(plate)),[.124,.013,.091])&&tiles.every(o=>vectorNear(dims(bounds(o)),[.015,.001,.015])),"Original dry tile/plate source dimensions differ");
 req(tiles.every(o=>near(bounds(o)[0][1]-bounds(plate)[1][1],-.0002)),"Original decorative tile/plate nesting differs");
 const origArchive=bounds(h.root),translation=[(cb[0][0]+cb[1][0]-origArchive[0][0]-origArchive[1][0])/2,-origArchive[0][1],(cb[0][2]+cb[1][2]-origArchive[0][2]-origArchive[1][2])/2];
 h.root.position.fromArray(translation);h.root.updateMatrixWorld(true);req(vectorNear(dims(bounds(h.root)),dims(origArchive),1e-8),"Historical rigid alignment cannot scale");
 return {cabinet,board,plate,tiles,tileRest,tileMaterial,tilePaint,cb,bb,origArchive,translation};
}
export function applyTiles(parts,state,documentary=false){
 for(let i=0;i<4;i++){
  const o=parts.tiles[i];if(!state||documentary){o.position.copy(parts.tileRest[i]);o.material=parts.tileMaterial[i]}
  else {o.position.fromArray(centerPose(state.card,i));const group=state.card==="isolated"?i+1:i===0||i===1?1:i;color(parts.tilePaint[i],reviewColor(group));o.material=parts.tilePaint[i]}
 }
 parts.board.updateMatrixWorld(true);
}
function color(m,bytes){m.color.setRGB(bytes[0]/255,bytes[1]/255,bytes[2]/255,T.SRGBColorSpace)}
// Thin charcoal outlines are authored, nonphysical review annotations.
 // They are scene-level siblings, never children of the source bodies: original
 // source bounds, geometry, material, UUID and ray intersections stay exact.
export function createReviewOutlines(parts){
 const root=new T.Group();root.name=REVIEW_OUTLINE;root.visible=false;root.userData.nonphysicalReviewAnnotation=true;
 const style=REVIEW_OUTLINE_STYLE,material=new T.MeshBasicMaterial({name:"Authored_nonphysical_badge_boundary",color:style.color,side:T.DoubleSide,toneMapped:false,depthWrite:false}),groups=[];
 for(const [i,tile] of parts.tiles.entries()){
  const b=tile.geometry.boundingBox,min=b.min,max=b.max,group=new T.Group();group.name="Authored_badge_outline_"+IDS[i];group.userData.nonphysicalReviewAnnotation=true;
  const x0=min.x+style.insetM,x1=max.x-style.insetM,z0=min.z+style.insetM,z1=max.z-style.insetM,y=max.y+style.offsetM,x=(x0+x1)/2,z=(z0+z1)/2;
  const strip=(n,w,h,a,c)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),material);o.name=group.name+"_"+n;o.position.set(a,y,c);o.rotation.x=-Math.PI/2;o.renderOrder=10;o.raycast=noRay;o.userData.nonphysicalReviewAnnotation=true;group.add(o)};
  strip("front",x1-x0,style.widthM,x,z1);strip("rear",x1-x0,style.widthM,x,z0);
  strip("left",style.widthM,z1-z0,x0,z);strip("right",style.widthM,z1-z0,x1,z);
  root.add(group);groups.push(group);
 }
 return {root,groups};
}
export function syncReviewOutlines(parts,outlines,show){
 outlines.root.visible=show===true;
 for(let i=0;i<4;i++){const tile=parts.tiles[i],group=outlines.groups[i];tile.updateWorldMatrix(true,false);tile.matrixWorld.decompose(group.position,group.quaternion,group.scale);group.visible=show===true&&visible(tile)}
 outlines.root.updateMatrixWorld(true);
}

export function tilePath(from,to){req(CARDS.includes(from)&&CARDS.includes(to)&&from!==to,"Unknown dry badge transition");const a=centerPose(from,1),b=centerPose(to,1),lift=.018;return [a,[a[0],a[1]+lift,a[2]],[b[0],b[1]+lift,b[2]],b]}
export function firstHit(ray,g,extras=[],review=true){const hit=ray.intersectObjects([g.root,...extras],true).find(h=>visible(h.object));if(!hit)return null;const n=hit.object.userData.sourceNode??hit.object.name;return {node:hit.object.name,sourceNode:n,action:review&&n==="Offline_count_plate"?"next":null,point:hit.point.toArray(),distance:hit.distance}}
export function projectVisible(scene,camera,n,local,rect){scene.updateMatrixWorld(true);const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const q=o.localToWorld(new T.Vector3(...local)).project(camera);return [rect.x+(q.x+1)*rect.width/2,rect.y+(1-q.y)*rect.height/2,q.z]}
function plaque(n,text,w,h,fontPx=104){const c=document.createElement("canvas");c.width=768;c.height=184;const x=c.getContext("2d");x.fillStyle="#28231e";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#cfb990";x.lineWidth=5;x.strokeRect(4,4,c.width-8,c.height-8);x.font="bold "+fontPx+"px Arial";x.fillStyle="#f0dbb0";x.textAlign="center";x.textBaseline="middle";x.fillText(text,c.width/2,c.height/2,c.width-42);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name=n;return o}
export const rulerLayout=(n,width)=>({boardWidth:width*.31,height:width*.105,xFraction:-.30,yFraction:-.39});
export function placeRuler(r,camera,target,n,width,ratio){const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);const vh=width/Math.max(.25,ratio)/camera.zoom,l=rulerLayout(n,width),depth=target.clone().sub(camera.position).dot(dir);r.quaternion.copy(camera.quaternion);r.position.copy(target).addScaledVector(right,width/camera.zoom*l.xFraction).addScaledVector(up,vh*l.yFraction).addScaledVector(dir,.05-depth)}
function ruler(n,amount,width){const name="Authored_scale_"+n,g=new T.Group();g.name=name;const l=rulerLayout(n,width),h=l.height,w=l.boardWidth;const panel=new T.Mesh(new T.PlaneGeometry(w,h*1.3),new T.MeshBasicMaterial({color:0x28231e,toneMapped:false,side:T.DoubleSide}));panel.name=name+"_board";g.add(panel);const text=plaque(name+"_label",amount+" mm · scene",w*.96,h*.55,96);text.position.set(0,h*.28,.002);g.add(text);const add=(s,a,b,x,y)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,.0006),new T.MeshBasicMaterial({color:0xf0dbb0,toneMapped:false}));o.name=name+"_"+s;o.position.set(x,y,.0026);g.add(o)};const m=amount/1000;add("bar",m,h*.035,0,-h*.16);add("tickL",h*.022,h*.24,-m/2,-h*.16);add("tickR",h*.022,h*.24,m/2,-h*.16);return g}
const part=o=>({name:o.name,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),visible:visible(o),bounds:bounds(o)});
export function createRig(canvas,model,historical,onInput,onFault=()=>{},beforeDraw=()=>true,onSettled=()=>{}){
 const g=makeGeometry(model),h=makeGeometry(historical,true),src=sourceCheck(g,h),scene=new T.Scene(),outlines=createReviewOutlines(src);scene.add(g.root,h.root,outlines.root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const hemi=new T.HemisphereLight(0xf7ead0,0xb6a89a,2.25);scene.add(hemi);const sun=new T.DirectionalLight(0xfff5e3,2.8);sun.position.set(-2,3,2);scene.add(sun);const fill=new T.DirectionalLight(0xe7f0fa,1.5);fill.position.set(3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.raycast=noRay;scene.add(floor);const grid=new T.GridHelper(4,80,palette.dark.grid,palette.dark.grid);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.11;grid.raycast=noRay;scene.add(grid);
 const make=(n,t,w,h,p,f=104)=>{const o=plaque(n,t,w,h,f);o.position.fromArray(p);scene.add(o);return o};
 const title=make("Authored_source_title","COUNTESS 3 FL · SEALED SOURCE",.34,.044,[0,.295,.035]),boardLabel=make("Authored_board_title","DETACHED BADGE BOARD",.19,.032,[.254,.105,-.046],124),reference=make("Authored_unknown_title","REFERENCE ONLY · STATE UNKNOWN",.34,.044,[0,.295,.035]),donor=make("Authored_original_title","ORIGINAL DECORATIVE POSITIONS",.28,.036,[.254,.105,-.046]),archive=make("Authored_archive_title","ARCHIVED DORMANT EXTERIOR",.34,.044,[0,.295,.035]),display=make("Authored_display_title","INACTIVE DISPLAY · DOCUMENTARY",.205,.028,[0,.277,.04]),slot=make("Authored_slot_title","SEALED SLOT IMPRESSION",.18,.027,[.027,.235,.09]),rear=make("Authored_rear_title","PASSIVE REAR · NO CONTROLS",.28,.035,[0,.29,-.03]);
 const annotations=[title,boardLabel,reference,donor,archive,display,slot,rear],rulers=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,ruler(n,q.ruler,q.width)]));for(const r of Object.values(rulers))scene.add(r);
 const camera=new T.OrthographicCamera(-.38,.38,1,-1,.0002,14),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=6;
 let current=null,active="overview",width=.76,lost=false,visualFault=false,down=null,receipt=null,frames=[],suppressOrbit=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function projection(){const b=canvas.getBoundingClientRect(),ratio=Math.max(.25,b.width/b.height);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix()}
 function configure(n){active=n;const q=POSES[n];camera.position.fromArray(q.eye);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;suppressOrbit=true;try{orbit.update()}finally{suppressOrbit=false}projection()}
 function visibility(){const q=POSES[active],known=!!current,old=q.mode==="historical";g.root.visible=!old;h.root.visible=old;src.cabinet.visible=!old&&(!known||!["board","boardTop"].includes(active));src.board.visible=known&&(q.mode==="review"||q.mode==="donor");for(const a of annotations)a.visible=false;reference.visible=!known;archive.visible=old&&known;title.visible=known&&["overview","front","three"].includes(active);boardLabel.visible=known&&q.mode==="review"&&["overview","board","boardTop"].includes(active);donor.visible=known&&q.mode==="donor";display.visible=known&&active==="display";slot.visible=known&&active==="slot";rear.visible=known&&active==="rear";for(const [n,r] of Object.entries(rulers))r.visible=n===active}
 function decorate(){syncReviewOutlines(src,outlines,!!current&&POSES[active].mode==="review");for(const a of annotations)a.quaternion.copy(camera.quaternion);const b=canvas.getBoundingClientRect();placeRuler(rulers[active],camera,orbit.target,active,width,b.width/b.height)}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;decorate();return renderer.render(scene,camera)===true&&ready()}
 function requireDraw(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);projection();return render()}
 function canonical(s){current=s;if(!s&&active!=="overview")configure("overview");applyTiles(src,s,POSES[active].mode==="donor");visibility();scene.updateMatrixWorld(true);syncReviewOutlines(src,outlines,!!s&&POSES[active].mode==="review")}
 const frame=()=>Object.fromEntries(src.tiles.map((o,i)=>[IDS[i],part(o)]));
 function fail(s,error){motion.cancel();receipt=null;frames=[];try{canonical(s);requireDraw();onFault({recovered:true,error:error.message})}catch{visualFault=true;onFault({recovered:false,error:error.message})}}
 function setState(s,animate=true){const previous=current;motion.cancel();receipt=null;frames=[];if(!ready()){canonical(s);return false}try{
  const can=!!(animate&&previous&&s&&previous.card!==s.card);if(can&&POSES[active].mode!=="review")configure("board");canonical(s);if(!can){requireDraw();return true}
  const points=tilePath(previous.card,s.card),tile=src.tiles[1];tile.position.fromArray(points[0]);requireDraw();frames.push({phase:0,tiles:frame()});
  motion.startOrdered(3,260,(i,f)=>{tile.position.fromArray(points[i].map((v,j)=>v+(points[i+1][j]-v)*f));scene.updateMatrixWorld(true);requireDraw();if(f===1)frames.push({phase:i+1,tiles:frame()})},()=>{canonical(s);requireDraw();receipt={operation:"card",tile:"B",from:previous.card,to:s.card,path:points,units:"scene metres, authored detached geometric display",frames:frames.slice(),notPhysicalTiming:true,physicalClearance:false};queueMicrotask(()=>{if(!motion.busy&&current===s)onSettled()})},error=>fail(s,error));return !visualFault;
 }catch(error){if(s&&ready())fail(s,error);return false}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed source view");if(!current||motion.busy)return false;configure(n);canonical(current);return resize()===true}
 function theme(n){const a=palette[n]??palette.dark;scene.background=new T.Color(a.bg);floor.material.color.set(a.floor);grid.material.color.set(a.grid);render()}
 const ray=new T.Raycaster();canvas.addEventListener("pointerdown",e=>{if(e.isTrusted)down=[e.clientX,e.clientY]});canvas.addEventListener("pointerup",e=>{const a=down;down=null;if(!e.isTrusted||!a||Math.hypot(e.clientX-a[0],e.clientY-a[1])>5||!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const b=canvas.getBoundingClientRect();if(document.elementFromPoint(e.clientX,e.clientY)!==canvas)return;ray.setFromCamera(new T.Vector2((e.clientX-b.x)*2/b.width-1,1-(e.clientY-b.y)*2/b.height),camera);scene.updateMatrixWorld(true);const hit=firstHit(ray,g,[h.root,outlines.root,...annotations,...Object.values(rulers)],POSES[active].mode==="review");if(hit)onInput(hit)});
 orbit.addEventListener("change",()=>{if(!suppressOrbit)render()});new ResizeObserver(()=>resize()).observe(canvas);
 configure("overview");canonical(null);theme("dark");resize();
 function metrics(){scene.updateMatrixWorld(true);const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),b=canvas.getBoundingClientRect(),known=!!current,q=POSES[active];return {known,contextReady:ready(),sourceTriangles:5246,historicalTriangles:7227,sourceRoot:known?part(g.root):null,source:known?{cabinet:part(src.cabinet),board:part(src.board),plate:part(src.plate),tiles:frame(),cabinetBounds:src.cb,originalBoardBounds:src.bb}:null,historical:known?{body:part(h.root),translation:src.translation,sourceBounds:src.origArchive}:null,scaleVisible:known?{pose:active,amountMm:q.ruler,sceneLengthM:q.ruler/1000}:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[b.x,b.y,b.width,b.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,l=[0,0,0]){return current?projectVisible(scene,camera,n,l,canvas.getBoundingClientRect()):null}
 function withdraw(){motion.cancel();receipt=null;frames=[];canonical(null)}
 return Object.freeze({setState,pose,theme,metrics,project,withdraw,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;frames=[];canonical(current)},restore(){lost=false;visualFault=false;canonical(current);requireDraw();resize()}})
}
