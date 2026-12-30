// Exact original dry witness, immutable historical exterior comparator and
// one visible source dummy in the refined model. No reactor access or process.
import {BODY_ID,validConfig} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)},eqVec=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-12);
const componentNames={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array},componentCounts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 must(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Invalid pinned GLB header");
 const n=v.getUint32(12,true),off=20+n;must(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(off+4,true)===0x004e4942&&off+8+v.getUint32(off,true)===b.byteLength,"Invalid pinned GLB chunks");
 return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),b,bin:off+8};
}
export function embeddedImages(bytes){
 const {j,b,bin}=decodeGLB(bytes);
 return (j.images??[]).map(im=>{const v=j.bufferViews[im.bufferView];must(im.mimeType==="image/png"&&!im.uri&&v.buffer===0,"Unexpected historical image");return new Uint8Array(b,bin+(v.byteOffset??0),v.byteLength).slice()});
}
// Only pinned existing historical label textures. No fetched imagery or
// substitutes. CPU geometry tests may omit textures, actual viewer must load.
export async function prepareHistoricalTextures(T,bytes){
 const {j}=decodeGLB(bytes),images=embeddedImages(bytes);
 must(images.length===2&&j.textures?.length===2&&typeof createImageBitmap==="function","Exact historical label textures unavailable");
 const bitmaps=await Promise.all(images.map(b=>createImageBitmap(new Blob([b],{type:"image/png"}),{imageOrientation:"none",premultiplyAlpha:"none",colorSpaceConversion:"none"})));
 return j.textures.map(q=>{const s=j.samplers[q.sampler];must(s.magFilter===9729&&s.minFilter===9987&&s.wrapS===33071&&s.wrapT===33071,"Unexpected historical label sampler");
  const t=new T.Texture(bitmaps[q.source]);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;return t});
}
export function makeGLB(T,bytes,textures=null){
 const {j,b,bin}=decodeGLB(bytes),data=new DataView(b);
 must(!j.images?.length||j.images.length===2,"Unexpected original images");
 if(textures!==null)must(textures.length===(j.textures?.length??0),"Historical texture count changed");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse&&!a.normalized,"Unsupported original accessor");const start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(a.count*c);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid original accessor range");for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):data.getUint8(o)}return [out,c]};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],config={name:m.name??"historical label "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};
  if(q.baseColorTexture){must(q.baseColorTexture.texCoord===0&&j.textures?.[q.baseColorTexture.index],"Unexpected historical label texture");if(textures)config.map=textures[q.baseColorTexture.index];}
  if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(config);
  return new T.MeshStandardMaterial({...config,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});
 });
 // glTF 2.0 requires flat normals if NORMAL is absent. Three's GLTFLoader
 // likewise selects a cloned flat-shaded material for those primitives.
 // Preserve every supplied POSITION, index, matrix, source material factor
 // and label; use derivative face normals at rendering, not shared mutation
 // or an invented vertex attribute. Exact original source has all normals.
 const flatMats=new Map();
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];if(p.attributes.NORMAL===undefined&&mat.isMeshStandardMaterial){must(j.nodes.length===165&&j.images?.length===2,"Missing original source normals");if(!flatMats.has(mat)){const flat=mat.clone();flat.flatShading=true;flatMats.set(mat,flat)}mat=flatMats.get(mat)}return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin:"source",sourceNode:o.name,metadata:n.extras??null};if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const primitive=new T.Mesh(x.g,x.mat);primitive.name=o.name+"/primitive-"+k;primitive.userData={origin:"source",sourceNode:o.name,primitive:k};o.add(primitive)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate original identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const GAUGE_CENTER=Object.freeze([.421,.752,.134]),PARK_CENTER=Object.freeze([.365,.747,-.032]),PLANAR_Y=.788,LIFT_Y=.820;
export const HANDLE_SOURCE=Object.freeze({dry_gauge:{action:"place",point:[.061,.0175,0]},dummy:{action:"check",point:[0,.0025,0]},inspect_button:{action:"check",point:[0,.0165,0]}});
export const VIEWS=Object.freeze({
 whole:{p:[1.22,1.38,2.35],t:[.07,.53,.02],w:1.70},
 front:{p:[.07,.53,2.52],t:[.07,.53,.02],w:1.50},
 rear:{p:[.07,.53,-2.52],t:[.07,.53,.02],w:1.50},
 side:{p:[2.52,.53,.02],t:[.07,.53,.02],w:1.50},
 top:{p:[.07,2.4,.020001],t:[.07,.53,.02],w:1.40},
 body:{p:[.57,1.24,1.86],t:[-.18,.52,0],w:1.56},
 guard:{p:[.18,1.39,.80],t:[-.18,.946,-.021],w:.53},
 door:{p:[.15,.71,1.42],t:[-.18,.57,.25],w:.64},
 gauge:{p:[.64,1.23,.65],t:[.421,.760,.085],w:.40},
 "gauge-top":{p:[.421,1.51,.085001],t:[.421,.760,.085],w:.40},
 button:{p:[.64,.98,.38],t:[.508,.765,.004],w:.17},
 park:{p:[.64,1.15,.46],t:[.365,.747,-.032],w:.31},
 history:{p:[.57,1.24,1.86],t:[-.18,.52,0],w:1.56}
});
export function specimenPose(s){
 must(s?.bodyId===BODY_ID&&validConfig(s.configuration),"Unknown external specimen");
 const p=s.positioned?[GAUGE_CENTER[0]+s.configuration.offsetXmm/1000,PLANAR_Y,GAUGE_CENTER[2]+s.configuration.offsetZmm/1000]:[...PARK_CENTER];
 return {p,scale:[s.configuration.diameterMm/100,1,s.configuration.diameterMm/100]};
}
export function handlingNeeded(a,b){const x=specimenPose(a),y=specimenPose(b);return !eqVec(x.p,y.p)}
// Ordered lift → horizontal translate → lower. Separate authored raised
// inspection plane, not a physically qualified machine path or gauge contact.
export function handlingPose(a,b,f){
 must(Number.isFinite(f)&&f>=0&&f<=1,"Invalid dry handling fraction");
 const x=specimenPose(a),y=specimenPose(b),p=[...x.p];let phase;
 if(f<.25){p[1]=x.p[1]+(LIFT_Y-x.p[1])*f/.25;phase="lift"}
 else if(f<.75){const t=(f-.25)/.50;p[0]=x.p[0]+(y.p[0]-x.p[0])*t;p[1]=LIFT_Y;p[2]=x.p[2]+(y.p[2]-x.p[2])*t;phase="translate"}
 else{p[0]=y.p[0];p[2]=y.p[2];p[1]=LIFT_Y+(y.p[1]-LIFT_Y)*(f-.75)/.25;phase="lower"}
 if(f===1){p.splice(0,3,...y.p);phase="settled"}
 return {p,scale:y.scale,phase};
}
function labelTex(T,text,{bg="#282925",fg="#eadcc2",w=1024,h=192,font=130}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.74};
 const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font='600 '+font+'px "BTS Gothic", sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText(text,w/2,h/2,w-36);const m=x.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h};
}
const extGuard=n=>n.startsWith("Guard_hoop_")||n.startsWith("Guard_rib_")||n.startsWith("Guard_four_feet_")||n.startsWith("Guard_foot_loop_")||["Side_hook_base","Guard_side_hook_stem","Guard_side_hook_tip"].includes(n);
export function buildRig(T,original,installed,historyTextures=null){
 const root=new T.Group();root.name="s100-static-cabinet-and-external-dry-fixture";
 const source=makeGLB(T,original,[]),prior=makeGLB(T,installed,historyTextures),live=makeGLB(T,original,[]);
 must(source.nodes.length===12&&live.nodes.length===12&&prior.nodes.length===165&&source.j.meshes.reduce((n,m)=>n+m.primitives.length,0)===24&&prior.j.meshes.length===30,"Exact original S100 topology unavailable");
 source.root.name="immutable-original-s100-and-dry-gauge";prior.root.name="immutable-historical-body-only";live.root.name="refined-original-s100-dry-fixture";root.add(source.root,prior.root,live.root);
 const by=live.by;for(const n of ["cabinet","cabinet_top","cabinet_face","fixed_handle","feet","chamber_witness","fixed_guard","warning_marker","witness_bench","dry_gauge","dummy","inspect_button"])must(by[n],"Named original part missing "+n);
 for(const [n,h] of Object.entries(HANDLE_SOURCE))must(by[n].userData.metadata?.action===h.action,"Exact named dry interaction changed");
 for(const n of ["fixed_handle","fixed_guard","chamber_witness","cabinet","cabinet_face"])must(!by[n].userData.metadata?.action,"Cabinet must stay inert");
 const dummy=by.dummy;must(eqVec(dummy.position.toArray(),[.424,.774,.138])&&eqVec(by.dry_gauge.position.toArray(),GAUGE_CENTER),"Original exact dry reference changed");
 const detail=new T.Group();detail.name="passive-authored-exterior-detail";live.root.add(detail);const labels=[],exterior=[];
 // Same-frame, already authored historical exterior guard/ribs and door
 // hinge only. The original passive cage is hidden in refined mode, so
 // there is no duplicate. No lid, chamber, recess, tubing or mechanism.
 const subset=prior.nodes.filter(o=>extGuard(o.name)||o.name.startsWith("Closed_door_hinge_knuckle_"));
 must(subset.filter(o=>extGuard(o.name)).length===78&&subset.filter(o=>o.name.startsWith("Closed_door_hinge_knuckle_")).length===13,"Exact compatible exterior subset unavailable");
 by.fixed_guard.visible=false;
 for(const o of subset){const c=o.clone(true);c.name="HISTORICAL EXTERIOR / "+o.name;c.userData={origin:"historical-exterior",sourceNode:o.name,authored:false,passive:true};c.traverse(m=>{if(m.isMesh){m.userData={...c.userData,primitive:m.userData.primitive};m.material=m.material.clone();if(m.material.isMeshStandardMaterial){m.material.metalness=.34;m.material.roughness=.35}}});detail.add(c);exterior.push(c)}
 // Closed static cabinet finish; no geometry or source part changes.
 for(const o of live.nodes)for(const mesh of o.children)if(mesh.isMesh){const m=mesh.material.clone();
  if(["cabinet","cabinet_top","cabinet_face","chamber_witness"].includes(o.name)&&["steel","silver","gray"].includes(m.name)){m.metalness=.28;m.roughness=.43;m.color.lerp(new T.Color("#b8b8ac"),.24)}
  if(o.name==="fixed_handle"||o.name==="feet")m.roughness=.72;
  if(o.name==="witness_bench"&&m.name==="blue"){m.color.set("#474d49");m.roughness=.72}
  if(o.name==="dummy"){m.metalness=.26;m.roughness=.38}
  mesh.material=m;}
 function label(n,text,w,h,p,options={},rot=null){const a=labelTex(T,text,options),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name="DETAIL / "+n;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData={authored:true,origin:"authored-label",legend:text,labelHeight:h,inkFraction:a.inkFraction};detail.add(o);labels.push(o);return o}
 const fine={bg:"#dcd2b9",fg:"#272824",font:115};
 label("cabinet identity","SAVANNAH S100",.206,.034,[-.18,.745,.2559],fine);
 label("closed cabinet notice","DE-ENERGIZED · EXTERIOR ONLY*",.260,.018,[-.18,.105,.2559],{font:113});
 label("cabinet caution","CAUTION · INERT*",.033,.009,[-.377,.8705,.197],{bg:"#e0b85f",fg:"#322a22",font:96},[-Math.PI/2,0,0]);
 label("dry gauge front","112 mm EXTERNAL DRY GAUGE*",.242,.028,[.421,.722,.2186],{font:116});
 label("dry read button","READ FIT*",.079,.018,[.508,.7434,-.041],fine,[-Math.PI/2,0,0]);
 label("park reference","PARK · SAME DUMMY*",.123,.0125,[.362,.7434,-.1104],{font:114},[-Math.PI/2,0,0]);
 // True nominal plan perimeter is a separate thin authored line. It is
 // visible and passive; never channel clicks through opaque source parts.
 const ring=new T.Mesh(new T.RingGeometry(.0556,.0564,96),new T.MeshBasicMaterial({color:"#b59c6c",side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(.421,.7702,.134);ring.name="DETAIL / nominal 112 mm planar circle";ring.userData={authored:true,origin:"authored-planar-ring"};detail.add(ring);
 let state=null,mode="refined",pose=null;
 const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
 function setVisibility(){source.root.visible=!!state&&mode==="source";prior.root.visible=!!state&&mode==="prior";live.root.visible=!!state&&mode==="refined"}
 function apply(s,frame=null,fit=null){state=s;setVisibility();if(!s){pose=null;return}pose=frame??specimenPose(s);dummy.position.fromArray(pose.p);dummy.scale.fromArray(pose.scale);dummy.visible=true;ring.material.color.set(fit===null?"#b59c6c":fit.fits?"#ead8a7":"#ab6e57");root.updateMatrixWorld(true)}
 function setMode(next){must(["source","prior","refined"].includes(next),"Unknown model comparison");mode=next;setVisibility();root.updateMatrixWorld(true)}
 function firstHit(ray){
  if(!state||mode!=="refined")return null;const hit=ray.intersectObject(live.root,true).find(x=>visible(x.object));if(!hit)return null;const o=hit.object,n=o.userData.sourceNode,h=o.userData.origin==="source"?HANDLE_SOURCE[n]:null;
  return {name:n??o.name,primitive:o.userData.primitive??null,source:o.userData.origin==="source",origin:o.userData.origin??null,authored:!!o.userData.authored,action:h?.action??null,localPoint:live.root.worldToLocal(hit.point.clone()).toArray(),partLocal:o.worldToLocal(hit.point.clone()).toArray(),faceIndex:hit.faceIndex};
 }
 function target(name){
  if(!state||mode!=="refined")return null;const o=by[name];if(!o||!visible(o))return null;
  const p=HANDLE_SOURCE[name]?.point??({fixed_handle:[0,0,.0105],chamber_witness:[-.18,.984,-.021],cabinet_face:[-.20,.38,.2545]})[name];
  return p?o.localToWorld(new T.Vector3(...p)):null;
 }
 function metrics(){
  if(!state)return null;
  const bounds=(o,visibleOnly=false)=>{const b=new T.Box3();o.traverse(x=>{let enabled=true;for(let q=x;q&&q!==o;q=q.parent)if(!q.visible)enabled=false;if(!x.isMesh||(visibleOnly&&!enabled))return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}};
  return {bodyId:BODY_ID,dummyUUID:dummy.uuid,meshes:dummy.children.map(x=>x.uuid),gaugeUUID:by.dry_gauge.uuid,inspectUUID:by.inspect_button.uuid,originalSourceDummyUUID:source.by.dummy.uuid,dummyLocal:dummy.position.toArray(),dummyScale:dummy.scale.toArray(),dummyVisible:visible(dummy),positioned:state.positioned,posePhase:pose?.phase??"settled",gaugeCenter:[...GAUGE_CENTER],guardSourceVisible:visible(by.fixed_guard),historicalExteriorParts:exterior.length,mode,sourceBox:bounds(source.root),historicalBox:bounds(prior.root),refinedBox:bounds(live.root,true),dummyBox:bounds(dummy),gaugeBox:bounds(by.dry_gauge),buttonBox:bounds(by.inspect_button)};
 }
 return Object.freeze({root,source,prior,live,by,dummy,labels,exterior,ring,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]});
}
