export const ASSETS=Object.freeze(['direct','history']);
export const VIEWS=Object.freeze(['whole','front','rear','side','top','stand','scanner','stage','desk','controls']);
export const HISTORY_OFFSET=Object.freeze([.0020002770423889,-.0000000190734863,1.54]);
export const EXPECTED=Object.freeze({direct:Object.freeze({nodes:164,sourceMeshes:13,materials:22,draws:162,triangles:37056,vertices:18624}),history:Object.freeze({nodes:198,sourceMeshes:59,materials:15,draws:198,triangles:49459,vertices:95085})});
const need=(q,m)=>{if(!q)throw Error(m)},freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const ACTIONS=Object.freeze({Workstation_monitor_screen:'cyclePlane',Workstation_stack_button:'measure',Inert_stack_window:'center'});
const NAMES=Object.freeze({Workstation_monitor_screen:'Original virtual section-plane playback screen',Workstation_stack_button:'Original inert stack measurement key',Inert_stack_window:'Original inert carrier window · restore center reference section',LSM_980_scan_base:'Closed documentary scan housing base',LSM_980_scan_cover:'Closed documentary scan housing cover',Fixed_stage:'Passive fixed specimen stage',Examiner_rear_tower:'Documentary upright stand',NLO_closed_auxiliary_housing:'Closed inactive auxiliary cabinet',Inactive_detector_housing:'Passive detector enclosure'});
const vector=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite);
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
 need(!j.extensionsUsed?.length&&!j.extensionsRequired?.length&&!j.skins?.length&&!j.animations?.length&&j.nodes.length===expected.nodes&&j.meshes.length===expected.sourceMeshes&&j.materials.length===expected.materials&&j.scenes.length===1&&(j.scene??0)===0,'Original node, material or dependency inventory changed');
 const root=new T.Group();root.name=history?'Exact distinct historical NLO geometry':'Exact original documentary NLO and inert stack control source';
 const tags=new Map(),nodes=[],meshes=[],materialCache=new Map(),geometryCache=new Map();
 const getMaterial=(i,flat)=>{
  const key=i+':'+flat;if(materialCache.has(key))return materialCache.get(key);
  const m=j.materials[i],p=m?.pbrMetallicRoughness,c=p?.baseColorFactor;
  need(vector(c,4)&&c.every(x=>x>=0&&x<=1)&&[p.roughnessFactor,p.metallicFactor].every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&(!m.alphaMode||m.alphaMode==='BLEND')&&Object.keys(m).every(k=>['name','pbrMetallicRoughness','alphaMode','doubleSided'].includes(k))&&Object.keys(p).every(k=>['baseColorFactor','metallicFactor','roughnessFactor'].includes(k)),'Unexpected original material');
  const out=new T.MeshStandardMaterial({color:new T.Color(c[0],c[1],c[2]),opacity:c[3],metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND',flatShading:flat});
  out.name=m.name;materialCache.set(key,out);return out;
 };
 function geometry(i,k,p){
  const key=i+':'+k;if(geometryCache.has(key))return geometryCache.get(key);
  const g=new T.BufferGeometry();
  need((p.mode??4)===4&&Number.isInteger(p.indices)&&Number.isInteger(p.material)&&p.attributes.POSITION!==undefined&&(!history||p.attributes.NORMAL!==undefined)&&Object.keys(p.attributes).every(x=>['POSITION','NORMAL','TEXCOORD_0'].includes(x)),'Original primitive attributes changed');
  for(const [src,dst]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[src]!==undefined){
   const a=sourceAccessor(source,p.attributes[src]);need(a.arr instanceof Float32Array&&a.itemSize===(src==='TEXCOORD_0'?2:3)&&(!g.attributes.position||a.arr.length/a.itemSize===g.attributes.position.count),'Original vertex accessor changed');g.setAttribute(dst,new T.BufferAttribute(a.arr,a.itemSize));
  }
  const ix=sourceAccessor(source,p.indices);need(ix.arr instanceof Uint16Array&&ix.itemSize===1&&ix.arr.length%3===0&&ix.arr.every(x=>x<g.attributes.position.count),'Original indexed topology changed');
  g.setIndex(new T.BufferAttribute(ix.arr,1));g.computeBoundingBox();g.computeBoundingSphere();geometryCache.set(key,g);return g;
 }
 let vertices=0,triangles=0;
 for(let i=0;i<j.nodes.length;i++){
  const n=j.nodes[i],group=new T.Group();need(typeof n.name==='string'&&n.name.length>0&&!n.skin&&!n.weights&&!n.camera,'Unexpected original node');group.name=n.name;nodes.push(group);
  if(history){need(vector(n.matrix,16)&&!n.translation&&!n.rotation&&!n.scale&&!n.children,'Original raw historical matrix missing');group.matrix.fromArray(n.matrix);group.matrixAutoUpdate=false}
  else{need(!n.matrix&&vector(n.translation,3)&&(!n.rotation||vector(n.rotation,4))&&(!n.scale||vector(n.scale,3)),'Original direct TRS changed');group.position.fromArray(n.translation);if(n.rotation)group.quaternion.fromArray(n.rotation);if(n.scale)group.scale.fromArray(n.scale)}
  if(n.mesh===undefined)continue;
  need(Number.isInteger(n.mesh)&&j.meshes[n.mesh]?.primitives?.length,'Original mesh identity changed');
  for(const [k,p]of j.meshes[n.mesh].primitives.entries()){
   const g=geometry(n.mesh,k,p),mesh=new T.Mesh(g,getMaterial(p.material,!g.attributes.normal));mesh.name=n.name+' · original primitive '+k;
   group.add(mesh);meshes.push(mesh);
   const label=history?'Historical '+n.name:(NAMES[n.name]??n.name.replaceAll('_',' '));
   tags.set(mesh,freeze({asset:key,nodeIndex:i,index:i,primitive:k,originalName:n.name,label,source:true,authored:false,action:history?null:(ACTIONS[n.name]??null),value:null}));
   vertices+=g.attributes.position.count;triangles+=g.index.count/3;
  }
 }
 const parents=new Set();
 for(const [i,n]of j.nodes.entries())for(const c of n.children??[]){need(Number.isSafeInteger(c)&&c>i&&c<nodes.length&&!parents.has(c),'Original hierarchy changed');parents.add(c);nodes[i].add(nodes[c])}
 const roots=j.scenes[0].nodes;need(Array.isArray(roots)&&roots.length+parents.size===nodes.length&&new Set(roots).size===roots.length&&roots.every(i=>Number.isInteger(i)&&i>=0&&i<nodes.length&&!parents.has(i)),'Original root roster changed');
 for(const i of roots)root.add(nodes[i]);
 if(!history)need(roots.length===1&&roots[0]===0&&j.nodes[0].name==='Assembly'&&j.nodes[1].name==='NLO_table_1800x1500'&&j.nodes[114].name==='Inert_stack_window'&&j.nodes[133].name==='LSM_980_scan_base'&&j.nodes[134].name==='LSM_980_scan_cover'&&j.nodes[160].name==='Workstation_monitor_screen'&&j.nodes[161].name==='Monitor_raster_datum'&&j.nodes[163].name==='Workstation_stack_button','Original action and datum identities changed');
 need(meshes.length===expected.draws&&vertices===expected.vertices&&triangles===expected.triangles,'Original geometry inventory changed');
 return {root,nodes,meshes,tags,source,counts:freeze({nodes:nodes.length,sourceMeshes:j.meshes.length,materials:j.materials.length,draws:meshes.length,vertices,triangles})};
}
export function buildRig(T,directBytes,historyBytes,interaction){
 need(interaction?.triangles===37056&&interaction.nodes===164&&interaction.bytes===47332&&interaction.units==='m'&&interaction.axes==='+Y up +Z front'&&interaction.hitTargets?.length===3&&interaction.hitTargets.every(t=>ACTIONS[t.node]===t.action)&&new Set(interaction.hitTargets.map(t=>t.node)).size===3,'Original source action manifest changed');
 const direct=decode(T,directBytes,'direct'),historical=decode(T,historyBytes,'history'),root=new T.Group(),historicDatum=new T.Group();
 root.name='Original documentary NLO and distinct historical geometry';historicDatum.name='Rigid historical optical table-center registration only';historicDatum.position.fromArray(HISTORY_OFFSET);historicDatum.add(historical.root);root.add(direct.root,historicDatum);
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
 const base=historical.nodes[60].getWorldPosition(new T.Vector3()),sourceBase=direct.nodes[1].getWorldPosition(new T.Vector3());
 need(historical.nodes[60].name==='12-06_·_NLO_table_1800x1500'&&base.distanceTo(sourceBase)<1e-12,'Original historical rigid table-center datum changed');
 return {root,direct,historical,historicDatum,selectAsset,nearest,sourceBounds,get asset(){return asset}};
}
// Whole comparison uses identical fixed metric camera coordinates for both
// original source assets. Macro landmarks are documentary, not hardware travel.
export function fixedView(asset,name){
 need(ASSETS.includes(asset)&&VIEWS.includes(name),'Unknown source inspection view');
 const target=[.132,.802,0],common={
 whole:{eye:[3.7,2.8,3.8],target,width:3.85,height:2.55},
 front:{eye:[.132,.802,4.0],target,width:3.15,height:2.05},
 rear:{eye:[.132,.802,-4.0],target,width:3.15,height:2.05},
 side:{eye:[4.0,.802,0],target,width:2.3,height:2.05},
 top:{eye:[.132,5.0,.00001],target,width:3.15,height:2.1}
 };
 const macros={
 stand:{target:[-.583,1.275,.05],delta:[.40,.27,.88],width:.72,height:.85},
 scanner:{target:[-.118,1.02,-.256],delta:[.52,.44,.85],width:.80,height:.62},
 stage:{target:[-.583,1.179,.112],delta:[.20,.25,.51],width:.38,height:.28},
 desk:{target:[1.026,1.0,-.037],delta:[.22,.11,.62],width:.66,height:.44},
 controls:asset==='direct'?{target:[1.237,.762,.138],delta:[.17,.18,.43],width:.23,height:.17}:{target:[-.207,.936,.393],delta:[.11,.25,.36],width:.25,height:.18}
 };
 let v=common[name];if(!v){const t=macros[name];v={...t,eye:t.target.map((x,i)=>x+t.delta[i])}}
 return freeze({...v,near:.0001,far:20});
}
