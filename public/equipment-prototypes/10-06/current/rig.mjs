// Exact original P-1000 documentary model and separate closed dormant comparator.
import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";

export {T};
const decoder=new TextDecoder(),req=(v,m)=>{if(!v)throw Error(m)},noRay=()=>{};
export const ROOT="Original_P1000_metric_source",HISTORY="Original_P1000_Palace_dormant_closed_comparator";
const palette={dark:{bg:0x272522,floor:0x332e27,grid:0x88795c},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes,historical=false){const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB");const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===(historical?37:82)&&j.meshes.length===(historical?37:81)&&j.materials.length===(historical?21:10)&&!j.images&&!j.textures&&(historical?JSON.stringify(j.extensionsUsed)===JSON.stringify(["KHR_materials_unlit"]):!j.extensionsUsed),"Unexpected pinned P-1000 source");return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))}}
export function makeGeometry(bytes,historical=false,historicalTexture=null){const {json:j,binary}=parseGLB(bytes,historical),geos=new Map(),mats=new Map(),root=new T.Group();root.name=historical?HISTORY:ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected original accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const n={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(n,"Unexpected source attribute");g.setAttribute(n,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.metallicRoughnessTexture&&!m.normalTexture&&(!p.baseColorTexture||historical&&p.baseColorTexture.index===0&&p.baseColorTexture.texCoord===0),"Unexpected source texture");const shared={name:m.name??"",color:new T.Color(...f.slice(0,3)),opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};const unlit=!!m.extensions?.KHR_materials_unlit;const v=unlit?new T.MeshBasicMaterial({...shared,map:p.baseColorTexture?historicalTexture:null,toneMapped:false}):new T.MeshStandardMaterial({...shared,metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1});if(p.baseColorTexture){req(unlit,"Historical source texture material differs");v.userData.pinnedEmbeddedTexture=true}if(m.emissiveFactor){req(!unlit,"Unexpected unlit emissive");v.emissive.setRGB(...m.emissiveFactor);v.emissiveIntensity=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1;}mats.set(i,v);return v}
 const nodes=j.nodes.map((n,i)=>{const sourceName=historical?"Historical_"+i+"_"+(n.name??"original_unnamed"):n.name;req(sourceName,"Unexpected unnamed source node");const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=sourceName;a.name=sourceName+"_"+a.material.name;o.add(a)}o.name=sourceName;o.userData.sourceNode=sourceName;o.userData.originalNodeName=n.name??null;o.userData.sourceNodeIndex=i;if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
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


const near=(a,b,e=1e-7)=>Math.abs(a-b)<=e,vecNear=(a,b,e=1e-7)=>a.length===b.length&&a.every((v,i)=>near(v,b[i],e));
export const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return [b.min.toArray(),b.max.toArray()]};
export const dims=b=>b[1].map((v,i)=>v-b[0][i]);

export const COVER_OPEN=-1.35;
export const ROD_NAME="Authored_inert_solid_rod_P1000_INERT_GAUGE_01";
export const POSES=Object.freeze({
 overview:{eye:[.78,.60,.95],target:[0,.25,0],width:1.48,mode:"review",ruler:100,title:"P-1000 · DRY DOCUMENTARY"},
 front:{eye:[0,.35,1.10],target:[0,.23,0],width:1.48,mode:"review",ruler:100,title:"PASSIVE EXTERIOR"},
 gauge:{eye:[.18,.37,.34],target:[0,.167,.043],width:.29,mode:"review",ruler:25,title:"FICTIONAL DRY GAUGE"},
 rear:{eye:[.66,.55,-1.02],target:[0,.25,0],width:1.48,mode:"review",ruler:100,title:"PASSIVE REAR · NO WIRING"},
 fascia:{eye:[0,.17,.90],target:[0,.095,.165],width:.62,mode:"donor",ruler:25,title:"PASSIVE FASCIA · INACTIVE"},
 donor:{eye:[.78,.60,.95],target:[0,.25,0],width:1.48,mode:"donor",ruler:100,title:"ORIGINAL DIRECT CLOSED SOURCE"},
 archivedFront:{eye:[0,.35,1.10],target:[0,.23,0],width:1.48,mode:"historical",ruler:100,title:"DORMANT CLOSED SOURCE"},
 archivedThree:{eye:[.78,.60,.95],target:[0,.25,0],width:1.48,mode:"historical",ruler:100,title:"DORMANT ORIGINAL ASSEMBLY"}
});
export function sourceCheck(g,h){
 req(triangleCount(g.root)===13235&&triangleCount(h.root)===38671&&g.nodes.length===82&&h.nodes.length===37,"Original source mesh scope differs");
 const cover=g.get("Visual_cover_hinge"),handle=g.get("Cover_handle"),rail=g.get("Cover_front_rail"),bands=[g.get("Dry_band_left"),g.get("Dry_band_right")],floor=g.get("Cabinet_floor");
 req(cover.children.length===7&&handle.parent===cover&&rail.parent===cover&&cover.rotation.x===0&&bands.every(a=>a.parent===g.root),"Original visual cover/fictional band hierarchy differs");
 const directBounds=bounds(g.root),historicBounds=bounds(h.root),floorBounds=bounds(floor),bandBounds=bands.map(bounds);
 req(vecNear(dims(directBounds),[.5305,.297,.3725],.000002)&&vecNear(dims(floorBounds),[.530,.017,.360],.000002)&&vecNear(dims(historicBounds),[.530,.305,.36035],.000002)&&vecNear(cover.position.toArray(),[0,.277,-.162],.000001),"Original cabinet envelope differs");
 req(bandBounds.every((b,i)=>near(b[0][0],i===0?-.055:.041)&&near(b[1][0],i===0?-.041:.055)&&near(b[1][1],.1665)),"Original fictional band bounds differ");
 // Only a rigid origin alignment of the independent dormant closed model.
 const translation=[(directBounds[0][0]+directBounds[1][0]-historicBounds[0][0]-historicBounds[1][0])/2,-historicBounds[0][1],(directBounds[0][2]+directBounds[1][2]-historicBounds[0][2]-historicBounds[1][2])/2];
 h.root.position.fromArray(translation);h.root.updateMatrixWorld(true);req(vecNear(dims(bounds(h.root)),dims(historicBounds),1e-7),"Historical comparison not rigid");
 return {cover,handle,rail,bands,floor,directBounds,historicBounds,floorBounds,bandBounds,translation}
}
export function createRod(){const rod=new T.Mesh(new T.CylinderGeometry(1,1,1,32),new T.MeshStandardMaterial({color:0x4d9b91,roughness:.54,metalness:0}));rod.name=ROD_NAME;rod.rotation.z=Math.PI/2;rod.visible=false;return rod}
export function applyDryGeometry(src,rod,s,mode="review"){
 const active=mode==="review"&&!!s;src.cover.rotation.x=active&&s.settings.coverOpen?COVER_OPEN:0;
 rod.visible=!!(active&&s.settings.coverOpen&&s.checkRevision!==null);
 if(rod.visible){const c=s.settings,rad=c.diameterMm*.0005;rod.scale.set(rad,c.lengthMm*.001,rad);rod.position.set(c.centerMm*.001,.1707,.042);const ends=[c.centerMm-c.lengthMm/2,c.centerMm+c.lengthMm/2],overlap=[[-55,-41],[41,55]].map(([a,b])=>Math.max(0,Math.min(b,ends[1])-Math.max(a,ends[0])));rod.material.color.set(7-c.diameterMm>=0&&overlap.every(x=>x>=8)?0x4d9b91:0xdb814b)}
 src.cover.updateWorldMatrix(true,true);rod.updateWorldMatrix(true,true)
}
export function sourceAction(n,open){if(n==="Cover_handle"||n==="Cover_front_rail")return {type:"cover",p:null};if(open&&(n==="Dry_band_left"||n==="Dry_band_right"))return {type:"check",p:null};return null}
export function firstHit(ray,g,extras=[],review=true,open=false){const hit=ray.intersectObjects([g.root,...extras],true).find(z=>visible(z.object));if(!hit)return null;const n=hit.object.userData.sourceNode??hit.object.name;return {node:hit.object.name,sourceNode:hit.object.userData.originalNodeName??n,action:review&&hit.object.userData.sourceNode&&hit.object.parent!==null?sourceAction(n,open):null,point:hit.point.toArray(),distance:hit.distance}}
export function projectVisible(scene,camera,n,l=[0,0,0],r){const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const q=o.localToWorld(new T.Vector3(...l)).project(camera);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]}
function plaque(n,text,w,h,fontPx=118){const c=document.createElement("canvas");c.width=768;c.height=184;const x=c.getContext("2d");x.fillStyle="#28231e";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#cfb990";x.lineWidth=5;x.strokeRect(4,4,c.width-8,c.height-8);x.font="bold "+fontPx+"px Arial";x.fillStyle="#f0dbb0";x.textAlign="center";x.textBaseline="middle";x.fillText(text,c.width/2,c.height/2,c.width-42);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name=n;return o}
export const rulerLayout=(n,width)=>({boardWidth:width*.31,height:width*.105,xFraction:-.30,yFraction:-.39});
export function placeRuler(r,camera,target,n,width,ratio){const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);const vh=width/Math.max(.25,ratio)/camera.zoom,l=rulerLayout(n,width),depth=target.clone().sub(camera.position).dot(dir);r.quaternion.copy(camera.quaternion);r.position.copy(target).addScaledVector(right,width/camera.zoom*l.xFraction).addScaledVector(up,vh*l.yFraction).addScaledVector(dir,.05-depth)}
function ruler(n,amount,width){const name="Authored_scale_"+n,g=new T.Group();g.name=name;const l=rulerLayout(n,width),h=l.height,w=l.boardWidth;const panel=new T.Mesh(new T.PlaneGeometry(w,h*1.3),new T.MeshBasicMaterial({color:0x28231e,toneMapped:false,side:T.DoubleSide}));panel.name=name+"_board";g.add(panel);const text=plaque(name+"_label",amount+" mm · scene",w*.96,h*.55,116);text.position.set(0,h*.28,.002);g.add(text);const add=(s,a,b,x,y)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,.0006),new T.MeshBasicMaterial({color:0xf0dbb0,toneMapped:false}));o.name=name+"_"+s;o.position.set(x,y,.0026);g.add(o)};const m=amount/1000;add("bar",m,h*.035,0,-h*.16);add("tickL",h*.022,h*.24,-m/2,-h*.16);add("tickR",h*.022,h*.24,m/2,-h*.16);return g}
const part=o=>({name:o.name,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),visible:visible(o),bounds:bounds(o)});

// Reject untrusted canvas pointer events before the pinned vendor can capture
// or mutate tracking. The station-owned canvas gate is not a global filter.
export function installTrustedOrbitPointerGate(target){const reject=e=>{if(e.isTrusted!==true)e.stopImmediatePropagation()};for(const name of ["pointerdown","pointermove","pointerup","pointercancel"])target.addEventListener(name,reject,{capture:true});}
// The pinned OrbitControls constructor binds original callbacks. Document
// move/up are attached lazily on genuine down; cancel is already on canvas.
// Rebind only this instance, retain callback receiver/args and trusted lifecycle.
export function installOrbitNativeCallbackGate(instance,target){
 const down=instance._onPointerDown,move=instance._onPointerMove,up=instance._onPointerUp,tracked=instance._isTrackingPointer,doc=target.ownerDocument,types=new Map();
 if([down,move,up,tracked].some(fn=>typeof fn!=="function")||instance.domElement!==target||!doc||!Array.isArray(instance._pointers))throw Error("Pinned pointer callback binding unavailable");
 const native=e=>e?.isTrusted===true&&Number.isInteger(e.pointerId)&&e.pointerId>=0&&["mouse","pen","touch"].includes(e.pointerType)&&instance.domElement===target&&target.ownerDocument===doc;
 const isTracked=e=>Reflect.apply(tracked,instance,[e]),sameDocument=e=>e.target===target||e.target===doc||e.target?.ownerDocument===doc;
 const owned=e=>native(e)&&isTracked(e)&&types.get(e.pointerId)===e.pointerType&&((e.type==="pointercancel"&&e.currentTarget===target&&e.target===target)||((e.type==="pointermove"||e.type==="pointerup")&&e.currentTarget===doc&&sameDocument(e)));
 // The pinned vendor supports a single mouse/pen gesture or a set of touch
 // pointers; mixing them can leave a tracked ID without a touch position.
 // Decline only vendor adoption, not the native event or source gesture.
 const compatible=e=>instance._pointers.length===0||(e.pointerType==="touch"&&instance._pointers.every(id=>types.get(id)==="touch"));
 instance._onPointerDown=function(...args){const e=args[0];if(!native(e)||e.type!=="pointerdown"||e.target!==target||e.currentTarget!==target||isTracked(e)||!compatible(e))return;const result=Reflect.apply(down,this,args);if(isTracked(e))types.set(e.pointerId,e.pointerType);return result};
 instance._onPointerMove=function(...args){const e=args[0];if(!owned(e)||e.type!=="pointermove")return;return Reflect.apply(move,this,args)};
 instance._onPointerUp=function(...args){const e=args[0];if(!owned(e)||(e.type!=="pointerup"&&e.type!=="pointercancel"))return;try{return Reflect.apply(up,this,args)}finally{if(!isTracked(e))types.delete(e.pointerId)}};
 target.removeEventListener("pointerdown",down);target.addEventListener("pointerdown",instance._onPointerDown);target.removeEventListener("pointercancel",up);target.addEventListener("pointercancel",instance._onPointerUp);
}
// Real source gestures; no authority read until trusted exact ownership.
const pointerType=e=>e?.pointerType==="mouse"||e?.pointerType==="touch"||e?.pointerType==="pen";
const ownsPointer=(e,canvas)=>!!(e&&e.isTrusted===true&&e.currentTarget===canvas&&e.target===canvas&&e.isPrimary===true&&Number.isInteger(e.pointerId)&&pointerType(e));
const primaryPair=(e,canvas,buttons)=>ownsPointer(e,canvas)&&e.button===0&&e.buttons===buttons&&[e.clientX,e.clientY].every(Number.isFinite);
const rectValues=b=>[b.left,b.top,b.right,b.bottom,b.width,b.height];
function pointerRect(e,canvas,buttons,atPoint){
 if(!primaryPair(e,canvas,buttons))return null;
 const b=canvas.getBoundingClientRect();if(!rectValues(b).every(Number.isFinite)||b.width<1||b.height<1||e.clientX<b.left||e.clientX>=b.right||e.clientY<b.top||e.clientY>=b.bottom||atPoint(e.clientX,e.clientY)!==canvas)return null;return b;
}
export function sourceGestureStart(e,canvas,state,pose,atPoint){const b=state&&pointerRect(e,canvas,1,atPoint);return b?Object.freeze({pointer:e.pointerId,pointerType:e.pointerType,x:e.clientX,y:e.clientY,state,pose,rect:Object.freeze(rectValues(b))}):null}
export function sourceGestureEnd(e,down,canvas,state,pose,atPoint){if(!down||down.state!==state||down.pose!==pose||down.pointer!==e?.pointerId||down.pointerType!==e?.pointerType||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5)return null;const b=pointerRect(e,canvas,0,atPoint);return b&&rectValues(b).every((v,i)=>v===down.rect[i])?b:null}
const hitSemantic=h=>h===null?null:JSON.stringify([h.node,h.sourceNode,h.action]);
export function installSourceGestures(canvas,{state,pose,enabled,atPoint,stamp,hit,authority,onInput}){
 let down=null;
 const retire=()=>{down=null},observe=()=>{if(down&&down.stamp!==stamp())retire()},matching=e=>down&&ownsPointer(e,canvas)&&e.pointerId===down.pointer&&e.pointerType===down.pointerType;
 canvas.addEventListener("pointerdown",e=>{
  const a=sourceGestureStart(e,canvas,state(),pose(),atPoint);if(!a||!enabled())return;
  retire();if(authority(a.state)!==true||state()!==a.state||!enabled())return;
  const q=hit(e,canvas.getBoundingClientRect());down={...a,stamp:stamp(),semantic:hitSemantic(q)};
 });
 canvas.addEventListener("pointermove",e=>{
  if(!matching(e))return;
  if(e.buttons!==1||![e.clientX,e.clientY].every(Number.isFinite)||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5||atPoint(e.clientX,e.clientY)!==canvas){retire();return}
  observe();
 });
 const cancel=e=>{if(matching(e))retire()};canvas.addEventListener("pointercancel",cancel);canvas.addEventListener("lostpointercapture",cancel);
 canvas.addEventListener("pointerup",e=>{
  if(!matching(e)||!primaryPair(e,canvas,0))return;
  const a=down;retire();const b=sourceGestureEnd(e,a,canvas,state(),pose(),atPoint);if(!b||!enabled()||a.stamp!==stamp())return;
  const q=hit(e,b);if(hitSemantic(q)!==a.semantic||!q)return;
  if(authority(a.state)!==true||state()!==a.state||!enabled()||a.stamp!==stamp())return;onInput(q);
 });
 return Object.freeze({retire,observe});
}

export function placeTitle(o,camera,target,width,ratio){const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion),depth=target.clone().sub(camera.position).dot(dir);o.quaternion.copy(camera.quaternion);o.position.copy(target).addScaledVector(right,0).addScaledVector(up,width/Math.max(.25,ratio)/camera.zoom*.40).addScaledVector(dir,.05-depth)}

export function createRig(canvas,model,historical,onInput,onFault=()=>{},beforeDraw=()=>true,onSettled=()=>{}){
 const g=makeGeometry(model),h=makeGeometry(historical,true),src=sourceCheck(g,h),rod=createRod(),scene=new T.Scene();scene.add(g.root,h.root,rod);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 scene.add(new T.HemisphereLight(0xf7ead0,0xb6a89a,2.25));const sun=new T.DirectionalLight(0xfff5e3,2.8);sun.position.set(-2,3,2);scene.add(sun);const fill=new T.DirectionalLight(0xe7f0fa,1.5);fill.position.set(3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.raycast=noRay;scene.add(floor);const grid=new T.GridHelper(4,80,palette.dark.grid,palette.dark.grid);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.11;grid.raycast=noRay;scene.add(grid);
 const titles=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,plaque("Authored_title_"+n,q.title,q.width*.59,q.width*.065,118)])),rulers=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,ruler(n,q.ruler,q.width)])),unknown=plaque("Authored_unknown_title","REFERENCE ONLY · STATE UNKNOWN",POSES.overview.width*.57,POSES.overview.width*.065,118);for(const a of [...Object.values(titles),...Object.values(rulers),unknown])scene.add(a);
 const camera=new T.OrthographicCamera(-.74,.74,1,-1,.0002,14);installTrustedOrbitPointerGate(canvas);const orbit=new OrbitControls(camera,canvas);installOrbitNativeCallbackGate(orbit,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=6;
 let current=null,active="overview",width=1.48,lost=false,visualFault=false,gestures=null,receipt=null,frames=[],suppressOrbit=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function projection(){const b=canvas.getBoundingClientRect(),ratio=Math.max(.25,b.width/b.height);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix()}
 function configure(n){active=n;const q=POSES[n];camera.position.fromArray(q.eye);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;suppressOrbit=true;try{orbit.update()}finally{suppressOrbit=false}projection()}
 function visibility(){const q=POSES[active],known=!!current,old=q.mode==="historical";g.root.visible=!old;h.root.visible=old&&known;unknown.visible=!known;for(const [n,t] of Object.entries(titles))t.visible=known&&n===active;for(const [n,r] of Object.entries(rulers))r.visible=known&&n===active}
 function decorate(){const b=canvas.getBoundingClientRect(),ratio=b.width/b.height;placeTitle(current?titles[active]:unknown,camera,orbit.target,width,ratio);placeRuler(rulers[active],camera,orbit.target,active,width,ratio)}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;decorate();return renderer.render(scene,camera)===true&&ready()}
 function requireDraw(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){gestures?.observe();const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);projection();gestures?.observe();return render()}
 function canonical(s){current=s;if((!s&&active!=="overview")||(active==="gauge"&&!s?.settings.coverOpen))configure("overview");applyDryGeometry(src,rod,s,POSES[active].mode);visibility();scene.updateMatrixWorld(true)}
 const frame=()=>({cover:part(src.cover),handle:part(src.handle),rail:part(src.rail),bands:src.bands.map(part),rod:rod.visible?part(rod):{name:rod.name,uuid:rod.uuid,visible:false},angle:src.cover.rotation.x,rodScale:rod.visible?rod.scale.toArray():null});
 function fail(s,error){motion.cancel();receipt=null;frames=[];try{canonical(s);requireDraw();onFault({recovered:true,error:error.message})}catch{visualFault=true;onFault({recovered:false,error:error.message})}}
 function setState(s,animate=true,_diagnostic=null,operation=null){const previous=current;motion.cancel();receipt=null;frames=[];gestures?.retire();if(!ready()){canonical(s);return false}try{
  const coverMove=animate&&s&&previous&&operation?.type==="cover"&&previous.settings.coverOpen!==s.settings.coverOpen;
  if(coverMove&&(POSES[active].mode!=="review"||active==="gauge"))configure("overview");canonical(s);
  if(!coverMove){requireDraw();return true}
  const path=[previous.settings.coverOpen?COVER_OPEN:0,s.settings.coverOpen?COVER_OPEN:0];rod.visible=false;src.cover.rotation.x=path[0];scene.updateMatrixWorld(true);requireDraw();frames.push({phase:0,parts:frame()});
  motion.startOrdered(1,210,(i,f)=>{src.cover.rotation.x=path[0]+(path[1]-path[0])*f;scene.updateMatrixWorld(true);requireDraw();if(f===1)frames.push({phase:1,parts:frame()})},()=>{canonical(s);requireDraw();receipt={operation:"cover",path,frames:frames.slice(),notPhysicalTiming:true,physicalClearance:false,actualOperation:false,authoredVisualMotion:true};queueMicrotask(()=>{if(!motion.busy&&current===s)onSettled()})},err=>fail(s,err));return !visualFault;
 }catch(error){if(s&&ready())fail(s,error);return false}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed source view");if(!current||motion.busy||n==="gauge"&&!current.settings.coverOpen)return false;gestures?.retire();configure(n);canonical(current);return resize()===true}
 function theme(n){const a=palette[n]??palette.dark;scene.background=new T.Color(a.bg);floor.material.color.set(a.floor);grid.material.color.set(a.grid);render()}
 const ray=new T.Raycaster(),atPoint=(x,y)=>document.elementFromPoint(x,y),cameraStamp=()=>JSON.stringify([rectValues(canvas.getBoundingClientRect()),canvas.clientWidth,canvas.clientHeight,canvas.width,canvas.height,camera.position.toArray(),camera.quaternion.toArray(),camera.zoom,orbit.target.toArray(),width,camera.projectionMatrix.elements]);
 gestures=installSourceGestures(canvas,{state:()=>current,pose:()=>active,enabled:()=>!!current&&!motion.busy&&ready(),atPoint,stamp:cameraStamp,authority:beforeDraw,onInput,hit(e,b){ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);scene.updateMatrixWorld(true);return firstHit(ray,g,[h.root,rod,...Object.values(titles),...Object.values(rulers),unknown],POSES[active].mode==="review",current.settings.coverOpen)}});
 orbit.addEventListener("change",()=>{if(!suppressOrbit){gestures.observe();render()}});new ResizeObserver(()=>resize()).observe(canvas);
 configure("overview");canonical(null);theme("dark");resize();
 function metrics(){scene.updateMatrixWorld(true);const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),b=canvas.getBoundingClientRect(),known=!!current,q=POSES[active];return {known,contextReady:ready(),sourceTriangles:13235,historicalTriangles:38671,sourceRoot:known?part(g.root):null,source:known?{directBounds:src.directBounds,floorBounds:src.floorBounds,bandBounds:src.bandBounds,groups:frame()}:null,historical:known?{body:part(h.root),translation:src.translation,sourceBounds:src.historicBounds}:null,scaleVisible:known?{pose:active,amountMm:q.ruler,sceneLengthM:q.ruler/1000}:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[b.x,b.y,b.width,b.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,l=[0,0,0]){return current?projectVisible(scene,camera,n,l,canvas.getBoundingClientRect()):null}
 function withdraw(){gestures?.retire();motion.cancel();receipt=null;frames=[];canonical(null)}
 return Object.freeze({setState,pose,theme,metrics,project,withdraw,get receipt(){return receipt?structuredClone(receipt):null},get frames(){return structuredClone(frames)},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;gestures?.retire();motion.cancel();receipt=null;frames=[];canonical(current)},restore(){lost=false;visualFault=false;canonical(current);requireDraw();resize()}})
}
