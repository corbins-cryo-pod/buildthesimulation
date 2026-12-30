// Exact original source / independent historical comparator; no real fabrication.
import {KEY_BODY,PADS,PAIRS} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)},eqVec=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-12);
const componentNames={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array},componentCounts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 must(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Invalid pinned GLB header");
 const n=v.getUint32(12,true),off=20+n;must(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(off+4,true)===0x004e4942&&off+8+v.getUint32(off,true)===b.byteLength,"Invalid pinned GLB chunks");
 return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),b,bin:off+8};
}
export function makeGLB(T,bytes,textures=null){
 const {j,b,bin}=decodeGLB(bytes),data=new DataView(b);
 must(!j.images?.length&&!j.textures?.length,"Unexpected images in pinned plain exterior");
 if(textures!==null)must(textures.length===(j.textures?.length??0),"Historical texture count changed");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse&&!a.normalized,"Unsupported original accessor");const start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(a.count*c);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid original accessor range");for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):data.getUint8(o)}return [out,c]};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],config={name:m.name??"historical label "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};
  if(q.baseColorTexture){must(q.baseColorTexture.texCoord===0&&j.textures?.[q.baseColorTexture.index],"Unexpected historical label texture");if(textures)config.map=textures[q.baseColorTexture.index];}
  if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(config);
  return new T.MeshStandardMaterial({...config,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});
 });
 // Both exact donor assets supply normals; no generated substitute normals.
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];must(p.attributes.NORMAL!==undefined,"Unexpected missing original normal");return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin:"source",sourceNode:o.name,metadata:n.extras??null};if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const primitive=new T.Mesh(x.g,x.mat);primitive.name=o.name+"/primitive-"+k;primitive.userData={origin:"source",sourceNode:o.name,primitive:k};o.add(primitive)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate original identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const HISTORY_TRANSLATION=Object.freeze([-.110,-.900,.7488]);
export const SOURCE_HANDLES=Object.freeze({Manipulator_ball:{action:"record",value:null},...Object.fromEntries(Object.keys(PADS).map(id=>[id,{action:"select",value:id}]))});
export const VIEWS=Object.freeze({
 whole:{p:[.78,.70,1.15],t:[0,.18,.025],w:1.05},front:{p:[0,.18,1.4],t:[0,.18,.025],w:.90},rear:{p:[0,.18,-1.4],t:[0,.18,.025],w:.90},side:{p:[1.4,.18,.025],t:[0,.18,.025],w:.90},top:{p:[0,1.4,.025001],t:[0,.18,.025],w:.90},
 exterior:{p:[.55,.51,.90],t:[-.015,.17,.035],w:.70},console:{p:[-.148,.19,.70],t:[-.148,.19,.113],w:.33},tool:{p:[.14,.18,.24],t:[.072,.097,.136],w:.18},coupon:{p:[.073,.098,.1405],t:[.072,.0895,.1362],w:.009}, "coupon-front":{p:[.072,.095,.147],t:[.072,.0895,.1362],w:.012}
});
const vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function labelTex(T,text,w=1024,h=256,font=136){
 if(typeof document==="undefined")return {texture:null,inkFraction:.55};const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle="#ded0b6";g.fillRect(0,0,w,h);g.fillStyle="#272824";g.font='600 '+font+'px "BTS Gothic",sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h/2,w-40);const m=g.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h}
}
export function buildRig(T,original,installed,machine){
 const root=new T.Group();root.name="08-01 original documentary frame and synthetic two-net graph";const source=makeGLB(T,original,[]),prior=makeGLB(T,installed,[]);
 must(source.nodes.length===56&&source.j.meshes.length===55&&prior.nodes.length===164&&prior.j.meshes.length===164,"Pinned source topology changed");
 const head=source.by.Capillary_Z_pivot,coupon=source.by.Carrier_coupon,rest=head.position.clone();must(head.children.map(x=>x.name).sort().join(",")==="Capillary,Tool_collet,Transducer","Exact original capillary children changed");
 must(eqVec(rest.toArray(),[.07199999690055847,.0949999988079071,.13500000536441803]),"Exact dry rest datum changed");
 source.root.name="Exact original passive source and same inert coupon";prior.root.name="Distinct passive historical body · no alignment or installed-size equivalence";prior.root.position.fromArray(HISTORY_TRANSLATION);prior.root.traverse(o=>{if(o!==prior.root)o.userData={...o.userData,origin:"historical-passive-body",passive:true}});
 const refined=new T.Group();refined.name="Authored passive identification and abstract graph geometry";root.add(source.root,prior.root,refined);
 const labels=[],paths={},pendingMarkers={};let mode="refined",state=null;
 function label(name,text,w,h,p,flat=false,tw=1024,th=256,font=136){
  const a=labelTex(T,text,tw,th,font),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name=name;o.position.fromArray(p);if(flat)o.rotation.x=-Math.PI/2;o.userData={origin:"authored-passive-label",passive:true,legend:text,labelHeight:h,inkFraction:a.inkFraction};refined.add(o);labels.push(o);return o
 }
 // Passive authored legend in genuinely blank source fascia above exact LCD,
 // no inferred OEM logo, control, seam or live display. Additional text on the
 // original otherwise unmarked thermal facade is explicitly inactive.
 label("source case identification","7700E* · INERT MODEL",.153,.013,[-.148,.228,.1144],false,1024,160,96);
 label("passive facade legend","DOCUMENTARY · NO CONTROL*",.156,.014,[-.148,.087,.1144],false,1024,160,91);
 function boxOf(o){return new T.Box3().setFromObject(o,true)}
 for(const id of Object.keys(PADS)){const b=boxOf(source.by[id]),p=b.getCenter(new T.Vector3()),z=p.z+(id.startsWith("D_")?-.00055:.00070);
  label("pad legend "+id,id+"*",.00075,.00036,[p.x,b.max.y+.000035,z],true,512,240,147);
  const mesh=new T.Mesh(new T.RingGeometry(.000065,.000082,24),new T.MeshBasicMaterial({color:0x896545,side:T.DoubleSide}));mesh.name="abstract pending marker "+id;mesh.rotation.x=-Math.PI/2;mesh.position.set(p.x,b.max.y+.00006,p.z);mesh.userData={origin:"authored-abstract-marker",passive:true};refined.add(mesh);pendingMarkers[id]=mesh;
 }
 const toV=p=>new T.Vector3(...p.map((a,i)=>(a+[72,89,135][i])*.001));
 // Four fixed source-derived paths, allocated once; no GPU buffer disposal
 // after context restore, no physical bond or measurement.
 for(const x of machine.paths()){const key=x.start+"-"+x.end,w=x.wire,line=new T.CubicBezierCurve3(...w.controlMm.map(toV));const material=new T.MeshStandardMaterial({color:w.crossNet?0xb96e5a:0xd4ac65,roughness:.56,metalness:.25});
  const o=new T.Mesh(new T.TubeGeometry(line,40,.0000127,8,false),material);o.name="abstract link "+key;o.userData={origin:"authored-abstract-graph",passive:true,abstract:true};refined.add(o);paths[key]=o;
 }
 must(Object.keys(paths).length===4&&PAIRS.every(([a,b])=>paths[a+"-"+b]),"Exact abstract path set");
 function visible(){source.root.visible=!!state&&mode!=="prior";prior.root.visible=!!state&&mode==="prior";refined.visible=!!state&&mode==="refined";head.position.copy(rest);
  // Horizontal dry illustration only at the exact original rest height.
  // No descent, contact, real motion timing or actual device command.
  if(state&&mode==="refined"){const b=boxOf(source.by[state.selected]).getCenter(new T.Vector3());head.position.x=b.x;head.position.z=b.z}
  for(const [id,o] of Object.entries(pendingMarkers))o.visible=!!state&&mode==="refined"&&state.pending===id;
  for(const [key,o] of Object.entries(paths))o.visible=!!state&&mode==="refined"&&state.links.some(v=>key===v.start+"-"+v.end);
  root.updateMatrixWorld(true)
 }
 function apply(s){state=s;visible()}
 function setMode(n){must(["source","prior","refined"].includes(n),"Unknown comparison mode");mode=n;visible()}
 function firstHit(ray){if(!state||mode!=="refined")return null;const h=ray.intersectObject(root,true).find(x=>vis(x.object));if(!h)return null;const o=h.object,n=o.userData.sourceNode,a=SOURCE_HANDLES[n],isSource=!!a&&o.userData.origin==="source"&&source.by[n]?.children.includes(o);return {name:n??o.name,primitive:o.userData.primitive??null,origin:isSource?"exact-original-inert-graph-control":o.userData.origin??"passive",source:isSource,authored:false,action:isSource?a.action:null,value:isSource?a.value:null,faceIndex:h.faceIndex,worldPoint:h.point.toArray(),partLocal:o.worldToLocal(h.point.clone()).toArray()}}
 function target(n){if(!state||mode!=="refined"||!Object.hasOwn(SOURCE_HANDLES,n))return null;const o=source.by[n];if(!vis(o))return null;const b=boxOf(o),p=b.getCenter(new T.Vector3());if(n!=="Manipulator_ball")p.y=b.max.y;return p}
 function bounds(o){const b=boxOf(o);return {min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function metrics(){if(!state)return null;const cap=boxOf(source.by.Capillary),padMax=Math.max(...Object.keys(PADS).map(id=>boxOf(source.by[id]).max.y));return {bodyId:KEY_BODY,sourceBodyUUID:source.root.uuid,historyBodyUUID:prior.root.uuid,couponUUID:coupon.uuid,headUUID:head.uuid,sourcePadUUIDs:Object.fromEntries(Object.keys(PADS).map(id=>[id,source.by[id].uuid])),sourceBodyVisible:vis(source.root),historyBodyVisible:vis(prior.root),refinedVisible:vis(refined),selected:state.selected,pending:state.pending,links:state.links,headLocal:mode==="prior"?null:head.position.toArray(),headRest:rest.toArray(),dryVerticalGapM:mode==="prior"?null:cap.min.y-padMax,sourceBox:bounds(source.root),historyBox:bounds(prior.root),couponBox:bounds(coupon),pathVisibility:Object.fromEntries(Object.entries(paths).map(([k,o])=>[k,{uuid:o.uuid,visible:vis(o)}])),pendingVisibility:Object.fromEntries(Object.entries(pendingMarkers).map(([k,o])=>[k,vis(o)])),mode}}
 apply(null);return Object.freeze({root,source,prior,refined,head,coupon,labels,paths,pendingMarkers,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]})
}
