// One source-dry PCB mesh from the complete selected nominal Gerber layers.
// There is no instrument, host renderer, durable specimen, Z contact, wire,
// or physical qualification in this module. Three is supplied by the caller.
import {pcb64D} from './cleanroom-64d-pcb-artwork.js';
import {sourceDry64D,pcbToDisplayPlanUm,nominal64DPlanPair,BOARD_FR4_UM} from './cleanroom-64d-pcb-plan.js';
const UM=1e-6;
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const ensure=(ok,message)=>{if(!ok)throw new Error(message);};
const channelFor=p=>p.side==='L'?p.row:65-p.row;
const key=p=>p.join(',');
const byFinger=new Map(pcb64D.landings.map(l=>[key(l.centerUm),l])),byTerminal=new Map(pcb64D.landings.map(l=>[key(l.connectorCenterUm),l])),
 byVia=new Map(pcb64D.landings.map(l=>[key(l.viaCenterUm),l])),byRoute=new Map(pcb64D.landings.map(l=>[l.traceSourceRegion,l]));
const source=pcb64D.sourceGeometry,drillById=new Map(source.drills.map(d=>[d.id,d]));
ensure(drillById.size===65&&[byFinger,byTerminal,byVia,byRoute].every(m=>m.size===64),'Incomplete exact source geometry.');
function rectangle(center,size){const [x,y]=center,[w,h]=size;return [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];}
function openRing(points){const a=points.at(0),b=points.at(-1);return a[0]===b[0]&&a[1]===b[1]?points.slice(0,-1):points;}
function drawRing(path,points){openRing(points).forEach((p,i)=>{const [x,z]=pcbToDisplayPlanUm(p);path[i?'lineTo':'moveTo'](x*UM,-z*UM);});path.closePath();return path;}
function shapeFor(T,points,holes=[]){
 const shape=drawRing(new T.Shape(),points);
 for(const {centerUm,diameterUm} of holes){const [x,z]=pcbToDisplayPlanUm(centerUm),h=new T.Path();h.absarc(x*UM,-z*UM,diameterUm*UM/2,0,Math.PI*2,true);h.closePath();shape.holes.push(h);}
 return shape;
}
function flashPolygon(f){const a=source.apertures[f.apertureId];ensure(a?.shape==='rectangle','Selected source aperture changed.');return rectangle(f.centerUm,a.sizeUm);}
function sourceDrills(ids){return ids.map(id=>{const d=drillById.get(id);ensure(d,'Unknown source drill '+id);return d;});}
function surfaceTriangles(geom,layer,positions){
 geom.rotateX(-Math.PI/2);geom.translate(0,layer==='top'?0:-BOARD_FR4_UM*UM,0);
 const p=geom.attributes.position,index=geom.index,count=(index?.count??p.count)/3;
 ensure(Number.isInteger(count)&&count>0,'Missing source triangles.');
 for(let i=0;i<count;i++)for(const j of layer==='top'?[0,1,2]:[0,2,1]){
  const k=index?index.getX(i*3+j):i*3+j;positions.push(p.getX(k),p.getY(k),p.getZ(k));
 }
 return count;
}

export function createNominal64DBoardMesh(T,{maskGuide=true,showMasks=true}={}){
 if(typeof showMasks!=='boolean'||typeof maskGuide!=='boolean')throw TypeError('Choose boolean mask/guide visibility.');
 const group=new T.Group();group.name='64D nominal source-dry PCB · all selected source layers';
 group.userData={sourceDry64D,role:'nominal-pcb-source-dry',readOnly:true,actualRegisteredPose:null,actualEndpointDeltaZUm:null};
 const owned=new Set(),batches=new Map(),byMesh=new Map(),masks=new Map();let disposed=false;
 const own=o=>(owned.add(o),o);
 function dispose(){
  if(disposed)return;disposed=true;
  const errors=[],attempt=fn=>{try{fn();}catch(error){errors.push(error);}};
  attempt(()=>group.removeFromParent());
  for(const o of owned)attempt(()=>o.dispose());
  owned.clear();batches.clear();byMesh.clear();masks.clear();
  for(const child of [...group.children])attempt(()=>group.remove(child));
  if(errors.length)throw new AggregateError(errors,'Nominal PCB resource cleanup failed.');
 }
 function combinedFailure(error,cleanup,message){return new AggregateError([error,...(cleanup instanceof AggregateError?cleanup.errors:[cleanup])],message,{cause:error});}
 try{
 const material=own(new T.MeshStandardMaterial({color:0x393a35,roughness:.82,metalness:.03,side:T.DoubleSide})),
  metal=own(new T.MeshStandardMaterial({color:0xc5a478,roughness:.44,metalness:.54,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const outline=shapeFor(T,pcb64D.outlineUm,source.drills);
 // Published nominal 460 µm FR4 geometry; all 65 actual source drill
 // outlines, rendered polygonal circles; no measured copper/plated barrel.
 const substrateGeometry=own(new T.ExtrudeGeometry(outline,{depth:BOARD_FR4_UM*UM,bevelEnabled:false,curveSegments:24}));
 substrateGeometry.rotateX(-Math.PI/2);substrateGeometry.translate(0,-BOARD_FR4_UM*UM,0);substrateGeometry.computeBoundingBox();substrateGeometry.computeBoundingSphere();
 const substrate=new T.Mesh(substrateGeometry,material);substrate.name='Source outline · nominal 460 µm FR4, 65 source drill holes';
 substrate.userData={role:'nominal-fr4-substrate',thicknessEvidence:'published nominal',platingMeasured:false,drillCount:source.drills.length,drillRenderCurveSegments:24,actualThicknessUm:null};group.add(substrate);
 function shapeTriangles(shape,layer,positions){
  const geometry=new T.ShapeGeometry(shape,24);let count,failed=false,error;
  try{count=surfaceTriangles(geometry,layer,positions);}catch(e){failed=true;error=e;}
  try{geometry.dispose();}catch(cleanup){if(failed)throw combinedFailure(error,cleanup,'Temporary source shape failed to build and dispose.');throw cleanup;}
  if(failed)throw error;
  return count;
 }
 function batch(role,layer,items,shapeByRecord,landingByRecord,file){
  ensure(items.length>0,'Missing source records: '+layer+' '+role);
  const positions=[],ranges=[];let first=0;
  for(const f of items){
   const count=shapeTriangles(shapeByRecord(f),layer,positions),l=landingByRecord(f);
   if(['D17 intended landing','source routing polygon','D11 connector land','D12 via land'].includes(role))ensure(l,'Missing mapped source landing '+role);
   ranges.push(freeze({first,count,landingId:l?.id??null,channel:l?channelFor(l):null,
    sourceFile:file,sourceRegion:f.sourceRegion??null,sourceFlashOrdinal:f.sourceFlashOrdinal??null,apertureId:f.apertureId??null,
    drillCutIds:[...(f.drillCutIds??[])]}));first+=count;
  }
  const geometry=own(new T.BufferGeometry());geometry.setAttribute('position',new T.BufferAttribute(Float32Array.from(positions),3));geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,metal);mesh.name='Nominal '+layer+' '+role;
  mesh.userData={role,layer,sourceFile:file,planarArtwork:true,actualCopperFinishHeightUm:null,nominalOnly:true,sourceRecordCount:items.length,netMeasured:false};
  group.add(mesh);const record=freeze({role,layer,ranges,triangleCount:first});batches.set(layer+'/'+role,mesh);byMesh.set(mesh,record);
 }
 for(const layer of ['top','bottom']){
  const file=layer+'_copper.gbr',data=source.layers[file],flashes=d=>data.flashes.filter(f=>f.apertureId===d);
  const shapes=f=>shapeFor(T,flashPolygon(f),sourceDrills(f.drillCutIds));
  if(layer==='top'){
   batch('D17 intended landing',layer,flashes('D17'),shapes,f=>byFinger.get(key(f.centerUm)),file);
   batch('source routing polygon',layer,data.regions,f=>shapeFor(T,f.polygonUm,sourceDrills(f.drillCutIds)),f=>byRoute.get(f.sourceRegion),file);
  }else{
   batch('other copper regions · net unknown',layer,data.regions,f=>shapeFor(T,f.polygonUm,sourceDrills(f.drillCutIds)),()=>null,file);
  }
  batch('D11 connector land',layer,flashes('D11'),shapes,f=>byTerminal.get(key(f.centerUm)),file);
  batch('D12 via land',layer,flashes('D12'),shapes,f=>byVia.get(key(f.centerUm)),file);
  const other=data.flashes.filter(f=>!['D11','D12','D17'].includes(f.apertureId));
  batch('other copper flashes · net unknown',layer,other,shapes,()=>null,file);
 }
 // All source mask records are non-overlapping rectangular negative
 // openings. Plane overlays depict the artwork, not measured mask material
 // thickness or fabricated via tenting. Polygon offsets are for visibility.
 const maskMaterial=own(new T.MeshStandardMaterial({color:0x3f4737,roughness:.78,metalness:0,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 for(const layer of ['top','bottom']){
  const file=layer+'_solder_mask.gbr',data=source.layers[file],shape=shapeFor(T,pcb64D.outlineUm);
  ensure(data.polarity==='negative openings'&&data.openingOverlap===false&&!data.regions.length,'Unexpected source mask geometry.');
  for(const f of data.flashes)shape.holes.push(drawRing(new T.Path(),flashPolygon(f)));
  const positions=[];shapeTriangles(shape,layer,positions);
  const geometry=own(new T.BufferGeometry());geometry.setAttribute('position',new T.BufferAttribute(Float32Array.from(positions),3));geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,maskMaterial);mesh.name='Nominal '+layer+' soldermask artwork · negative source openings';mesh.visible=showMasks;
  mesh.userData={role:'nominal-mask-surface',layer,sourceFile:file,openingCount:data.flashes.length,planarArtwork:true,actualMaskThicknessUm:null,viaTentingKnown:false,sourcePolarity:data.polarity};
  group.add(mesh);masks.set(layer,mesh);
 }
 if(maskGuide){
  const points=rectangle(pcb64D.maskOpening.centerUm,pcb64D.maskOpening.sizeUm).map(p=>{const [x,z]=pcbToDisplayPlanUm(p);return new T.Vector3(x*UM,.1*UM,z*UM);});
  const guide=new T.LineLoop(own(new T.BufferGeometry().setFromPoints(points)),own(new T.LineBasicMaterial({color:0xe3c69b,transparent:true,opacity:.76})));
  guide.name='D18 common opening · source boundary guide';guide.userData={role:'nominal-mask-boundary',displayOffsetUm:.1,actualMaskThicknessUm:null,fullMaskRendered:true};group.add(guide);
 }
 const visible=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
 function visibleHit(hit,raycaster=null){
  if(!hit?.object||!visible(hit.object))return false;
  if(raycaster?.layers&&!raycaster.layers.test(hit.object.layers))return false;
  const spec=hit.object.material,m=Array.isArray(spec)?spec[hit.face?.materialIndex]:spec;
  return !!m&&m.visible!==false&&!(m.transparent&&m.opacity<=0);
 }
 function pick(hit,face='top'){
  if(disposed||!hit||!Number.isInteger(hit.faceIndex)||!['top','bottom'].includes(face)||!visibleHit(hit))return null;
  const record=byMesh.get(hit.object);if(!record||hit.faceIndex<0||hit.faceIndex>=record.triangleCount)return null;
  const item=record.ranges.find(r=>hit.faceIndex>=r.first&&hit.faceIndex<r.first+r.count);if(!item)return null;
  const evidence={selectedSourceRole:record.role,selectedLayer:record.layer,selectedSourceFile:item.sourceFile,
    selectedSourceRegion:item.sourceRegion,selectedSourceFlashOrdinal:item.sourceFlashOrdinal,selectedAperture:item.apertureId,selectedDrillCutIds:item.drillCutIds};
  if(item.channel!==null)return freeze({...nominal64DPlanPair(item.channel,face),...evidence});
  // The wide bottom copper and other flashes have source shape but no
  // proven net or selected neural channel. Never alias them to a route.
  return freeze({kind:'source-dry-unassigned-copper',channel:null,physicalLandingId:null,authorConnectorChannel:null,intanAcquisitionZero:null,manufacturerPin:null,face,
    sourceCommit:sourceDry64D.sourceCommit,pcbSha256:sourceDry64D.pcbSha256,actualRegisteredPose:null,actualEndpointDeltaZUm:null,
    operationQualified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,seatQualified:false,allowed:'dry source inspection only',...evidence});
 }
 function pickRay(raycaster,face='top'){
  if(disposed||!raycaster?.intersectObject||!['top','bottom'].includes(face)||!visible(group))return null;
  group.updateWorldMatrix(true,true);
  const maskSet=new Set(masks.values());
  const hits=raycaster.intersectObject(group,true).filter(h=>visibleHit(h,raycaster)&&(h.object===substrate||byMesh.has(h.object)||maskSet.has(h.object)));
  const solid=hits.find(h=>h.object===substrate),mask=hits.find(h=>maskSet.has(h.object)),copper=hits.filter(h=>byMesh.has(h.object));
  if(!copper.length)return null;
  const depth=copper[0].distance,tie=1e-8; // coplanar artwork numerical tie, not physical clearance.
  // Visible nominal mask closes the view even at the same display plane as
  // a buried source copper triangle. Hide that source layer explicitly for
  // inspection; no assumed physical via tenting or measured mask thickness.
  if(mask&&mask.distance<=depth+tie)return null;
  if(solid&&solid.distance<depth-tie)return null;
  if(solid&&solid.distance<=depth+tie){
   if(!solid.face?.normal||!raycaster.ray?.direction)return null;
   const worldNormal=solid.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(solid.object.matrixWorld));
   if(worldNormal.dot(raycaster.ray.direction)>1e-9)return null;
  }
  const nearest=copper.filter(h=>h.distance<=depth+tie);
  const preferred=nearest.find(h=>byMesh.get(h.object).role==='D17 intended landing')??
   nearest.find(h=>byMesh.get(h.object).role==='D11 connector land')??nearest[0];
  return pick(preferred,face);
 }
 function setMaskVisible(face,value){
  if(disposed||!masks.has(face)||typeof value!=='boolean')return false;
  masks.get(face).visible=value;return true;
 }
 return Object.freeze({group,substrate,mesh:(layer,role)=>disposed?null:batches.get(layer+'/'+role)??(role==='nominal-mask-surface'?masks.get(layer)??null:null),
  setMaskVisible,pick,pickRay,dispose,scope:sourceDry64D});
 }catch(error){try{dispose();}catch(cleanup){throw combinedFailure(error,cleanup,'Nominal PCB construction and cleanup failed.');}throw error;}
}

