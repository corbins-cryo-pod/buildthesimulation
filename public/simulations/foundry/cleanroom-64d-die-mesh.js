// One optional nominal source die, in native metres and the exact shared
// reticle plan frame. Not a fabricated sample, carrier, mounted plane,
// process result, conductive connection, or independent instrument.
// Existing historical artwork/teaching geometry and all 64D pairs are unchanged.
import {artwork64D,source64D,channelMapping64D} from './cleanroom-64d-artwork.js';
import {sourceDie64D} from './cleanroom-64d-die-artwork.js';
import {dieToDisplayPlanUm,displayToDiePlanUm} from './cleanroom-64d-pcb-plan.js';

const UM=1e-6;
const ensure=(ok,message)=>{if(!ok)throw Error(message);};
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const rect=(p,size)=>{const [x,z]=p,[w,h]=size;return [[x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2]];};
const ringArea2=P=>Math.abs(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1]},0));
const matches=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const A=artwork64D,D=sourceDie64D,S=A.sitesUm.map(p=>rect(p,A.siteOpeningUm)),B=A.bondOpeningPolysUm;
const allWindows=S.concat(B);
const thicknessUm=D.publishedNominal.siliconDeviceLayerUm;
ensure(D.schema==='bts.masmanidis.64d.nominal-reticle-die.v1'&&D.source.sha256===source64D.reticleSha256&&D.source.commit===source64D.upstreamCommit&&matches(D.source.originDb,source64D.originDb),'Exact source die provenance mismatch.');
ensure(D.coverage.selectedSourceLayer2Records===5&&D.outline.recordIds.length===5&&D.outline.polygonUm.length===23&&D.channels.length===64&&D.unassignedMarks.length===31&&allWindows.length===128,'Incomplete exact source die artwork.');
ensure(Math.abs(ringArea2(D.outline.polygonUm)/2-D.outline.areaUm2)<1e-6,'Corrected source outline area differs.');
for(const c of D.channels){const i=c.channel-1,m=channelMapping64D(c.channel);
 ensure(m?.siteRecord===c.siteOpeningRecordId&&m.bondRecord===c.bondOpeningRecordId&&Math.abs(ringArea2(A.metalPolysUm[i])*1e6-c.metalAreaTwiceDbu2)<.1,'Exact source signal/opening record mismatch.');}

export const sourceDryDie64D=freeze({
 schema:'bts.masmanidis.64d.nominal-source-die-view.v1',source: D.source,sourceMarkText:D.sourceMarkText,
 coordinateFrame:'Exact shared reticle plan: +display X=reticle Z, +display Z=−reticle X; mesh units metres.',
 siliconDeviceLayerUm:thicknessUm,metalStackNominalUm:D.publishedNominal.metalStackUm,insulationLayerApproxUm:D.publishedNominal.insulationLayerApproxUm,
 publishedMaterialSource:D.publishedNominal.source,publishedMaterialSourceUrl:D.publishedNominal.sourceUrl,
 displayPlane:'Nominal silicon top is Y=0 for this independent die view only. Metal and insulation opening artwork are coplanar source-design surfaces using visual polygon offsets, not an invented layer stack or actual contact heights.',
 coverage:D.coverage,outlineRecordIds:D.outline.recordIds,sourceOutlineAreaUm2:D.outline.areaUm2,
 actualFabricatedDie:null,actualRegisteredPose:null,actualEndpointDeltaZUm:null,actualMetalHeightUm:null,actualAdhesiveThicknessUm:null,actualInsulationGeometry:null,
 operationQualified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,seatQualified:false,allowed:'nominal source-design inspection only',
});

function shapeFor(T,ring){
 const shape=new T.Shape();ring.forEach((p,i)=>{const [x,z]=dieToDisplayPlanUm(p);shape[i?'lineTo':'moveTo'](x,-z);});shape.closePath();return shape;
}
function planeTriangles(T,outer,holes,positions){
 // Triangulate in source µm, not a pre-scaled, near-degenerate 0.4 µm
 // interconnect geometry. Emit only exact source vertices in native metres.
 const contour=outer.map(p=>new T.Vector2(...p)),cut=holes.map(r=>r.map(p=>new T.Vector2(...p)));
 const triangles=T.ShapeUtils.triangulateShape(contour,cut),vertices=contour.concat(...cut);let area2=0;
 for(const face of triangles){
  const points=face.map(i=>vertices[i]),[a,b,c]=points;
  const cross=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(Math.abs(cross)<1e-12)continue;
  area2+=Math.abs(cross);
  // Mapping to +X=Zlayout, +Z=-Xlayout reverses the top-facing
  // winding relative to the native X/Z plane. Ensure +Y normals.
  for(const q of cross<0?points:[a,c,b]){
   const [x,z]=dieToDisplayPlanUm([q.x,q.y]);positions.push(x*UM,0,z*UM);
  }
 }
 const expect=ringArea2(outer)-holes.reduce((s,h)=>s+ringArea2(h),0);
 ensure(Math.abs(area2-expect)<Math.max(1e-7,expect*1e-10),'Source plane triangulation changes exact source area.');
 return area2;
}
function makePlane(T,positions,own){
 const g=own(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function pointInRect(P,p){
 // All 128 verified GDS openings are rectangles aligned to the native
 // source frame. Numerical tie is 0.00001 µm for Float32/ray projection only,
 // not a fabrication tolerance or enlargement of the actual opening.
 const lo=[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1]))],hi=[Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))];
 return p.every((v,i)=>v>=lo[i]-1e-5&&v<=hi[i]+1e-5);
}

export function createNominal64DDieMesh(T,{showMask=true,showMetal=true}={}){
 if(typeof showMask!=='boolean'||typeof showMetal!=='boolean')throw TypeError('Choose boolean source plane visibility.');
 const group=new T.Group();group.name='64D short · exact nominal source die design only';
 group.userData={sourceDryDie64D,role:'nominal-die-source-dry',readOnly:true,actualRegisteredPose:null,actualEndpointDeltaZUm:null,operationQualified:false};
 const owned=new Set(),own=r=>(owned.add(r),r),byMesh=new Map();let disposed=false;
 function dispose(){
  if(disposed)return;disposed=true;const errors=[],attempt=fn=>{try{fn();}catch(e){errors.push(e);}};
  attempt(()=>group.removeFromParent());for(const r of owned)attempt(()=>r.dispose());owned.clear();byMesh.clear();
  for(const c of [...group.children])attempt(()=>group.remove(c));
  if(errors.length)throw new AggregateError(errors,'Nominal source die cleanup failed.');
 }
 try{
 const silicon=own(new T.MeshStandardMaterial({color:0x45463f,roughness:.65,metalness:.1,side:T.DoubleSide})),
  metal=own(new T.MeshStandardMaterial({color:0xc5a478,roughness:.43,metalness:.6,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})),
  insulator=own(new T.MeshStandardMaterial({color:0x77766a,roughness:.78,metalness:0,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 // Source profile, with both exact nonzero shoulder addenda. Extrude
 // in source µm before conversion to metres; no bevel/etch bias guessed.
 const bodyGeometry=own(new T.ExtrudeGeometry(shapeFor(T,D.outline.polygonUm),{depth:thicknessUm,bevelEnabled:false}));
 bodyGeometry.rotateX(-Math.PI/2);bodyGeometry.translate(0,-thicknessUm,0);bodyGeometry.scale(UM,UM,UM);bodyGeometry.computeBoundingBox();bodyGeometry.computeBoundingSphere();
 const body=new T.Mesh(bodyGeometry,silicon);body.name='Nominal 21 µm source silicon device layer; full five-record profile';
 body.userData={role:'nominal-silicon-device-layer',sourceRecordIds:D.outline.recordIds,nominalSiliconThicknessUm:thicknessUm,actualFabricatedThicknessUm:null};group.add(body);
 function batch(role,items){
  const positions=[],ranges=[];let first=0;
  for(const item of items){
   const before=positions.length;const area2=planeTriangles(T,item.polygon,[],positions),count=(positions.length-before)/9;
   ensure(Number.isInteger(count)&&count>0,'Empty source metal plane record.');
   ranges.push(freeze({...item.evidence,first,count,areaUm2:area2/2}));first+=count;
  }
  const mesh=new T.Mesh(makePlane(T,positions,own),metal);mesh.name=role;
  mesh.userData=freeze({role,layer:1,sourcePlane:true,nominalStackUm:D.publishedNominal.metalStackUm.total,actualMetalHeightUm:null,recordRanges:ranges,triangleCount:first,noMeasuredContinuity:true});
  mesh.visible=showMetal;byMesh.set(mesh,mesh.userData);group.add(mesh);return mesh;
 }
 const routes=batch('Nominal 64 neural route polygons',D.channels.map(c=>({polygon:A.metalPolysUm[c.channel-1],evidence:{channel:c.channel,sourceRecordIds:c.metalFragmentRecordIds,siteOpeningRecordId:c.siteOpeningRecordId,bondOpeningRecordId:c.bondOpeningRecordId}})));
 const marks=batch('Unassigned source marking polygons',D.unassignedMarks.map(r=>({polygon:r.polygonUm,evidence:{channel:null,sourceRecordIds:[r.recordId]}})));
 const maskPositions=[],maskArea=planeTriangles(T,D.outline.polygonUm,allWindows,maskPositions)/2;
 const mask=new T.Mesh(makePlane(T,maskPositions,own),insulator);mask.name='Nominal negative insulation opening artwork · 64 recording and 64 bond openings';
 mask.userData=freeze({role:'nominal-insulation-opening-artwork',layer:3,sourcePlane:true,areaUm2:maskArea,openingCount:128,actualInsulationGeometry:null,
  sourceRecordIds:D.channels.flatMap(c=>[c.siteOpeningRecordId,c.bondOpeningRecordId])});mask.visible=showMask;group.add(mask);
 const visible=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
 function visibleHit(hit,raycaster){
  if(!hit?.object||!visible(hit.object)||raycaster?.layers&&!raycaster.layers.test(hit.object.layers))return false;
  const spec=hit.object.material,m=Array.isArray(spec)?spec[hit.face?.materialIndex]:spec;
  return !!m&&m.visible!==false&&!(m.transparent&&m.opacity<=0);
 }
 function record(hit,face){
  const r=byMesh.get(hit.object);
  if(!r||!Number.isInteger(hit.faceIndex)||hit.faceIndex<0||hit.faceIndex>=r.triangleCount)return null;
  const entry=r.recordRanges.find(q=>hit.faceIndex>=q.first&&hit.faceIndex<q.first+q.count);if(!entry)return null;
  const local=group.worldToLocal(hit.point.clone()),plan=displayToDiePlanUm([local.x/UM,local.z/UM]);
  const common={kind:entry.channel===null?'source-die-unassigned-metal':'source-die-neural-metal-artwork',channel:entry.channel,face,
   selectedLayer:1,sourceRecordIds:entry.sourceRecordIds,displayPlanUm:[local.x/UM,local.z/UM],reticlePlanUm:plan,sourceReticleSha256:D.source.sha256,
   actualRegisteredPose:null,actualEndpointDeltaZUm:null,actualMetalHeightUm:null,operationQualified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,seatQualified:false,allowed:'nominal source-design inspection only'};
  if(entry.channel===null)return freeze({...common,authorConnectorChannel:null,intanAcquisitionZero:null,manufacturerPin:null,selectedOpening:null,sourceOpeningRecordId:null,sourceRole:'unassigned pattern/marking, not a neural channel'});
  const ch=entry.channel,i=ch-1,m=channelMapping64D(ch,face);
  const opening=pointInRect(S[i],plan)?'site':pointInRect(B[i],plan)?'bond':null;
  return freeze({...common,authorConnectorChannel:m.connectorPin,intanAcquisitionZero:m.amplifierZero,manufacturerPin:null,selectedOpening:opening,
   sourceOpeningRecordId:opening==='site'?entry.siteOpeningRecordId:opening==='bond'?entry.bondOpeningRecordId:null,
   sourceRole:opening?'nominal source opening over its design metal':'nominal source metal route; not an exposed or measured conductor'});
 }
 function pickRay(raycaster,face='top'){
  if(disposed||!raycaster?.intersectObject||!['top','bottom'].includes(face)||!visible(group))return null;
  group.updateWorldMatrix(true,true);
  const hits=raycaster.intersectObject(group,true).filter(h=>visibleHit(h,raycaster)&&(h.object===body||h.object===mask||byMesh.has(h.object)));
  const solid=hits.find(h=>h.object===body),blocked=hits.find(h=>h.object===mask),metalHits=hits.filter(h=>byMesh.has(h.object));if(!metalHits.length)return null;
  const depth=metalHits[0].distance,tie=1e-8; // source-plane numerical tie, not a fabrication clearance.
  if(blocked&&blocked.distance<=depth+tie)return null;
  if(solid&&solid.distance<depth-tie)return null;
  if(solid&&solid.distance<=depth+tie){
   if(!solid.face?.normal||!raycaster.ray?.direction)return null;
   const n=solid.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(solid.object.matrixWorld));
   if(n.dot(raycaster.ray.direction)>1e-9)return null;
  }
  return record(metalHits[0],face);
 }
 function setMaskVisible(value){if(disposed||typeof value!=='boolean')return false;mask.visible=value;return true;}
 function setMetalVisible(value){if(disposed||typeof value!=='boolean')return false;routes.visible=marks.visible=value;return true;}
 return Object.freeze({group,body,mesh:role=>disposed?null:role==='silicon'?body:role==='routes'?routes:role==='marks'?marks:role==='mask'?mask:null,setMaskVisible,setMetalVisible,pickRay,dispose,scope:sourceDryDie64D});
 }catch(error){try{dispose();}catch(cleanup){throw new AggregateError([error,...(cleanup instanceof AggregateError?cleanup.errors:[cleanup])],'Nominal source die construction and cleanup failed.',{cause:error});}throw error;}
}
