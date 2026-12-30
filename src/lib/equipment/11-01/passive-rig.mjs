import * as T from 'three';
// Exact original authored detached source and original separately installed
// cabinet. The sole display adaptation is a rigid historical datum and a
// clearly separate, removable non-hit-testable authorial count illustration.
export const ASSETS=Object.freeze(['direct','history']),VIEWS=Object.freeze(['whole','front','rear','left','right','top','cabinet','card']);
export const HISTORY_OFFSET=Object.freeze([.06199999898672104,-.928,.615]);
const need=(c,m)=>{if(!c)throw Error(m)};
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
const bounds=o=>{o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o,true);return {min:b.min.toArray(),max:b.max.toArray(),center:b.getCenter(new T.Vector3()).toArray(),size:b.getSize(new T.Vector3()).toArray()}};
const directBounds=freeze({whole:[[-.22949999570846558,0,-.052500002551823854],[.14949999749660492,.14250000193715096,.05550000071525574]],cabinet:[[-.025499999523162842,0,-.052500002551823854],[.14949999749660492,.05000000107975211,.05250000162050128]],panel:[[-.22049999982118607,.0495000034570694,.02649999991990626],[-.08749999850988388,.13050000369548798,.030500000109896064]]});
const translatedHistoryBounds=freeze([[-.025499999523162842,0,-.05251000076532364],[.14949999749660492,.05000000074505806,.05256500095129013]]);
function glbJSON(buffer){const b=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer),d=new DataView(b.buffer,b.byteOffset,b.byteLength);need(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===b.length&&d.getUint32(16,true)===0x4e4f534a,'Original GLB container unavailable');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,20+d.getUint32(12,true))))}
function sourceNodes(g,j,count,meshCount,history=false){
 need(g?.scene&&g.parser?.associations instanceof Map&&j.nodes.length===count&&j.meshes.length===meshCount,'Original source roster unavailable');
 const nodes=new Map();
 for(const [o,a]of g.parser.associations){
  if(!Number.isInteger(a.nodes))continue;
  const n=j.nodes[a.nodes];need(n&&a.nodes>=0&&a.nodes<count&&!nodes.has(a.nodes),'Original source node changed');
  const isMesh=Number.isInteger(n.mesh);need((o.isMesh===true)===isMesh,'Original mesh association mismatch');
  if(isMesh){const p=j.meshes[n.mesh].primitives;need(p.length===1&&o.geometry?.attributes?.position?.count===j.accessors[p[0].attributes.POSITION].count&&(Number.isInteger(p[0].indices)?o.geometry?.index?.count===j.accessors[p[0].indices].count:o.geometry?.index===null),'Original geometry/accessors changed')}
  if(history){need(n.matrix?.length===16&&n.matrix.every(Number.isFinite),'Original historical matrix unavailable');o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false;need(same(o.matrix.elements,n.matrix),'Historical original authored matrix unavailable')}
  else need(!n.matrix,'Unexpected original direct matrix');
  nodes.set(a.nodes,{object:o,name:n.name,index:a.nodes,mesh:isMesh?n.mesh:null});
 }
 need(nodes.size===count&&[...nodes.values()].filter(a=>a.mesh!==null).length===meshCount,'Original node/mesh count changed');
 const parents=new Map();j.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parents.set(c,i)));
 for(const [i,a]of nodes){const parent=parents.has(i)?nodes.get(parents.get(i)).object:g.scene;need(a.object.parent===parent,'Original source hierarchy changed')}
 return nodes;
}
function exactBounds(o,w){const b=bounds(o);need(same(b.min,w[0])&&same(b.max,w[1]),'Original geometry bounds changed');return b}
const counts=freeze([[1,3,4],[2,6,8],[0,0,0]]),labels=Object.freeze(['Circle','Square','Diamond']),cards=Object.freeze(['REFERENCE','DOUBLE','EMPTY']);
function symbol(ctx,x,y,k){
 ctx.beginPath();if(k===0)ctx.arc(x,y,8,0,Math.PI*2);else if(k===1)ctx.rect(x-8,y-8,16,16);else {ctx.moveTo(x,y-9);ctx.lineTo(x+9,y);ctx.lineTo(x,y+9);ctx.lineTo(x-9,y);ctx.closePath()}ctx.fill();
}
export function drawDetachedIllustration(ctx,r){
 const i=cards.indexOf(r.cardId);
 need(i>=0&&r.archiveId==='DORIC-DETACHED-ARITHMETIC-001'&&r.kind==='synthetic-abstract-display'&&r.shareUnit==='dimensionless'&&r.marks?.length===3&&r.marks.every((m,k)=>m.symbol===labels[k]&&m.count===counts[i][k]&&m.share===(r.total?m.count/r.total:null))&&r.total===counts[i].reduce((a,b)=>a+b,0),'Invalid original detached count report');
 ctx.clearRect(0,0,640,370);ctx.fillStyle='#214854';ctx.fillRect(0,0,640,370);ctx.fillStyle='#f7edda';ctx.font='bold 36px serif';ctx.fillText(r.cardId,25,48);ctx.font='20px sans-serif';ctx.fillText('DETACHED SYMBOL ARCHIVE',25,84);
 ctx.strokeStyle='#9bb5b7';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(25,100);ctx.lineTo(615,100);ctx.stroke();
 for(let k=0;k<3;k++){const m=r.marks[k],y=144+62*k;ctx.fillStyle='#f7edda';ctx.font='bold 25px sans-serif';ctx.fillText(m.symbol,25,y+6);ctx.fillStyle=['#e1c17a','#a8d6ce','#f5b29b'][k];for(let j=0;j<m.count;j++)symbol(ctx,218+31*j,y,k);ctx.fillStyle='#f7edda';ctx.textAlign='right';ctx.fillText(String(m.count),615,y+6);ctx.textAlign='left'}
 ctx.fillStyle='#f7edda';ctx.font='bold 27px serif';ctx.fillText('TOTAL  '+r.total,25,340);ctx.textAlign='right';ctx.font='19px sans-serif';ctx.fillText(r.total?'UNIT-LESS COUNTS':'SHARES UNDEFINED',615,340);ctx.textAlign='left';
}
export function buildRig(direct,historical,directBytes,historyBytes,manifest,makeCanvas=()=>document.createElement('canvas')){
 const rawD=glbJSON(directBytes),rawH=glbJSON(historyBytes),dn=sourceNodes(direct,rawD,15,11),hn=sourceNodes(historical,rawH,8,8,true);
 need(manifest.schema==='bts.equipment.interaction.v1'&&manifest.equipmentId==='11-01'&&manifest.asset==='doric-ledd1.glb'&&manifest.frame.unit==='m'&&manifest.frame.up==='+Y'&&manifest.frame.front==='+Z'&&manifest.frame.placementAnchor==='bts_bench_anchor'&&Array.isArray(manifest.ports)&&manifest.ports.length===0&&JSON.stringify(manifest.actions)==='[{"action":"next","node":"detached_count_card_panel","label":"Show the next fixed arithmetic count card","sizeM":[0.133,0.081,0.036],"range":[0,2],"mode":"read-only"}]','Original no-port detached action manifest unavailable');
 need(dn.get(1).name===manifest.actions[0].node&&dn.get(4).name===manifest.parts.exhibit&&dn.get(13).name===manifest.parts.housing&&dn.get(11).name===manifest.parts.fixedControlVisual&&dn.get(12).name===manifest.parts.display,'Original documentary source names changed');
 const root=new T.Group();root.name='Original Doric LEDD_1 dormant source and separate count card';const historicalAnchor=new T.Group();historicalAnchor.name='Original installed historical cabinet — rigid datum only';historicalAnchor.position.fromArray(HISTORY_OFFSET);historicalAnchor.add(historical.scene);root.add(direct.scene,historicalAnchor);
 exactBounds(direct.scene,directBounds.whole);const cabin=exactBounds(dn.get(13).object,directBounds.cabinet),panel=exactBounds(dn.get(1).object,directBounds.panel),history=exactBounds(historicalAnchor,translatedHistoryBounds);
 const tags=new WeakMap();for(const a of dn.values())if(a.mesh!==null){const detached=[0,1,2,3].includes(a.index);tags.set(a.object,freeze({asset:'direct',index:a.index,mesh:a.mesh,originalName:a.name,kind:a.index===1?'card':detached?'card-static':'static',action:a.index===1?'next':null,value:null}))}
 for(const a of hn.values())tags.set(a.object,freeze({asset:'history',index:a.index,mesh:a.mesh,originalName:a.name,kind:'historical-static',action:null,value:null}));
 // Strict original panel front, not the housing, receives a separate
 // visual-only authored card surface. No source material or transform edit.
 const canvas=makeCanvas();canvas.width=640;canvas.height=370;const ctx=canvas.getContext('2d');need(ctx,'Detached count illustration unavailable');
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
 const artwork=new T.Mesh(new T.PlaneGeometry(.124,.072),new T.MeshBasicMaterial({map:texture,side:T.FrontSide,toneMapped:false}));artwork.name='Separate removable authored symbol illustration (not an original instrument control)';artwork.position.set(panel.center[0],panel.center[1],panel.max[2]+.0004);artwork.raycast=()=>{};root.add(artwork);
 let asset='direct',artworkEnabled=true,lastCard=null;
 function selectAsset(key){need(ASSETS.includes(key),'Unknown original source');asset=key;direct.scene.visible=key==='direct';historicalAnchor.visible=key==='history';artwork.visible=key==='direct'&&artworkEnabled;root.updateMatrixWorld(true)}
 function setArtwork(visible){need(typeof visible==='boolean','Invalid illustration visibility');artworkEnabled=visible;artwork.visible=asset==='direct'&&visible;}
 function pose(report){if(report.cardId!==lastCard){drawDetachedIllustration(ctx,report);texture.needsUpdate=true;lastCard=report.cardId}}
 function nearest(ray){
  const source=asset==='direct'?direct.scene:historicalAnchor;if(!root.visible||!source.visible)return null;
  const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
  for(const h of ray.intersectObject(source,true)){if(!visible(h.object))continue;const tag=tags.get(h.object);need(tag&&tag.asset===asset,'Unexpected non-source hit');return {...tag,sourceUUID:h.object.uuid,faceIndex:h.faceIndex,distance:h.distance,world:h.point.toArray()}}
  return null;
 }
 selectAsset('direct');
 return {root,direct:direct.scene,historical:historical.scene,historicalAnchor,artwork,artworkTexture:texture,selectAsset,setArtwork,pose,nearest,sourceBounds:freeze({cabinet:cabin,history,panel,whole:bounds(direct.scene)}),get asset(){return asset},get artworkEnabled(){return artworkEnabled}};
}
// Fixed horizontal metric fields, never fitted to a bounding box or viewport.
// Both sources share identical documentary comparison camera/field. Card
// macro belongs only to the separate authored direct source.
export function fixedView(asset,view){
 need(ASSETS.includes(asset)&&VIEWS.includes(view)&&(asset==='direct'||view!=='card'),'Unknown original inspection view');
 const v={whole:{eye:[.38,.27,.54],target:[-.04,.064,.01],width:.50},front:{eye:[.062,.065,.55],target:[.062,.025,0],width:.26},rear:{eye:[.062,.068,-.55],target:[.062,.025,0],width:.26},left:{eye:[-.48,.065,0],target:[.062,.025,0],width:.26},right:{eye:[.60,.065,0],target:[.062,.025,0],width:.26},top:{eye:[.062,.56,.10],target:[.062,.025,0],width:.26},cabinet:{eye:[.34,.24,.40],target:[.062,.025,0],width:.24},card:{eye:[-.154,.095,.50],target:[-.154,.090,.0285],width:.18}};
 return freeze({...v[view],near:.001,far:5});
}
