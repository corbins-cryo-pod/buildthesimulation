import * as T from 'three';
// Original authored direct and separately installed historical model only.
// Rigid historical display datum and fictional marker seating are explicitly
// display adaptations; no scale change, new geometry, connection or hardware.
export const ASSETS=Object.freeze(['direct','history']),VIEWS=Object.freeze(['whole','front','rear','side','front-left','front-right','board']);
export const HISTORY_OFFSET=Object.freeze([0,-.928,.6155000044107437]);
export const DRY_SEAT=Object.freeze([-.042999982833862305,.0056999995722435415,-.0010000020265579224]);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const need=(c,m)=>{if(!c)throw Error(m)};
const finite=a=>a.length===3&&a.every(Number.isFinite);
const exact=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return {min:b.min.toArray(),max:b.max.toArray(),center:b.getCenter(new T.Vector3()).toArray(),size:b.getSize(new T.Vector3()).toArray()}};
function glbJSON(buffer){const b=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer),d=new DataView(b.buffer,b.byteOffset,b.byteLength);need(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===b.length&&d.getUint32(16,true)===0x4e4f534a,'Original GLB container unavailable');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,20+d.getUint32(12,true))))}
function sourceNodes(g,raw,count,matrices=false){
 need(g?.scene&&g.parser?.associations instanceof Map&&raw.nodes.length===count&&raw.meshes.length===count,'Original source roster unavailable');
 const nodes=new Map();
 for(const [o,a]of g.parser.associations){
  if(!Number.isInteger(a.nodes))continue;
  const n=raw.nodes[a.nodes];need(n&&Number.isInteger(n.mesh)&&a.nodes>=0&&a.nodes<count&&!nodes.has(a.nodes)&&o.isMesh&&o.geometry?.attributes?.position,'Original mesh association unavailable');
  if(matrices){need(n.matrix?.length===16&&n.matrix.every(Number.isFinite),'Original historical authored matrix absent');o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false;need(exact(o.matrix.elements,n.matrix),'Original historical matrix unavailable')}
  else need(!n.matrix,'Unexpected direct matrix');
  nodes.set(a.nodes,{object:o,name:n.name,index:a.nodes,mesh:n.mesh});
 }
 need(nodes.size===count&&g.scene.children.length===count&&[...nodes.values()].every(v=>v.object.parent===g.scene),'Original source node count or hierarchy changed');
 return nodes;
}
export function buildRig(direct,historical,directBytes,historyBytes,manifest,picks){
 const rawD=glbJSON(directBytes),rawH=glbJSON(historyBytes),dn=sourceNodes(direct,rawD,93),hn=sourceNodes(historical,rawH,11,true);
 need(manifest.units==='m'&&manifest.axes==='+X local right, +Y vertical, +Z toward operator'&&manifest.bytes===821876&&manifest.meshes===93&&manifest.triangles===15976&&manifest.board.separate===true&&manifest.board.electricalConnection===false&&JSON.stringify(manifest.board.mockSlots)===JSON.stringify(['round','square'])&&JSON.stringify(manifest.nominalCabinetMm)===JSON.stringify([432,121,286]),'Original documentary geometry identity unavailable');
 const root=new T.Group();root.name='Original AM2100 sources — dry board separate';const historicalAnchor=new T.Group();historicalAnchor.name='Historical shell datum translation only';historicalAnchor.position.fromArray(HISTORY_OFFSET);
 root.add(direct.scene,historicalAnchor);historicalAnchor.add(historical.scene);
 const tags=new WeakMap(),names=new Map([...dn.values()].map(v=>[v.name,v.object]));
 for(const a of dn.values()){const p=picks[a.name];tags.set(a.object,freeze({asset:'direct',index:a.index,mesh:a.mesh,originalName:a.name,kind:p?'board':a.index>=84?'board-static':'static',action:p?.action??null,value:p?.id??null}))}
 for(const a of hn.values())tags.set(a.object,freeze({asset:'history',index:a.index,mesh:a.mesh,originalName:a.name,kind:'historical-static',action:null,value:null}));
 need(Object.keys(picks).length===6&&Object.keys(manifest.interaction).length===6&&Object.keys(picks).every(n=>names.has(n)&&manifest.interaction[n].action===picks[n].action),'Original board action/source map changed');
 for(const n of Object.keys(picks)){const b=bounds(names.get(n)),r=manifest.interaction[n];need(finite(b.min)&&finite(b.max)&&b.min.every((v,i)=>Math.abs(v-r.boundsMinM[i])<1e-7)&&b.max.every((v,i)=>Math.abs(v-r.boundsMaxM[i])<1e-7),'Original board anchor bounds changed')}
 const directShell=bounds(dn.get(0).object),historicalShell=bounds(hn.get(9).object);
 need(dn.get(0).name==='Nominal_enclosure'&&hn.get(9).name==='Browser batch · Blue-gray original bent shell'&&Math.abs(directShell.center[0]-historicalShell.center[0])<1e-14&&Math.abs(directShell.center[2]-historicalShell.center[2])<1e-14&&Math.abs(directShell.min[1]-historicalShell.min[1])<1e-14,'Original historical rigid datum changed');
 const markers={};const contact={};
 for(const k of ['round','square']){
  const prefix=k[0].toUpperCase()+k.slice(1),o=names.get(prefix+'_sim_token'),r=names.get(prefix+'_recess'),park=o.position.clone(),a=bounds(o),b=bounds(r);
  const offset=[b.center[0]-a.center[0],b.max[1]-a.min[1],b.center[2]-a.center[2]];
  need(exact(offset,DRY_SEAT),'Original dry geometric placement changed');
  markers[k]={o,park,seat:park.clone().add(new T.Vector3().fromArray(offset))};
  contact[k]=freeze({marker:a,recess:b,offset:offset.slice(),park:park.toArray(),seat:markers[k].seat.toArray()});
 }
 let asset='direct';
 function selectAsset(key){need(ASSETS.includes(key),'Unknown original source');asset=key;direct.scene.visible=key==='direct';historicalAnchor.visible=key==='history';root.updateMatrixWorld(true)}
 function pose(board){
  for(const k of ['round','square']){const m=markers[k];need(board.placed[k]===null||board.placed[k]===(k==='round'?'R-TEAL':'S-AMBER'),'Invalid original marker state');m.o.position.copy(board.placed[k]?m.seat:m.park)}
  root.updateMatrixWorld(true);
 }
 function nearest(ray){
  const source=asset==='direct'?direct.scene:historicalAnchor;
  if(!root.visible||!source.visible)return null;
  const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
  for(const h of ray.intersectObject(source,true)){
   if(!visible(h.object))continue;
   const tag=tags.get(h.object);need(tag&&tag.asset===asset,'Unexpected source geometry hit');
   return {...tag,sourceUUID:h.object.uuid,faceIndex:h.faceIndex,distance:h.distance,world:h.point.toArray()};
  }
  return null;
 }
 selectAsset('direct');
 return {root,direct:direct.scene,historical:historical.scene,historicalAnchor,selectAsset,pose,nearest,contact:freeze(contact),get asset(){return asset}};
}
// Predeclared metric inspection fields, independent of source bounds or
// viewport. Shared cabinet comparison retains exactly the same world scale.
export function fixedView(asset,view){
 need(ASSETS.includes(asset)&&VIEWS.includes(view)&&(asset==='direct'||view!=='board'),'Unknown original inspection view');
 const v={whole:{eye:[.48,.32,.90],target:[.097,.0605,.012],height:.78},front:{eye:[0,.0605,1],target:[0,.0605,0],height:.54},rear:{eye:[0,.085,-1],target:[0,.0605,0],height:.54},side:{eye:[-1,.13,.02],target:[0,.0605,0],height:.54},'front-left':{eye:[-.108,.066,1],target:[-.108,.066,0],height:.27},'front-right':{eye:[.108,.066,1],target:[.108,.066,0],height:.27},board:{eye:[.326,.30,.34],target:[.326,.02,.082],height:.24}};
 return freeze({...v[view],near:.001,far:5});
}
