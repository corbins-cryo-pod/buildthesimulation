// Original unbuilt fixture and separate dormant comparator; no active hardware.
import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {renderPaperTexture} from "./diagram.mjs";

export {T};
const decoder=new TextDecoder(),req=(v,m)=>{if(!v)throw Error(m)},noRay=()=>{};
export const ROOT="Original_MICROLED_CONCEPT_metric_source",HISTORY="Original_MICROLED_CONCEPT_Palace_dormant_comparator";
const palette={dark:{bg:0x272522,floor:0x332e27,grid:0x88795c},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes,historical=false){const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB");const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===(historical?10:34)&&j.meshes.length===(historical?10:32)&&j.materials.length===8&&(!j.images&&!j.textures)&&!j.extensionsUsed,"Unexpected pinned concept source");return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))}}
export function makeGeometry(bytes,historical=false,historicalTexture=null){const {json:j,binary}=parseGLB(bytes,historical),geos=new Map(),mats=new Map(),root=new T.Group();root.name=historical?HISTORY:ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected original accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const n={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(n,"Unexpected source attribute");g.setAttribute(n,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.metallicRoughnessTexture&&!m.normalTexture&&(!p.baseColorTexture||historical&&p.baseColorTexture.index===0&&p.baseColorTexture.texCoord===0),"Unexpected source texture");const shared={name:m.name??"",color:new T.Color(...f.slice(0,3)),opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};const unlit=!!m.extensions?.KHR_materials_unlit;const v=unlit?new T.MeshBasicMaterial({...shared,map:p.baseColorTexture?historicalTexture:null,toneMapped:false}):new T.MeshStandardMaterial({...shared,flatShading:false,metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1});if(p.baseColorTexture){req(unlit,"Historical source texture material differs");v.userData.pinnedEmbeddedTexture=true}if(m.emissiveFactor){req(!unlit,"Unexpected unlit emissive");v.emissive.setRGB(...m.emissiveFactor);v.emissiveIntensity=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1;}mats.set(i,v);return v}
 const nodes=j.nodes.map((n,i)=>{const sourceName=historical?"Historical_"+i+"_"+(n.name??"original_unnamed"):n.name;req(sourceName,"Unexpected unnamed source node");const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=sourceName;a.name=sourceName+"_"+a.material.name;o.add(a)}o.name=sourceName;o.userData.sourceNode=sourceName;o.userData.originalNodeName=n.name??null;o.userData.sourceNodeIndex=i;if(n.matrix){if(historical){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false;/* Descriptive TRS only; never recompose the original authored matrix. */o.matrix.decompose(o.position,o.quaternion,o.scale)}else new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale)}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
 for(let i=0;i<nodes.length;i++)for(const c of j.nodes[i].children||[])nodes[i].add(nodes[c]);for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);const get=n=>{const o=root.getObjectByName(n);req(o,"Missing source part "+n);return o};return {root,get,nodes,json:j}}
export function triangleCount(root){let n=0;root.traverse(o=>{if(o.isMesh&&o.userData.sourceNode)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return n}
export const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
export function installFinalRenderGuard(renderer,permit){const attached=renderer.render.bind(renderer);let active=false;renderer.render=function(...args){if(active)return false;active=true;try{if(permit()!==true)return false;attached(...args);return true}finally{active=false}}}
const near=(a,b,e=1e-7)=>Math.abs(a-b)<=e,vecNear=(a,b,e=1e-7)=>a.length===b.length&&a.every((v,i)=>near(v,b[i],e));
export const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return [b.min.toArray(),b.max.toArray()]};
export const dims=b=>b[1].map((v,i)=>v-b[0][i]);

export function projectVisible(scene,camera,n,l=[0,0,0],r){const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const q=o.localToWorld(new T.Vector3(...l)).project(camera);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]}
function plaque(n,text,w,h,fontPx=118){const c=document.createElement("canvas");c.width=768;c.height=184;const x=c.getContext("2d");x.fillStyle="#28231e";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#cfb990";x.lineWidth=5;x.strokeRect(4,4,c.width-8,c.height-8);x.font="bold "+fontPx+"px Arial";x.fillStyle="#f0dbb0";x.textAlign="center";x.textBaseline="middle";x.fillText(text,c.width/2,c.height/2,c.width-42);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name=n;return o}
export const rulerLayout=(n,width)=>({boardWidth:width*.31,height:width*.105,xFraction:-.30,yFraction:-.39});
export function placeRuler(r,camera,target,n,width,ratio){const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);const vh=width/Math.max(.25,ratio)/camera.zoom,l=rulerLayout(n,width),depth=target.clone().sub(camera.position).dot(dir);r.quaternion.copy(camera.quaternion);r.position.copy(target).addScaledVector(right,width/camera.zoom*l.xFraction).addScaledVector(up,vh*l.yFraction).addScaledVector(dir,.05-depth)}
function ruler(n,amount,width){const name="Authored_scale_"+n,g=new T.Group();g.name=name;const l=rulerLayout(n,width),h=l.height,w=l.boardWidth;const panel=new T.Mesh(new T.PlaneGeometry(w,h*1.3),new T.MeshBasicMaterial({color:0x28231e,toneMapped:false,side:T.DoubleSide}));panel.name=name+"_board";g.add(panel);const text=plaque(name+"_label",amount+" mm · scene",w*.96,h*.55,116);text.position.set(0,h*.28,.002);g.add(text);const add=(s,a,b,x,y)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,.0006),new T.MeshBasicMaterial({color:0xf0dbb0,toneMapped:false}));o.name=name+"_"+s;o.position.set(x,y,.0026);g.add(o)};const m=amount/1000;add("bar",m,h*.035,0,-h*.16);add("tickL",h*.022,h*.24,-m/2,-h*.16);add("tickR",h*.022,h*.24,m/2,-h*.16);return g}
const part=o=>({name:o.name,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),visible:visible(o),bounds:bounds(o)});

// Reject untrusted canvas pointer events before the pinned vendor can capture
// or mutate tracking. The station-owned canvas gate is not a global filter.
export function installTrustedOrbitPointerGate(target){const reject=e=>{if(e.isTrusted!==true)e.stopImmediatePropagation()};for(const name of ["pointerdown","pointermove","pointerup","pointercancel","wheel"])target.addEventListener(name,reject,{capture:true});}
// The pinned OrbitControls constructor binds original callbacks. Document
// move/up are attached lazily on genuine down; cancel is already on canvas.
// Rebind only this instance, retain callback receiver/args and trusted lifecycle.
export function installOrbitNativeCallbackGate(instance,target,onUnheld=()=>{}){
 const down=instance._onPointerDown,move=instance._onPointerMove,up=instance._onPointerUp,tracked=instance._isTrackingPointer,remove=instance._removePointer,doc=target.ownerDocument,types=new Map();
 if([down,move,up,tracked,remove].some(fn=>typeof fn!=="function")||instance.domElement!==target||!doc||!Array.isArray(instance._pointers))throw Error("Pinned pointer callback binding unavailable");
 const native=e=>e?.isTrusted===true&&Number.isInteger(e.pointerId)&&e.pointerId>=0&&["mouse","pen","touch"].includes(e.pointerType)&&instance.domElement===target&&target.ownerDocument===doc;
 const isTracked=e=>Reflect.apply(tracked,instance,[e]),sameDocument=e=>e.target===target||e.target===doc||e.target?.ownerDocument===doc;
 const owned=e=>native(e)&&isTracked(e)&&types.get(e.pointerId)===e.pointerType&&((e.type==="pointercancel"&&e.currentTarget===target&&e.target===target)||((e.type==="pointermove"||e.type==="pointerup")&&e.currentTarget===doc&&sameDocument(e)));
 // The pinned vendor supports a single mouse/pen gesture or a set of touch
 // pointers; mixing them can leave a tracked ID without a touch position.
 // Decline only vendor adoption, not the native event or source gesture.
 const compatible=e=>instance._pointers.length===0||(e.pointerType==="touch"&&instance._pointers.every(id=>types.get(id)==="touch"));
 instance._onPointerDown=function(...args){const e=args[0];if(!native(e)||e.type!=="pointerdown"||e.target!==target||e.currentTarget!==target||isTracked(e)||!compatible(e))return;const result=Reflect.apply(down,this,args);if(isTracked(e))types.set(e.pointerId,e.pointerType);return result};
 instance._onPointerMove=function(...args){const e=args[0];if(!owned(e)||e.type!=="pointermove")return;
  // r182's mouse/pen move callback does not check buttons. A genuine owned
  // unheld mouse/pen retires its source gesture and pinned vendor bookkeeping.
  // Touch buttons=0 is genuine movement, not an unheld mouse.
  if(e.pointerType!=="touch"&&e.buttons===0){
   onUnheld(e);Reflect.apply(remove,instance,[e]);types.delete(e.pointerId);
   try{if(target.hasPointerCapture(e.pointerId)){try{target.releasePointerCapture(e.pointerId)}catch(error){if(error?.name!=="NotFoundError")throw error}}}
   finally{doc.removeEventListener("pointermove",instance._onPointerMove);doc.removeEventListener("pointerup",instance._onPointerUp);try{instance.dispatchEvent({type:"end"})}finally{instance.state=-1/* pinned r182 NONE */}}
   return
  }
  // A genuine same-owner mouse/pen button chord may arrive only on the
  // document move path. Retire its pending source gesture before vendor
  // camera handling, without changing that vendor behavior or touch input.
  if(e.pointerType!=="touch"&&e.buttons!==1)onUnheld(e);
  return Reflect.apply(move,this,args)};
 instance._onPointerUp=function(...args){const e=args[0];if(!owned(e)||(e.type!=="pointerup"&&e.type!=="pointercancel"))return;try{return Reflect.apply(up,this,args)}finally{if(!isTracked(e))types.delete(e.pointerId)}};
 target.removeEventListener("pointerdown",down);target.addEventListener("pointerdown",instance._onPointerDown);target.removeEventListener("pointercancel",up);target.addEventListener("pointercancel",instance._onPointerUp);
}
// Exact instance-local root Control interceptors; never suppress unrelated keys.
export function installOrbitControlKeyGate(instance,target){
 const root=target.getRootNode(),down=instance._interceptControlDown,up=instance._interceptControlUp,disconnect=instance.disconnect;
 if(!root||instance.domElement!==target||[down,up,disconnect].some(fn=>typeof fn!=="function"))throw Error("Pinned Control callback binding unavailable");
 const options={passive:true,capture:true},native=e=>e?.isTrusted===true&&e.key==="Control"&&e.currentTarget===root&&target.getRootNode()===root&&(e.target===root||e.target?.getRootNode?.()===root);
 instance._interceptControlDown=function(...args){const e=args[0];if(e?.type!=="keydown"||!native(e))return;return Reflect.apply(down,this,args)};
 instance._interceptControlUp=function(...args){const e=args[0];if(e?.type!=="keyup"||!native(e))return;return Reflect.apply(up,this,args)};
 root.removeEventListener("keydown",down,{capture:true});root.addEventListener("keydown",instance._interceptControlDown,options);
 instance.disconnect=function(...args){try{return Reflect.apply(disconnect,this,args)}finally{root.removeEventListener("keydown",instance._interceptControlDown,{capture:true});root.removeEventListener("keyup",instance._interceptControlUp,{capture:true});instance._controlActive=false}}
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
const hitSemantic=h=>h===null?null:JSON.stringify([h.node,h.sourceNode,h.uuid,h.action]);
// Incidental sub-threshold genuine orbit motion may retain the same nearest
// source identity. Only effective layout/projection changes retire here; an
// explicit view reset retires separately even if its resulting pose is equal.
export const effectiveLayoutStamp=(canvas,camera,width)=>JSON.stringify([rectValues(canvas.getBoundingClientRect()),canvas.clientWidth,canvas.clientHeight,canvas.width,canvas.height,camera.zoom,width,camera.projectionMatrix.elements]);
export function installSourceGestures(canvas,{state,pose,enabled,atPoint,stamp,hit,authority,onInput}){
 let down=null;
 const retire=()=>{down=null},observe=()=>{if(down&&down.stamp!==stamp())retire()},matching=e=>down&&ownsPointer(e,canvas)&&e.pointerId===down.pointer&&e.pointerType===down.pointerType;
 canvas.addEventListener("pointerdown",e=>{
  const a=sourceGestureStart(e,canvas,state(),pose(),atPoint);if(!a||!enabled()||down&&!matching(e))return;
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
 return Object.freeze({retire,observe,retireOwned(e){if(down&&e?.isTrusted===true&&e.pointerId===down.pointer&&e.pointerType===down.pointerType)retire()}});
}

export function placeTitle(o,camera,target,width,ratio){const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion),depth=target.clone().sub(camera.position).dot(dir);o.quaternion.copy(camera.quaternion);o.position.copy(target).addScaledVector(right,0).addScaledVector(up,width/Math.max(.25,ratio)/camera.zoom*.40).addScaledVector(dir,.05-depth)}


export const POSES=Object.freeze({
 overview:{eye:[.60,.36,.78],target:[.134,.083,0],width:.76,mode:"review",ruler:100,title:"UNBUILT CONCEPT · PAPER CARD"},
 front:{eye:[.134,.21,.85],target:[.134,.083,0],width:.76,mode:"review",ruler:100,title:"PASSIVE ORIGINAL EXTERIOR"},
 shell:{eye:[-.29,.20,.43],target:[0,.057,0],width:.40,mode:"review",ruler:50,title:"SEALED · NO WORKING PARTS"},
 display:{eye:[.287,.12,.58],target:[.287,.085,.01],width:.42,mode:"review",ruler:50,title:"DETACHED PAPER DISPLAY"},
 badge:{eye:[.305,.20,.48],target:[.287,.029,.055],width:.22,mode:"review",ruler:25,title:"PAPER CARD SELECTION"},
 plan:{eye:[.134,.85,.0001],target:[.134,.055,0],width:.76,mode:"review",ruler:100,title:"SOURCE PLAN · UNBUILT"},
 donorCommon:{eye:[.60,.36,.78],target:[.134,.083,0],width:.76,mode:"donor",ruler:100,title:"DIRECT ORIGINAL · COMMON SCALE"},
 historyCommon:{eye:[.60,.36,.78],target:[.134,.083,0],width:.76,mode:"historical",ruler:100,title:"DORMANT SHELL · COMMON SCALE"},
 donorFront:{eye:[.134,.083,.85],target:[.134,.083,0],width:.76,mode:"donor",ruler:100,title:"DIRECT ORIGINAL · COMMON FRONT"},
 historyFront:{eye:[.134,.083,.85],target:[.134,.083,0],width:.76,mode:"historical",ruler:100,title:"DORMANT SHELL · COMMON FRONT"}
});
export const DISPLAY=Object.freeze({widthM:.168,heightM:.111,center:[.28700000047683716,.10700000077486038,-.0005000000237487257]});
export function sourceCheck(g,h){
 req(triangleCount(g.root)===1008&&triangleCount(h.root)===4933&&g.nodes.length===34&&h.nodes.length===10,"Original source mesh scope differs");
 const fixture=g.get("proposed_fixture_anchor"),base=g.get("nominal_baseplate"),bridge=g.get("fixed_upper_bridge_shroud"),cover=g.get("sealed_central_cover"),screen=g.get("detached_display_glass"),anchor=g.get("circuit_card_display_anchor"),badge=g.get("detached_card_select_badge"),historicBase=h.get("Historical_4_Nominal_original_240×180_concept_base_envelope_only");
 req(fixture.children.length===27&&base.parent===fixture&&bridge.parent===fixture&&cover.parent===fixture&&anchor.parent===g.root&&badge.parent===g.root&&screen.parent===g.root&&g.nodes[32]===anchor&&g.nodes[33]===badge&&h.nodes[4]===historicBase,"Original source hierarchy differs");
 const directBounds=bounds(g.root),fixtureBounds=bounds(fixture),historicBounds=bounds(h.root),baseBounds=bounds(base),screenBounds=bounds(screen),badgeBounds=bounds(badge),translation=[.126,-.928,.705];h.root.position.fromArray(translation);h.root.updateMatrixWorld(true);
 req(vecNear(dims(fixtureBounds),[.24,.115,.18])&&vecNear(dims(directBounds),[.508,.1685,.18])&&vecNear(dims(screenBounds),[.168,.111,.002])&&vecNear(dims(badgeBounds),[.066,.014,.028])&&vecNear(anchor.position.toArray(),DISPLAY.center)&&anchor.position.z>screenBounds[1][2]&&vecNear(dims(bounds(h.root)),dims(historicBounds)),"Original nominal concept or separate old datum differs");
 return {fixture,base,bridge,cover,screen,anchor,badge,historicBase,directBounds,fixtureBounds,historicBounds,baseBounds,screenBounds,badgeBounds,translation}
}
export function sourceAction(n){return n==="detached_card_select_badge"?{type:"cycle",p:null}:null}
export function firstHit(ray,g,extras=[],review=true){const hit=ray.intersectObjects([g.root,...extras],true).find(z=>visible(z.object));if(!hit)return null;const n=hit.object.userData.sourceNode??hit.object.name;return {node:hit.object.name,sourceNode:hit.object.userData.originalNodeName??n,uuid:hit.object.uuid,action:review&&hit.object.userData.sourceNode?sourceAction(n):null,point:hit.point.toArray(),distance:hit.distance}}
export function createRig(canvas,model,historical,onInput,onFault=()=>{},beforeDraw=()=>true){
 const g=makeGeometry(model),h=makeGeometry(historical,true),src=sourceCheck(g,h),scene=new T.Scene();scene.add(g.root,h.root);
 const paper=document.createElement("canvas"),texture=new T.CanvasTexture(paper);texture.colorSpace=T.SRGBColorSpace;
 const monitor=new T.Mesh(new T.PlaneGeometry(DISPLAY.widthM,DISPLAY.heightM),new T.MeshBasicMaterial({map:texture,toneMapped:false}));monitor.name="Authored_detached_paper_texture";src.anchor.add(monitor);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 scene.add(new T.HemisphereLight(0xf7ead0,0xb6a89a,2.65));const sun=new T.DirectionalLight(0xfff5e3,3.0);sun.position.set(-2,3,2);scene.add(sun);const fill=new T.DirectionalLight(0xe7f0fa,1.8);fill.position.set(3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.001;floor.raycast=noRay;scene.add(floor);const grid=new T.GridHelper(2,80,palette.dark.grid,palette.dark.grid);grid.position.y=-.0008;grid.material.transparent=true;grid.material.opacity=.10;grid.raycast=noRay;scene.add(grid);
 const titles=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,plaque("Authored_title_"+n,q.title,q.width*.59,q.width*.065,118)])),rulers=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,ruler(n,q.ruler,q.width)])),unknown=plaque("Authored_unknown_title","REFERENCE ONLY · STATE UNKNOWN",POSES.overview.width*.57,POSES.overview.width*.065,118);for(const a of [...Object.values(titles),...Object.values(rulers),unknown])scene.add(a);
 let gestures=null;const camera=new T.OrthographicCamera(-.24,.24,1,-1,.0002,14);installTrustedOrbitPointerGate(canvas);const orbit=new OrbitControls(camera,canvas);installOrbitNativeCallbackGate(orbit,canvas,e=>gestures?.retireOwned(e));installOrbitControlKeyGate(orbit,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=6;
 let current=null,active="overview",width=.76,lost=false,visualFault=false,suppressOrbit=false,themeName="dark";
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost();
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function projection(){const b=canvas.getBoundingClientRect(),ratio=Math.max(.25,b.width/b.height);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix()}
 function configure(n){active=n;const q=POSES[n];camera.position.fromArray(q.eye);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;suppressOrbit=true;try{orbit.update()}finally{suppressOrbit=false}projection()}
 function visibility(){const q=POSES[active],known=!!current,old=q.mode==="historical";g.root.visible=!old;h.root.visible=old&&known;monitor.visible=known&&q.mode==="review";unknown.visible=!known;for(const [n,t] of Object.entries(titles))t.visible=known&&n===active;for(const [n,r] of Object.entries(rulers))r.visible=known&&n===active}
 function decorate(){const b=canvas.getBoundingClientRect(),ratio=b.width/b.height;placeTitle(current?titles[active]:unknown,camera,orbit.target,width,ratio);placeRuler(rulers[active],camera,orbit.target,active,width,ratio)}
 function updatePaper(){renderPaperTexture(paper,current,themeName);texture.needsUpdate=true}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;decorate();return renderer.render(scene,camera)===true&&ready()}
 function resize(){gestures?.observe();const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);projection();gestures?.observe();return render()}
 function canonical(s){current=s;if((!s&&active!=="overview"))configure("overview");visibility();updatePaper();scene.updateMatrixWorld(true)}
 function setState(s){gestures?.retire();try{canonical(s);return render()}catch(error){visualFault=true;onFault({recovered:false,error:error.message});return false}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed source view");if(!current)return false;gestures?.retire();configure(n);canonical(current);return resize()===true}
 function theme(n){if(beforeDraw(current)!==true)return;themeName=n;const a=palette[n]??palette.dark;scene.background=new T.Color(a.bg);floor.material.color.set(a.floor);grid.material.color.set(a.grid);updatePaper();render()}
 const ray=new T.Raycaster(),atPoint=(x,y)=>document.elementFromPoint(x,y),layoutStamp=()=>effectiveLayoutStamp(canvas,camera,width);
 gestures=installSourceGestures(canvas,{state:()=>current,pose:()=>active,enabled:()=>!!current&&ready(),atPoint,stamp:layoutStamp,authority:beforeDraw,onInput,hit(e,b){ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);scene.updateMatrixWorld(true);return firstHit(ray,g,[h.root,...Object.values(titles),...Object.values(rulers),unknown],POSES[active].mode==="review")}});
 orbit.addEventListener("change",()=>{if(!suppressOrbit){gestures.observe();render()}});new ResizeObserver(()=>resize()).observe(canvas);
 configure("overview");canonical(null);theme("dark");resize();
 function metrics(){scene.updateMatrixWorld(true);const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),b=canvas.getBoundingClientRect(),known=!!current,q=POSES[active];return {known,contextReady:ready(),sourceTriangles:1008,historicalTriangles:4933,sourceRoot:known?part(g.root):null,source:known?{directBounds:src.directBounds,fixtureBounds:src.fixtureBounds,baseBounds:src.baseBounds,screenBounds:src.screenBounds,badgeBounds:src.badgeBounds,groups:Object.fromEntries(["fixture","base","bridge","cover","screen","anchor","badge"].map(n=>[n,part(src[n])])),paper:part(monitor)}:null,historical:known?{body:part(h.root),base:part(src.historicBase),translation:src.translation,sourceBounds:src.historicBounds}:null,scaleVisible:known?{pose:active,amountMm:q.ruler,sceneLengthM:q.ruler/1000}:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[b.x,b.y,b.width,b.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,l=[0,0,0]){return current&&ready()?projectVisible(scene,camera,n,l,canvas.getBoundingClientRect()):null}
 function withdraw(){gestures?.retire();canonical(null)}
 return Object.freeze({setState,pose,theme,metrics,project,withdraw,get busy(){return false},get contextReady(){return ready()},lose(){lost=true;gestures?.retire();canonical(current)},restore(){lost=false;visualFault=false;canonical(current);if(!render())throw Error("Rendering context unavailable");resize()}})
}
