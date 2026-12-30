// Original direct four-FlexChannel source and immutable separate dormant Palace mesh.
import * as T from "../../../vendor/three/three.module.js";
import {OrbitControls} from "../../../vendor/three/OrbitControls.js";
import {PROBE,DIALS} from "./state.mjs";
import {renderScopeCanvas} from "./plot.mjs";
export {T};
const decoder=new TextDecoder(),req=(v,m)=>{if(!v)throw Error(m)},noRay=()=>{};
export const ROOT="Original_MSO64B_metric_source",HISTORY="Original_MSO64B_Palace_dormant_comparator",PROBE_GROUP="Authored_same_source_probe_group";
const palette={dark:{bg:0x272522,floor:0x332e27,grid:0x88795c},light:{bg:0xe9dfcd,floor:0xded1b9,grid:0x8e806b}};
export function parseGLB(bytes,historical=false){const v=new DataView(bytes);req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"Invalid pinned GLB");const n=v.getUint32(12,true);req(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(24+n,true)===0x004e4942,"Unsupported source GLB");const j=JSON.parse(decoder.decode(new Uint8Array(bytes,20,n)));req(j.nodes.length===(historical?239:185)&&j.meshes.length===(historical?239:185)&&j.materials.length===(historical?17:12)&&(!historical?!j.images&&!j.extensionsUsed:j.images?.length===1&&j.images[0].mimeType==="image/png"&&j.textures?.length===1&&j.extensionsUsed?.length===2&&j.extensionsUsed.includes("KHR_materials_emissive_strength")&&j.extensionsUsed.includes("KHR_materials_unlit")),"Unexpected original MSO64B source");return {json:j,binary:bytes.slice(28+n,28+n+v.getUint32(20+n,true))}}
export function makeGeometry(bytes,historical=false,historicalTexture=null){const {json:j,binary}=parseGLB(bytes,historical),geos=new Map(),mats=new Map(),root=new T.Group();root.name=historical?HISTORY:ROOT;
 function accessor(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];req(Type&&n&&!a.sparse&&!a.normalized&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n),"Unexpected original accessor");return new T.BufferAttribute(new Type(binary,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
 function geo(p){if(geos.has(p))return geos.get(p);req(p.mode===undefined||p.mode===4,"Unexpected source primitive");const g=new T.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const n={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv"}[k];req(n,"Unexpected source attribute");g.setAttribute(n,accessor(v))}if(p.indices!==undefined)g.setIndex(accessor(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geos.set(p,g);return g}
 function mat(i){if(mats.has(i))return mats.get(i);const m=j.materials[i],p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];req(!p.metallicRoughnessTexture&&!m.normalTexture&&(!p.baseColorTexture||historical&&p.baseColorTexture.index===0&&p.baseColorTexture.texCoord===0),"Unexpected source texture");const shared={name:m.name??"",color:new T.Color(...f.slice(0,3)),opacity:f[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};const unlit=!!m.extensions?.KHR_materials_unlit;const v=unlit?new T.MeshBasicMaterial({...shared,map:p.baseColorTexture?historicalTexture:null,toneMapped:false}):new T.MeshStandardMaterial({...shared,metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1});if(p.baseColorTexture){req(unlit,"Historical source texture material differs");v.userData.pinnedEmbeddedTexture=true}if(m.emissiveFactor){req(!unlit,"Unexpected unlit emissive");v.emissive.setRGB(...m.emissiveFactor);v.emissiveIntensity=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1;}mats.set(i,v);return v}
 const nodes=j.nodes.map((n,i)=>{const sourceName=n.name??(historical&&i===238?"Historical_original_unnamed_node_238":null);req(sourceName,"Unexpected unnamed source node");const p=n.mesh===undefined?[]:j.meshes[n.mesh].primitives;let o=p.length===1?new T.Mesh(geo(p[0]),mat(p[0].material)):new T.Group();if(p.length>1)for(const v of p){const a=new T.Mesh(geo(v),mat(v.material));a.userData.sourceNode=sourceName;a.name=sourceName+"_"+a.material.name;o.add(a)}o.name=sourceName;o.userData.sourceNode=sourceName;o.userData.originalNodeName=n.name??null;o.userData.sourceNodeIndex=i;if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}return o});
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


export function historicalImageBytes(bytes){const {json:j,binary}=parseGLB(bytes,true);const im=j.images[0],v=j.bufferViews[im.bufferView],sam=j.samplers[j.textures[0].sampler];req(im.mimeType==="image/png"&&j.textures[0].source===0&&sam.magFilter===9729&&sam.minFilter===9987&&sam.wrapS===33071&&sam.wrapT===33071,"Historical embedded reference sampler differs");return new Uint8Array(binary,v.byteOffset||0,v.byteLength).slice()}
export async function loadHistoricalTexture(bytes){const image=await createImageBitmap(new Blob([historicalImageBytes(bytes)],{type:"image/png"}));req(image.width>0&&image.height>0,"Historical embedded reference unavailable");const texture=new T.Texture(image);texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;return texture}
const near=(a,b,e=1e-7)=>Math.abs(a-b)<=e,vecNear=(a,b,e=1e-7)=>a.length===b.length&&a.every((v,i)=>near(v,b[i],e));
export const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return [b.min.toArray(),b.max.toArray()]};
export const dims=b=>b[1].map((v,i)=>v-b[0][i]);
export const PARK=Object.freeze([.13,0,.09]),KEY_DEPTH=.0015;
export const POSES=Object.freeze({
 overview:{eye:[.67,.58,.84],target:[0,.185,.087],width:.90,mode:"review",ruler:100},
 front:{eye:[0,.185,.90],target:[0,.185,.087],width:.75,mode:"review",ruler:100},
 three:{eye:[-.60,.40,.76],target:[0,.185,.087],width:.84,mode:"review",ruler:100},
 rear:{eye:[.34,.42,-.80],target:[0,.185,0],width:.88,mode:"review",ruler:100},
 display:{eye:[-.036,.174,.70],target:[-.036,.174,.0935],width:.44,mode:"review",ruler:50},
 controls:{eye:[.178,.185,.64],target:[.178,.185,.100],width:.30,mode:"review",ruler:50},
 port:{eye:[-.135,.10,.70],target:[-.135,.10,.115],width:.34,mode:"review",ruler:50},
 probe:{eye:[.42,.28,.79],target:[.065,.055,.185],width:.70,mode:"review",ruler:100},
 donor:{eye:[.67,.58,.84],target:[0,.185,.087],width:.90,mode:"donor",ruler:100},
 archivedFront:{eye:[0,.185,.90],target:[0,.185,.087],width:.75,mode:"historical",ruler:100},
 archivedThree:{eye:[-.60,.40,.76],target:[0,.185,.087],width:.84,mode:"historical",ruler:100}
});
export const SCREEN=Object.freeze({width:.34428,height:.19366,center:[-.036,.174,.0935],zOffset:.0001});
function attachAt(root,name,children,pivot){const x=new T.Group();x.name=name;x.position.fromArray(pivot);root.add(x);root.updateMatrixWorld(true);for(const o of children){req(o.parent===root,"Exact same-source local parent required");x.add(o);o.position.sub(x.position)}root.updateMatrixWorld(true);return x}
export function sourceCheck(g,h){
 req(triangleCount(g.root)===26563&&triangleCount(h.root)===27462&&g.nodes.length===185&&h.nodes.length===239,"Original geometric triangle scope differs");req(g.nodes.every(o=>o.parent===g.root)&&h.nodes.every(o=>o.parent===h.root),"Unexpected source hierarchy");
 const probe=PROBE.map(g.get),probeGroup=attachAt(g.root,PROBE_GROUP,probe,[0,0,0]);const cabinet=new T.Group();cabinet.name="Original_MSO64B_bare_enclosure";g.root.add(cabinet);for(const o of g.nodes)if(!probe.includes(o))cabinet.add(o);
 const cb=bounds(cabinet),pb=bounds(probeGroup);req(vecNear(dims(cb),[.454,.371,.2051],.000001),"Original bare envelope differs");req(g.nodes.filter(o=>/^Flex_\d+_barrel$/.test(o.name)).length===4,"Original four FlexChannel source differs");
 const dials=Object.fromEntries(Object.entries(DIALS).map(([k,n])=>{const knob=g.get(n),index=g.get(n+"_index"),p=knob.getWorldPosition(new T.Vector3()).toArray();return [k,attachAt(cabinet,"Authored_"+n+"_axis",[knob,index],p)]}));
 const keys=Object.fromEntries([["run","Run_key"],["single","Single_key"]].map(([k,n])=>{const b=g.get(n),t=g.get(n+"_text"),p=b.getWorldPosition(new T.Vector3()).toArray();return [k,{group:attachAt(cabinet,"Authored_"+n+"_spring",[b,t],p),rest:p}]}));
 const active=g.get("Display_active"),ab=bounds(active);req(vecNear(dims(ab),[.34428,.19366,.0006],.000001)&&near(ab[1][2]+SCREEN.zOffset,SCREEN.center[2],.000001),"Original screen envelope differs");
 const hb=bounds(h.root),translation=[(cb[0][0]+cb[1][0]-hb[0][0]-hb[1][0])/2,-hb[0][1],(cb[0][2]+cb[1][2]-hb[0][2]-hb[1][2])/2];h.root.position.fromArray(translation);h.root.updateMatrixWorld(true);req(vecNear(dims(bounds(h.root)),dims(hb),1e-8),"Historical rigid origin only");
 req(triangleCount(g.root)===26563,"Source geometry lost during grouping");
 return {cabinet,probeGroup,probe,dials,keys,active,cb,pb,sourceScreenBounds:ab,hb,translation};
}
export function angleFor(s,k){if(!s)return 0;const c=s.settings;if(k==="vertical")return -.32*Math.log2(c.voltsDiv/.5);if(k==="timebase")return -.32*Math.log2(c.secDiv/.0005);if(k==="threshold")return -.30*(c.level-1)/.125;throw Error("Unknown virtual dial")}
export function applyGeometry(parts,s,documentary=false){
 const known=!!s&&!documentary;parts.probeGroup.visible=!!s;parts.probeGroup.position.fromArray(known&&!s.settings.connected?PARK:[0,0,0]);
 for(const [k,d] of Object.entries(parts.dials))d.rotation.z=known?angleFor(s,k):0;
 for(const x of Object.values(parts.keys))x.group.position.fromArray(x.rest);
 parts.cabinet.updateMatrixWorld(true);parts.probeGroup.updateMatrixWorld(true)
}
export function probePath(from,to){req(typeof from==="boolean"&&typeof to==="boolean"&&from!==to,"Expected distinct dry pose");const p=[[0,0,0],[0,0,.06],PARK.slice()];return from?p:p.slice().reverse()}
export function sourceAction(name){if(PROBE.includes(name)||/^Flex_1_(?:recess|smart_contacts|barrel|dielectric|center)$/.test(name))return {type:"connect",p:null};
 if(name==="Single_key"||name==="Single_key_text")return {type:"single",p:"single"};if(name==="Run_key"||name==="Run_key_text")return {type:"single",p:"run"};
 for(const [k,n] of Object.entries(DIALS))if(name===n||name===n+"_index")return {type:k,p:1};
 return null
}
export function firstHit(ray,g,extras=[],review=true,direction=1){const hit=ray.intersectObjects([g.root,...extras],true).find(h=>visible(h.object));if(!hit)return null;const n=hit.object.userData.sourceNode??hit.object.name,action=review&&hit.object.userData.sourceNode?sourceAction(n):null;if(action&&DIALS[action.type])action.p=direction;return {node:hit.object.name,sourceNode:n,action,point:hit.point.toArray(),distance:hit.distance}}
export function projectVisible(scene,camera,n,l=[0,0,0],r){const o=scene.getObjectByName(n);if(!o||!visible(o))return null;const z=o.localToWorld(new T.Vector3(...l)).project(camera);return [r.x+(z.x+1)*r.width/2,r.y+(1-z.y)*r.height/2,z.z]}
function plaque(n,text,w,h,fontPx=118){const c=document.createElement("canvas");c.width=768;c.height=184;const x=c.getContext("2d");x.fillStyle="#28231e";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#cfb990";x.lineWidth=5;x.strokeRect(4,4,c.width-8,c.height-8);x.font="bold "+fontPx+"px Arial";x.fillStyle="#f0dbb0";x.textAlign="center";x.textBaseline="middle";x.fillText(text,c.width/2,c.height/2,c.width-42);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));o.name=n;return o}
export const rulerLayout=(n,width)=>({boardWidth:width*.31,height:width*.105,xFraction:-.30,yFraction:-.39});
export function placeRuler(r,camera,target,n,width,ratio){const dir=new T.Vector3();camera.getWorldDirection(dir);const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);const vh=width/Math.max(.25,ratio)/camera.zoom,l=rulerLayout(n,width),depth=target.clone().sub(camera.position).dot(dir);r.quaternion.copy(camera.quaternion);r.position.copy(target).addScaledVector(right,width/camera.zoom*l.xFraction).addScaledVector(up,vh*l.yFraction).addScaledVector(dir,.05-depth)}
function ruler(n,amount,width){const name="Authored_scale_"+n,g=new T.Group();g.name=name;const l=rulerLayout(n,width),h=l.height,w=l.boardWidth;const panel=new T.Mesh(new T.PlaneGeometry(w,h*1.3),new T.MeshBasicMaterial({color:0x28231e,toneMapped:false,side:T.DoubleSide}));panel.name=name+"_board";g.add(panel);const text=plaque(name+"_label",amount+" mm · scene",w*.96,h*.55,116);text.position.set(0,h*.28,.002);g.add(text);const add=(s,a,b,x,y)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,.0006),new T.MeshBasicMaterial({color:0xf0dbb0,toneMapped:false}));o.name=name+"_"+s;o.position.set(x,y,.0026);g.add(o)};const m=amount/1000;add("bar",m,h*.035,0,-h*.16);add("tickL",h*.022,h*.24,-m/2,-h*.16);add("tickR",h*.022,h*.24,m/2,-h*.16);return g}
const part=o=>({name:o.name,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),world:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.quaternion.toArray(),visible:visible(o),bounds:bounds(o)});

// Source gestures are real primary pointer pairs on this exact current canvas.
function pointerRect(e,canvas,buttons,atPoint){
 if(!e||e.isTrusted!==true||e.currentTarget!==canvas||e.target!==canvas||e.isPrimary!==true||e.button!==0||e.buttons!==buttons||!Number.isInteger(e.pointerId)||![e.clientX,e.clientY].every(Number.isFinite))return null;
 const b=canvas.getBoundingClientRect();if(![b.left,b.top,b.right,b.bottom,b.width,b.height].every(Number.isFinite)||b.width<1||b.height<1||e.clientX<b.left||e.clientX>=b.right||e.clientY<b.top||e.clientY>=b.bottom||atPoint(e.clientX,e.clientY)!==canvas)return null;return b;
}
export function sourceGestureStart(e,canvas,state,pose,atPoint){const b=state&&pointerRect(e,canvas,1,atPoint);return b?Object.freeze({pointer:e.pointerId,x:e.clientX,y:e.clientY,state,pose,rect:Object.freeze([b.left,b.top,b.right,b.bottom,b.width,b.height])}):null}
export function sourceGestureEnd(e,down,canvas,state,pose,atPoint){if(!down||down.state!==state||down.pose!==pose||down.pointer!==e?.pointerId||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5)return null;const b=pointerRect(e,canvas,0,atPoint);return b&&[b.left,b.top,b.right,b.bottom,b.width,b.height].every((v,i)=>v===down.rect[i])?b:null}

export function createRig(canvas,model,historical,historicalTexture,onInput,onFault=()=>{},beforeDraw=()=>true,onSettled=()=>{}){
 const g=makeGeometry(model),h=makeGeometry(historical,true,historicalTexture);req(historicalTexture,"Historical source texture must be decoded for the actual viewer");const src=sourceCheck(g,h),scene=new T.Scene();scene.add(g.root,h.root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const hemi=new T.HemisphereLight(0xf7ead0,0xb6a89a,2.25);scene.add(hemi);const sun=new T.DirectionalLight(0xfff5e3,2.8);sun.position.set(-2,3,2);scene.add(sun);const fill=new T.DirectionalLight(0xe7f0fa,1.5);fill.position.set(3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:palette.dark.floor}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.raycast=noRay;scene.add(floor);const grid=new T.GridHelper(4,80,palette.dark.grid,palette.dark.grid);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.11;grid.raycast=noRay;scene.add(grid);
 const texCanvas=document.createElement("canvas");texCanvas.width=1600;texCanvas.height=900;const screenTexture=new T.CanvasTexture(texCanvas);screenTexture.colorSpace=T.SRGBColorSpace;
 const display=new T.Mesh(new T.PlaneGeometry(SCREEN.width,SCREEN.height),new T.MeshBasicMaterial({map:screenTexture,toneMapped:false,side:T.FrontSide}));display.name="Authored_linked_synthetic_display";display.position.fromArray(SCREEN.center);display.raycast=noRay;display.userData.nonphysicalDisplay=true;scene.add(display);
 const make=(n,t,w,h,p,f=118)=>{const o=plaque(n,t,w,h,f);o.position.fromArray(p);scene.add(o);return o};
 const title=make("Authored_source_title","MSO64B · VIRTUAL CH1",.34,.045,[0,.424,.035]),reference=make("Authored_unknown_title","REFERENCE ONLY · STATE UNKNOWN",.37,.048,[0,.424,.035]),donor=make("Authored_original_title","ORIGINAL DIRECT SOURCE",.34,.045,[0,.424,.035]),archive=make("Authored_archive_title","DORMANT PALACE COMPARATOR",.37,.045,[0,.424,.035]),rear=make("Authored_rear_title","PASSIVE REAR · NO CONNECTION",.37,.045,[0,.424,-.035]);
 const control=make("Authored_controls_title","VIRTUAL DIALS / KEYS",.15,.024,[.178,.301,.110],122),screenTitle=make("Authored_display_title","SYNTHETIC CAPTURE DISPLAY",.27,.029,[-.036,.296,.100],124),probeTitle=make("Authored_probe_title","CH1 · DRY VISUAL POSE",.25,.033,[0,.16,.27],124),portTitle=make("Authored_port_title","CH1 · DRY ONLY",.17,.025,[-.135,.113,.174],128);
 const annotations=[title,reference,donor,archive,rear,control,screenTitle,probeTitle,portTitle],rulers=Object.fromEntries(Object.entries(POSES).map(([n,q])=>[n,ruler(n,q.ruler,q.width)]));for(const r of Object.values(rulers))scene.add(r);
 const camera=new T.OrthographicCamera(-.45,.45,1,-1,.0002,14),orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.4;orbit.maxZoom=6;
 let current=null,diagnostic=null,active="overview",width=.90,lost=false,visualFault=false,down=null,receipt=null,frames=[],suppressOrbit=false;
 const ready=()=>!lost&&!visualFault&&!renderer.getContext().isContextLost(),motion=createFrameMotion({request:f=>requestAnimationFrame(f),cancel:i=>cancelAnimationFrame(i),now:()=>performance.now(),available:ready});
 installFinalRenderGuard(renderer,()=>beforeDraw(current)===true&&ready());
 function projection(){const b=canvas.getBoundingClientRect(),ratio=Math.max(.25,b.width/b.height);camera.left=-width/2;camera.right=width/2;camera.top=width/(2*ratio);camera.bottom=-camera.top;camera.updateProjectionMatrix()}
 function configure(n){active=n;const q=POSES[n];camera.position.fromArray(q.eye);orbit.target.fromArray(q.target);width=q.width;camera.zoom=1;suppressOrbit=true;try{orbit.update()}finally{suppressOrbit=false}projection()}
 function visibility(){const q=POSES[active],known=!!current,old=q.mode==="historical";g.root.visible=!old;h.root.visible=old&&known;display.visible=known&&q.mode==="review";src.probeGroup.visible=known&&!old;for(const a of annotations)a.visible=false;reference.visible=!known;archive.visible=old&&known;donor.visible=known&&q.mode==="donor";title.visible=known&&q.mode==="review"&&["overview","front","three"].includes(active);rear.visible=known&&active==="rear";control.visible=known&&active==="controls";screenTitle.visible=known&&active==="display";probeTitle.visible=known&&active==="probe";portTitle.visible=known&&active==="port";for(const [n,r] of Object.entries(rulers))r.visible=n===active}
 function decorate(){for(const a of annotations)a.quaternion.copy(camera.quaternion);const b=canvas.getBoundingClientRect();placeRuler(rulers[active],camera,orbit.target,active,width,b.width/b.height)}
 function render(){if(!ready()||beforeDraw(current)!==true)return false;decorate();return renderer.render(scene,camera)===true&&ready()}
 function requireDraw(){if(!render())throw Error("Rendering context unavailable")}
 function resize(){const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);projection();return render()}
 function canonical(s,d=diagnostic){current=s;diagnostic=s?d:null;if(!s&&active!=="overview")configure("overview");applyGeometry(src,s,POSES[active].mode==="donor");visibility();renderScopeCanvas(texCanvas,s,diagnostic,"screen","dark");screenTexture.needsUpdate=true;scene.updateMatrixWorld(true)}
 const frame=()=>({probe:part(src.probeGroup),probeParts:src.probe.map(part),dials:Object.fromEntries(Object.entries(src.dials).map(([k,o])=>[k,part(o)])),keys:Object.fromEntries(Object.entries(src.keys).map(([k,o])=>[k,part(o.group)]))});
 function fail(s,d,error){motion.cancel();receipt=null;frames=[];try{canonical(s,d);requireDraw();onFault({recovered:true,error:error.message})}catch{visualFault=true;onFault({recovered:false,error:error.message})}}
 function setState(s,animate=true,d=null,operation=null){const previous=current;motion.cancel();receipt=null;frames=[];if(!ready()){canonical(s,d);return false}try{
  const type=animate&&s&&previous&&operation?.type,mode=type&&POSES[active].mode;
  // Explicit record replacement never fabricates machine motion; only one newly
  // accepted original source action can animate. Reference view switches are passive.
  if(type&&mode!=="review")configure("overview");canonical(s,d);
  let count=0,step=null,detail=null;
  if(type==="connect"&&previous.settings.connected!==s.settings.connected){const points=probePath(previous.settings.connected,s.settings.connected);src.probeGroup.position.fromArray(points[0]);count=points.length-1;step=(i,f)=>src.probeGroup.position.fromArray(points[i].map((x,j)=>x+(points[i+1][j]-x)*f));detail={operation:"connect",path:points,parts:src.probe.map(o=>o.name),units:"scene metres, dry visual translation only"}}
  else if(type&&Object.hasOwn(src.dials,type)&&angleFor(previous,type)!==angleFor(s,type)){const a=angleFor(previous,type),b=angleFor(s,type);src.dials[type].rotation.z=a;count=1;step=(i,f)=>src.dials[type].rotation.z=a+(b-a)*f;detail={operation:type,from:a,to:b,units:"authored display radians, no calibrated detent"}}
  else if(type==="single"&&s.captureRevision===s.revision&&Object.hasOwn(src.keys,operation.p)){const k=src.keys[operation.p],a=k.rest.slice(),b=[a[0],a[1],a[2]-KEY_DEPTH],points=[a,b,a];count=2;step=(i,f)=>k.group.position.fromArray(points[i].map((x,j)=>x+(points[i+1][j]-x)*f));detail={operation:"single",key:operation.p,path:points,units:"scene metres, authored spring action only"}}
  if(!count){requireDraw();return true}
  scene.updateMatrixWorld(true);requireDraw();frames.push({phase:0,parts:frame()});
  motion.startOrdered(count,190,(i,f)=>{step(i,f);scene.updateMatrixWorld(true);requireDraw();if(f===1)frames.push({phase:i+1,parts:frame()})},()=>{canonical(s,d);requireDraw();receipt={...detail,frames:frames.slice(),notPhysicalTiming:true,physicalClearance:false,actualOperation:false};queueMicrotask(()=>{if(!motion.busy&&current===s)onSettled()})},error=>fail(s,d,error));return !visualFault;
 }catch(error){if(s&&ready())fail(s,d,error);return false}}
 function pose(n){req(Object.hasOwn(POSES,n),"Unknown fixed source view");if(!current||motion.busy)return false;configure(n);canonical(current,diagnostic);return resize()===true}
 function theme(n){const a=palette[n]??palette.dark;scene.background=new T.Color(a.bg);floor.material.color.set(a.floor);grid.material.color.set(a.grid);render()}
 const ray=new T.Raycaster(),atPoint=(x,y)=>document.elementFromPoint(x,y);
 canvas.addEventListener("pointerdown",e=>{down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;down=sourceGestureStart(e,canvas,current,active,atPoint)});
 const cancelPointer=e=>{if(down&&e.isTrusted===true&&e.currentTarget===canvas&&e.target===canvas&&e.pointerId===down.pointer)down=null};
 canvas.addEventListener("pointercancel",cancelPointer);canvas.addEventListener("lostpointercapture",cancelPointer);
 canvas.addEventListener("pointerup",e=>{const a=down;down=null;if(!current||motion.busy||!ready()||beforeDraw(current)!==true)return;const b=sourceGestureEnd(e,a,canvas,current,active,atPoint);if(!b)return;ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);scene.updateMatrixWorld(true);const hit=firstHit(ray,g,[h.root,...annotations,...Object.values(rulers)],POSES[active].mode==="review",e.shiftKey?-1:1);if(hit)onInput(hit)});

 orbit.addEventListener("change",()=>{if(!suppressOrbit)render()});new ResizeObserver(()=>resize()).observe(canvas);
 configure("overview");canonical(null);theme("dark");resize();
 function metrics(){scene.updateMatrixWorld(true);const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),b=canvas.getBoundingClientRect(),known=!!current,q=POSES[active];return {known,contextReady:ready(),sourceTriangles:26563,historicalTriangles:27462,sourceRoot:known?part(g.root):null,source:known?{cabinet:part(src.cabinet),bareBounds:src.cb,probeSourceBounds:src.pb,groups:frame(),display:part(src.active),linkedDisplay:part(display),captureRevision:diagnostic?.captureRequestRevision??null}:null,historical:known?{body:part(h.root),translation:src.translation,sourceBounds:src.hb}:null,scaleVisible:known?{pose:active,amountMm:q.ruler,sceneLengthM:q.ruler/1000}:null,camera:{pose:active,width,zoom:camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),rectangle:[b.x,b.y,b.width,b.height],backing:[canvas.width,canvas.height]},webgl:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}}
 function project(n,l=[0,0,0]){return current?projectVisible(scene,camera,n,l,canvas.getBoundingClientRect()):null}
 function withdraw(){motion.cancel();receipt=null;frames=[];canonical(null,null)}
 return Object.freeze({setState,pose,theme,metrics,project,withdraw,get receipt(){return receipt},get frames(){return frames.slice()},get busy(){return motion.busy},get contextReady(){return ready()},lose(){lost=true;motion.cancel();receipt=null;frames=[];canonical(current,diagnostic)},restore(){lost=false;visualFault=false;canonical(current,diagnostic);requireDraw();resize()}})
}
