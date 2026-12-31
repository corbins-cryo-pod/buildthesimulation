// Exact original local GLB primitive data and separate richer installed
// historical drawing. Rigid datum only; no scale, graft, instrument actuation.
export const ASSETS=Object.freeze(['direct','history']);
export const VIEWS=Object.freeze(['whole','front','rear','side','top','oculars','controls','ruler','focus']);
export const HISTORY_OFFSET=Object.freeze([-.010,-.887,.981]);
export const DIRECT_NODES=Object.freeze(['base','stage','column','carriage','zoom_body','objective','focus_collar','binocular','oculars','aux_control','zoom_control','feet','ruler','fiducial']);
export const EXPECTED=Object.freeze({direct:Object.freeze({nodes:14,draws:32,triangles:5216,vertices:11464}),history:Object.freeze({nodes:170,draws:170,triangles:18708,vertices:20440})});
const need=(q,m)=>{if(!q)throw Error(m)},freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const ACTIONS=Object.freeze({oculars:'view',zoom_control:'cycle',ruler:'center'});
const NAMES=Object.freeze({base:'Base silhouette',stage:'Stage outline',column:'Support column',carriage:'Carriage outline',zoom_body:'Zoom housing',objective:'Objective exterior',focus_collar:'Fixed focus collar',binocular:'Binocular housing',oculars:'Original oculars — read ideal diagram',aux_control:'Passive auxiliary panel',zoom_control:'Original virtual zoom selector',feet:'Fixed feet',ruler:'Original inert ruler — diagram origin',fiducial:'Raised inert reference fiducial'});
export function parseGLB(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(b.buffer,b.byteOffset,b.byteLength);
 need(b.length>=28&&d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===b.length&&d.getUint32(16,true)===0x4e4f534a,'Original GLB header changed');
 const n=d.getUint32(12,true);need(n+28<=b.length&&d.getUint32(24+n,true)===0x004e4942&&n+28+d.getUint32(20+n,true)===b.length,'Original GLB chunk changed');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,20+n))),bin=b.subarray(28+n);
 need(j.asset.version==='2.0'&&j.buffers.length===1&&j.buffers[0].byteLength<=bin.length&&!j.buffers[0].uri&&!(j.images?.length)&&!(j.textures?.length),'Unexpected original source asset dependency');
 return {j,bin};
}
export function sourceAccessor(doc,i){
 const {j,bin}=doc,a=j.accessors[i],v=j.bufferViews[a.bufferView],count={SCALAR:1,VEC2:2,VEC3:3}[a.type],size={5123:2,5126:4}[a.componentType];
 need(v&&v.buffer===0&&!a.sparse&&!a.normalized&&count&&size&&Number.isSafeInteger(a.count)&&a.count>0,'Unsupported original source accessor');
 const stride=v.byteStride??count*size,offset=(v.byteOffset??0)+(a.byteOffset??0);
 need(stride>=count*size&&offset>=0&&offset+(a.count-1)*stride+count*size<=bin.length&&offset+(a.count-1)*stride+count*size<=(v.byteOffset??0)+v.byteLength,'Original accessor outside source buffer');
 const data=new Uint8Array(a.count*count*size);
 for(let k=0;k<a.count;k++)data.set(bin.subarray(offset+k*stride,offset+k*stride+count*size),k*count*size);
 const arr=size===2?new Uint16Array(data.buffer):new Float32Array(data.buffer);
 need(size===2||arr.every(Number.isFinite),'Nonfinite original source geometry');
 return {arr,count,itemSize:count};
}
function decode(T,bytes,key){
 const source=parseGLB(bytes),{j}=source,expected=EXPECTED[key],history=key==='history';
 need(j.nodes.length===expected.nodes&&j.meshes.length===expected.nodes&&j.scenes.length===1&&j.scenes[0].nodes.length===j.nodes.length&&j.scenes[0].nodes.every((n,i)=>n===i),'Original root/node roster changed');
 if(!history)need(j.nodes.every((n,i)=>n.name===DIRECT_NODES[i]),'Original direct names changed');
 const root=new T.Group();root.name=history?'Exact distinct historical documentary V12':'Exact original interactive inert V12';const tags=new Map(),nodes=[],meshes=[];
 const materials=j.materials.map(m=>{
  const p=m.pbrMetallicRoughness,c=p.baseColorFactor;
  need(c?.length===4&&c.every(Number.isFinite)&&c[3]===1&&!m.alphaMode&&!p.baseColorTexture&&!p.metallicRoughnessTexture,'Unexpected original material');
  const out=new T.MeshStandardMaterial({color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide});
  if(m.emissiveFactor){out.emissive.setRGB(...m.emissiveFactor);out.emissiveIntensity=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1}
  out.name=m.name;return out;
 });
 let vertices=0,triangles=0;
 for(let i=0;i<j.nodes.length;i++){
  const n=j.nodes[i],group=new T.Group();group.name=n.name;
  need(n.mesh===i&&!n.children?.length&&!n.rotation&&!n.scale,'Original source transform changed');
  if(history){need(n.matrix?.length===16&&n.matrix.every(Number.isFinite)&&!n.translation,'Original historical raw matrix missing');group.matrix.fromArray(n.matrix);group.matrixAutoUpdate=false}
  else {need(!n.matrix&&n.translation?.length===3&&n.translation.every(Number.isFinite),'Original direct translation missing');group.position.fromArray(n.translation)}
  root.add(group);nodes.push(group);
  const pp=j.meshes[n.mesh].primitives;
  for(let k=0;k<pp.length;k++){
   const p=pp[k],g=new T.BufferGeometry();
   need((p.mode??4)===4&&Number.isInteger(p.indices)&&Number.isInteger(p.material)&&p.attributes.POSITION!==undefined&&p.attributes.NORMAL!==undefined&&Object.keys(p.attributes).every(x=>['POSITION','NORMAL','TEXCOORD_0'].includes(x)),'Original primitive attributes changed');
   for(const [src,dst]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[src]!==undefined){const a=sourceAccessor(source,p.attributes[src]);need(a.arr instanceof Float32Array&&a.itemSize===(src==='TEXCOORD_0'?2:3),'Original vertex accessor changed');g.setAttribute(dst,new T.BufferAttribute(a.arr,a.itemSize))}
   const ix=sourceAccessor(source,p.indices);need(ix.arr instanceof Uint16Array&&ix.itemSize===1&&ix.arr.length%3===0&&ix.arr.every(x=>x<g.attributes.position.count),'Original indexed topology changed');
   g.setIndex(new T.BufferAttribute(ix.arr,1));g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materials[p.material]);mesh.name=n.name+' · original primitive '+k;group.add(mesh);meshes.push(mesh);
   const tag=freeze({asset:key,nodeIndex:i,index:i,primitive:k,originalName:n.name,label:history?'Historical '+n.name:(NAMES[n.name]??n.name),source:true,authored:false,action:history?null:(ACTIONS[n.name]??null),value:null});tags.set(mesh,tag);
   vertices+=g.attributes.position.count;triangles+=ix.arr.length/3;
  }
 }
 need(meshes.length===expected.draws&&vertices===expected.vertices&&triangles===expected.triangles,'Original geometry inventory changed');
 return {root,nodes,meshes,tags,source,materials,counts:freeze({nodes:nodes.length,draws:meshes.length,vertices,triangles})};
}
export function buildRig(T,directBytes,historyBytes,interaction){
 need(interaction?.triangles===5216&&interaction.draws===32&&interaction.nodes===14&&interaction.bytes===328472&&interaction.unit==='m'&&interaction.anchors?.zoom_control?.action==='cycle'&&interaction.anchors?.oculars?.action==='view'&&interaction.anchors?.ruler?.action==='center'&&!interaction.anchors?.focus_collar?.action,'Original source action manifest changed');
 const direct=decode(T,directBytes,'direct'),historical=decode(T,historyBytes,'history'),root=new T.Group(),historicDatum=new T.Group();
 root.name='Original source and separate historical V12 documentary comparison';historicDatum.name='Historical rigid bottom and stage-center datum only';historicDatum.position.fromArray(HISTORY_OFFSET);historicDatum.add(historical.root);root.add(direct.root,historicDatum);
 let asset='direct';
 function selectAsset(k){need(ASSETS.includes(k),'Unknown original source');asset=k;direct.root.visible=k==='direct';historicDatum.visible=k==='history';root.updateMatrixWorld(true)}
 function nearest(ray){
  const d=asset==='direct'?direct:historical,source=asset==='direct'?direct.root:historicDatum;
  if(!root.visible||!source.visible)return null;
  const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
  for(const h of ray.intersectObject(source,true)){if(!visible(h.object))continue;const tag=d.tags.get(h.object);need(tag&&tag.asset===asset,'Unexpected source ray');return {...tag,sourceUUID:h.object.uuid,faceIndex:h.faceIndex,distance:h.distance,world:h.point.toArray()}}
  return null;
 }
 const bounds=o=>{o.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(o,true);return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new T.Vector3()).toArray()}};
 selectAsset('direct');const sourceBounds=freeze({direct:bounds(direct.root),history:bounds(historicDatum)});
 return {root,direct,historical,historicDatum,selectAsset,nearest,sourceBounds,get asset(){return asset}};
}
// Common whole-body metric settings (same exact camera, no adaptive bounds).
// Named landmark macros use fixed same horizontal widths but explicit separate
// authored target centers for differently sized original documentary bodies.
export function fixedView(asset,name){
 need(ASSETS.includes(asset)&&VIEWS.includes(name),'Unknown source inspection view');
 const common={
 whole:{eye:[.63,.62,.90],target:[0,.255,.020],width:.94},
 front:{eye:[0,.255,.90],target:[0,.255,.020],width:.79},
 rear:{eye:[0,.255,-.90],target:[0,.255,.020],width:.79},
 side:{eye:[.90,.255,.020],target:[0,.255,.020],width:.79},
 top:{eye:[0,1.10,.020001],target:[0,.255,.020],width:.68}
 };
 const macroDirect={oculars:{target:[0,.325,.12],width:.18},controls:{target:[.09,.214,.095],width:.14},ruler:{target:[0,.064,.079],width:.038},focus:{target:[-.084,.226,.043],width:.14}};
 const macroHistory={oculars:{target:[0,.445,.16],width:.18},controls:{target:[.109,.283,.111],width:.14},ruler:{target:[0,.073,.079],width:.038},focus:{target:[-.106,.288,-.027],width:.14}};
 let v=common[name];if(!v){const t=(asset==='direct'?macroDirect:macroHistory)[name];const delta=name==='ruler'?[.025,.06,.14]:name==='focus'?[-.25,.03,.15]:[.060,.045,.28];v={...t,eye:t.target.map((a,i)=>a+delta[i])};}
 return freeze({...v,near:.00004,far:5});
}
