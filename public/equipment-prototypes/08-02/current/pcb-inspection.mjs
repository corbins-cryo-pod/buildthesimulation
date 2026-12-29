// Optional read-only source demonstration in the existing scene/renderer.
// Source geometry is NOT the current carrier, a mounted die, a bond,
// a qualified seat or a second instrument. All 3D distances remain metres.
import {artwork64D} from '../../../simulations/foundry/cleanroom-64d-artwork.js';
import {pcb64D} from '../../../simulations/foundry/cleanroom-64d-pcb-artwork.js';
import {sourceDry64D,nominal64DPlanPair,dieToDisplayPlanUm,pcbToDisplayPlanUm,BOARD_FR4_UM} from '../../../simulations/foundry/cleanroom-64d-pcb-plan.js';
import {createNominal64DBoardMesh} from '../../../simulations/foundry/cleanroom-64d-pcb-mesh.js';
import {sourceDie64D} from '../../../simulations/foundry/cleanroom-64d-die-artwork.js';
import {createDieSourceInspection,DIE_VIEWS} from './die-inspection.mjs';

const UM=1e-6,GUIDE_UM=2,INSPECTION_LAYER=19;
const pcbViews=new Set(['top','bottom','oblique','landing','connector']);
const inspectionScenes=new WeakSet();
const flashRect=(center,size)=>{const [x,y]=center,[w,h]=size;return [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];};
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const sourceLanding=channel=>pcb64D.landings.find(l=>l.side===(channel<=32?'L':'R')&&l.row===(channel<=32?channel:65-channel));
const sourceDrillChannel=d=>{const l=pcb64D.landings.find(l=>same(l.drillCenterUm,d.centerUm));return l?(l.side==='L'?l.row:65-l.row):null;};
export const SOURCE_INSPECTION_LAYER=INSPECTION_LAYER;

export function createSourceInspection(T,scene,{onPick=()=>{},invalidate=()=>{}}={}){
 if(typeof onPick!=='function'||typeof invalidate!=='function')throw TypeError('Source inspection callbacks must be functions.');
 if(!scene?.isScene)throw TypeError('Supply the existing Three scene.');
 if(inspectionScenes.has(scene))throw Error('One source demonstration per existing scene.');
 const group=new T.Group();group.name='08-02 · nominal 64D source-design demonstration (not the specimen)';group.visible=false;
 const camera=new T.OrthographicCamera(-.02,.02,.02,-.02,.00005,.1);camera.layers.set(INSPECTION_LAYER);
 const resources=new Set(),own=o=>(resources.add(o),o),ray=new T.Raycaster();ray.layers.set(INSPECTION_LAYER);
 let board,die=null,disposed=false,active=false,design='pcb',mode='top',pcbMode='top',dieMode='top',face='top',channel=1,aspect=1,topMask=true,bottomMask=true,drillOnly=false,dieMask=true,themeDark=false,lastPick=null,pair=nominal64DPlanPair(channel,face),bounds,fit;
 const lights=[];inspectionScenes.add(scene);
 function dispose(){
  if(disposed)return;disposed=true;active=false;inspectionScenes.delete(scene);
  const errors=[],attempt=fn=>{try{fn();}catch(e){errors.push(e);}};
  attempt(()=>group.removeFromParent());for(const l of lights)attempt(()=>l.removeFromParent());
  if(board)attempt(()=>board.dispose());if(die)attempt(()=>die.dispose());
  for(const r of resources)attempt(()=>r.dispose());resources.clear();
  for(const c of [...group.children])attempt(()=>group.remove(c));
  if(errors.length)throw new AggregateError(errors,'Source inspection cleanup failed.');
 }
 try{
 const pcbRoot=new T.Group();pcbRoot.name='Independent nominal PCB reference and reticle plan guides';group.add(pcbRoot);
 board=createNominal64DBoardMesh(T);pcbRoot.add(board.group);
 const overlay=new T.Group();overlay.name='Complete five-record reticle plan projection · display offset only; no mounted die, bonds or verified Z';pcbRoot.add(overlay);
 const ink=own(new T.LineBasicMaterial({color:0xe5c48b,depthTest:true})),mark=own(new T.LineBasicMaterial({color:0xffedb7,depthTest:true})),
  plan=own(new T.LineDashedMaterial({color:0xffedb7,dashSize:30*UM,gapSize:18*UM,depthTest:true}));
 function vertex(p,y,mapping=dieToDisplayPlanUm){const [x,z]=mapping(p);return new T.Vector3(x*UM,y*UM,z*UM);}
 function rings(polys,y,mapping,material,parent=overlay){
  const points=[];for(const poly of polys)for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length];if(!same(p,q))points.push(vertex(p,y,mapping),vertex(q,y,mapping));
  }
  const line=new T.LineSegments(own(new T.BufferGeometry().setFromPoints(points)),material);parent.add(line);return line;
 }
 rings([sourceDie64D.outline.polygonUm,...artwork64D.bondOpeningPolysUm],GUIDE_UM,dieToDisplayPlanUm,ink);
 function setPositions(line,points){line.geometry.setFromPoints(points);line.geometry.computeBoundingBox();line.geometry.computeBoundingSphere();}
 const selectedOpening=new T.LineLoop(own(new T.BufferGeometry().setFromPoints(Array.from({length:4},()=>new T.Vector3()))),mark);overlay.add(selectedOpening);
 const selectedLanding=new T.LineLoop(own(new T.BufferGeometry().setFromPoints(Array.from({length:4},()=>new T.Vector3()))),mark);overlay.add(selectedLanding);
 const separation=new T.Line(own(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()])),plan);overlay.add(separation);
 const selectedConnector=new T.LineLoop(own(new T.BufferGeometry().setFromPoints(Array.from({length:4},()=>new T.Vector3()))),mark);pcbRoot.add(selectedConnector);
 const drillReticle=new T.LineLoop(own(new T.BufferGeometry().setFromPoints(Array.from({length:32},()=>new T.Vector3()))),mark);pcbRoot.add(drillReticle);drillReticle.visible=false;
 function selectedGeometry(){
  const l=sourceLanding(channel),y=face==='top'?GUIDE_UM:-BOARD_FR4_UM-GUIDE_UM;
  setPositions(selectedOpening,artwork64D.bondOpeningPolysUm[channel-1].map(p=>vertex(p,GUIDE_UM,dieToDisplayPlanUm)));
  setPositions(selectedLanding,flashRect(l.centerUm,pcb64D.sourceGeometry.apertures.D17.sizeUm).map(p=>vertex(p,GUIDE_UM,pcbToDisplayPlanUm)));
  setPositions(separation,[pair.dieDisplayUm,pair.boardDisplayUm].map(p=>new T.Vector3(p[0]*UM,GUIDE_UM*UM,p[1]*UM)));separation.computeLineDistances();
  setPositions(selectedConnector,flashRect(l.connectorCenterUm,pcb64D.sourceGeometry.apertures.D11.sizeUm).map(p=>vertex(p,y,pcbToDisplayPlanUm)));
 }
 function applyLayers(){
  pcbRoot.visible=design==='pcb';if(die){die.group.visible=design==='die';if(design==='die')die.apply({mode,channel,mask:dieMask,lastPick});}
  const front=mode!=='bottom'&&(mode!=='connector'||face==='top');
  overlay.visible=!drillOnly&&front;selectedConnector.visible=!drillOnly&&(mode==='connector'||(front&&face==='top')||(!front&&face==='bottom'));
  board.setMaskVisible('top',!drillOnly&&topMask);board.setMaskVisible('bottom',!drillOnly&&bottomMask);
  for(const o of board.group.children)if((o.userData?.planarArtwork&&o.userData.role!=='nominal-mask-surface')||o.userData?.role==='nominal-mask-boundary')o.visible=!drillOnly;
  const d=lastPick?.kind==='source-dry-drill-opening'?lastPick:null;drillReticle.visible=!!d&&drillOnly;
  if(drillReticle.visible){const [x,z]=d.displayCenterUm,y=d.layer==='top'?GUIDE_UM:-BOARD_FR4_UM-GUIDE_UM;
   setPositions(drillReticle,Array.from({length:32},(_,i)=>{const a=2*Math.PI*i/32,r=d.diameterUm/2;return new T.Vector3((x+r*Math.cos(a))*UM,y*UM,(z+r*Math.sin(a))*UM);}));
  }
 }
 function fitCamera(){
  const bottom=mode==='bottom'||design==='pcb'&&mode==='connector'&&face==='bottom';
  const reading=design==='die'&&['marks','baseMarks'].includes(mode);
  const dir=mode==='oblique'?new T.Vector3(.48,1,.68).normalize():new T.Vector3(0,bottom?-1:1,0);
  let target=design==='die'?die.target(mode,channel):mode==='bottom'?new T.Box3().setFromObject(board.group,true):bounds.clone();
  if(design==='pcb'&&mode==='landing'){const pts=[pair.dieDisplayUm,pair.boardDisplayUm].map(p=>new T.Vector3(p[0]*UM,0,p[1]*UM));target=new T.Box3().setFromPoints(pts).expandByVector(new T.Vector3(.00032,.00002,.00032));}
  if(design==='pcb'&&mode==='connector'){const l=sourceLanding(channel),pts=[l.connectorCenterUm,l.viaCenterUm].map(p=>vertex(p,face==='top'?0:-BOARD_FR4_UM,pcbToDisplayPlanUm));target=new T.Box3().setFromPoints(pts).expandByVector(new T.Vector3(.00055,.00002,.00055));}
  const center=target.getCenter(new T.Vector3());camera.position.copy(center).addScaledVector(dir,.04);camera.up.set(reading?1:0,0,reading?0:-1);camera.lookAt(center);camera.updateMatrixWorld(true);
  const points=[];for(const x of [target.min.x,target.max.x])for(const y of [target.min.y,target.max.y])for(const z of [target.min.z,target.max.z])points.push(new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
  const hx=Math.max(...points.map(p=>Math.abs(p.x))),hy=Math.max(...points.map(p=>Math.abs(p.y))),half=Math.max(hx/aspect,hy,design==='die' ? .000008 : .00014)/.85;
  camera.left=(reading?1:-1)*half*aspect;camera.right=(reading?-1:1)*half*aspect;camera.bottom=-half;camera.top=half;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  fit=Object.freeze({fieldWidthMm:2*half*aspect*1000,fieldHeightMm:2*half*1000,center:Object.freeze(center.toArray()),bounds:Object.freeze([Object.freeze(target.min.toArray()),Object.freeze(target.max.toArray())]),viewedLayer:bottom?'bottom':'top',...(reading?{sourceReadingProjection:'Author GDS plan reading orientation; reflected display projection only, unchanged metric source geometry.'}:{})});
 }
 function setSelection(nextChannel,nextFace,{retainPick=false}={}){
  const p=nominal64DPlanPair(nextChannel,nextFace);if(disposed||!p)return false;
  channel=nextChannel;face=nextFace;pair=p;if(!retainPick)lastPick=null;selectedGeometry();applyLayers();fitCamera();invalidate();return true;
 }
 function setDesign(next){
  if(disposed||!['pcb','die'].includes(next))return false;if(next===design)return true;
  const prior={design,mode,lastPick};let created=null;
  try{
   if(next==='die'&&!die){
    created=createDieSourceInspection(T);created.group.traverse(o=>o.layers.set(INSPECTION_LAYER));created.theme(themeDark);group.add(created.group);die=created;
   }
   design=next;mode=design==='pcb'?pcbMode:dieMode;lastPick=null;applyLayers();fitCamera();invalidate();return true;
  }catch(error){
   design=prior.design;mode=prior.mode;lastPick=prior.lastPick;
   if(created){die=null;try{created.dispose();}catch(cleanup){applyLayers();fitCamera();invalidate();throw new AggregateError([error,cleanup],'Source die view unavailable; cleanup failed.',{cause:error});}}
   applyLayers();fitCamera();invalidate();throw error;
  }
 }
 function setView(next){
  if(disposed||!(design==='pcb'?pcbViews.has(next):DIE_VIEWS.includes(next)))return false;
  mode=next;if(design==='pcb')pcbMode=next;else {dieMode=next;if(['marks','baseMarks'].includes(next))dieMask=false;}
  lastPick=null;applyLayers();fitCamera();invalidate();return true;
 }
 function setMask(layer,value){if(disposed||design!=='pcb'||typeof value!=='boolean'||!['top','bottom'].includes(layer))return false;
  if(layer==='top')topMask=value;else bottomMask=value;lastPick=null;applyLayers();invalidate();return true;}
 function setDrillOnly(value){if(disposed||design!=='pcb'||typeof value!=='boolean')return false;drillOnly=value;lastPick=null;applyLayers();invalidate();return true;}
 function setDieMask(value){if(disposed||design!=='die'||typeof value!=='boolean')return false;dieMask=value;lastPick=null;applyLayers();invalidate();return true;}
 function viewport(width,height){if(disposed||![width,height].every(v=>Number.isFinite(v)&&v>0))return false;aspect=width/height;fitCamera();invalidate();return true;}
 function setActive(value){if(disposed||typeof value!=='boolean')return false;active=value;group.visible=value;for(const l of lights)l.visible=value;invalidate();return true;}
 function theme(dark){themeDark=dark;ink.color.setHex(dark?0xf2ce91:0x9d6b27);mark.color.setHex(dark?0xfff1c7:0xffe3a0);plan.color.copy(mark.color);die?.theme(dark);invalidate();}
 function pickDrill(){
  // A drill is a void, not a hit on a metal barrel. Intersect the nearest
  // source opening plane and reject any actual solid wall before the plane.
  const dir=ray.ray.direction,layer=dir.y<0?'top':'bottom',y=layer==='top'?0:-BOARD_FR4_UM*UM;
  if(Math.abs(dir.y)<1e-8)return null;
  const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3());if(!point)return null;
  const distance=point.distanceTo(ray.ray.origin);
  if(ray.intersectObject(board.substrate,false).some(h=>h.distance<distance-1e-8))return null;
  const d=pcb64D.sourceGeometry.drills.find(d=>{const [x,z]=pcbToDisplayPlanUm(d.centerUm);return Math.hypot(point.x/UM-x,point.z/UM-z)<=d.diameterUm/2-1e-5;});
  return d?Object.freeze({kind:'source-dry-drill-opening',layer,sourceDrillId:d.id,sourceTool:d.tool,sourceCoordinateOrdinal:d.sourceCoordinateOrdinal,displayCenterUm:Object.freeze(pcbToDisplayPlanUm(d.centerUm)),diameterUm:d.diameterUm,channel:sourceDrillChannel(d),face,operationQualified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,pickScope:'Nominal source opening plane through a drill void; not a barrel or plated via.'}):null;
 }
 function pickNDC(x,y,{notify=true}={}){
  if(disposed||!active||![x,y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1))return null;
  group.updateWorldMatrix(true,true);camera.updateMatrixWorld(true);ray.setFromCamera(new T.Vector2(x,y),camera);
  const result=design==='die'?die.pickRay(ray,face):drillOnly?pickDrill():board.pickRay(ray,face);
  if(notify){lastPick=result;applyLayers();if(result&&result.channel!==null)setSelection(result.channel,face,{retainPick:true});onPick(result);invalidate();}
  return result;
 }
 // Genuine ray-verified locator, not a declared source hit.
 function witnessPoint(kind,id){
  if(!active||disposed)return null;
  let p,expected;const layer=fit.viewedLayer;
  if(design==='die'){const hit=die.witness(kind,id);if(!hit)return null;p=hit.point;expected=hit.expect;}
  else if(kind==='drill'){const d=pcb64D.sourceGeometry.drills.find(d=>d.id===id);if(!d||!drillOnly)return null;p=vertex(d.centerUm,layer==='top'?0:-BOARD_FR4_UM,pcbToDisplayPlanUm);expected=r=>r?.sourceDrillId===id;}
  else {if(!Number.isInteger(id)||id<1||id>64)return null;const l=sourceLanding(id);if(!l)return null;
   if(kind==='landing'&&layer==='top'){p=vertex(l.centerUm,0,pcbToDisplayPlanUm);expected=r=>r?.channel===id&&r.selectedSourceRole==='D17 intended landing';}
   else if(kind==='connector'){p=vertex(l.connectorCenterUm,layer==='top'?0:-BOARD_FR4_UM,pcbToDisplayPlanUm);expected=r=>r?.channel===id&&r.selectedSourceRole==='D11 connector land';}
   else return null;
  }
  const ndc=p.project(camera);if(![ndc.x,ndc.y].every(v=>Math.abs(v)<=1)||!expected(pickNDC(ndc.x,ndc.y,{notify:false})))return null;
  return {x:ndc.x,y:ndc.y};
 }
 const ambient=new T.HemisphereLight(0xfff5e6,0x666b60,1.5),key=new T.DirectionalLight(0xfff5e2,2),under=new T.DirectionalLight(0xfff5e2,1.7);
 key.position.set(.02,.03,.02);under.position.set(-.015,-.028,.018);lights.push(ambient,key,under);for(const l of lights){l.layers.set(INSPECTION_LAYER);l.visible=false;scene.add(l);}
 group.traverse(o=>o.layers.set(INSPECTION_LAYER));scene.add(group);
 selectedGeometry();bounds=new T.Box3().setFromObject(pcbRoot,true);applyLayers();fitCamera();
 return Object.freeze({group,camera,setActive,isActive:()=>active&&!disposed,setSelection,setDesign,setView,setMask,setDrillOnly,setDieMask,viewport,theme,pickNDC,witnessPoint,dispose,
  audit:()=>disposed?null:Object.freeze({active,design,mode,pcbMode,dieMode,face,channel,topMask,bottomMask,drillOnly,dieMask,lastPick,pair,fit,unitScale:group.scale.toArray(),sourceCoverage:design==='die'?die.scope.coverage:sourceDry64D.coverage,dieScope:design==='die'?die.scope:null,dieSelection:design==='die'?sourceDie64D.channels[channel-1]:null,dieReferenceLoaded:!!die,visibleModels:Object.freeze({pcb:active&&pcbRoot.visible,die:active&&die?.group.visible===true}),dieVisibility:design==='die'?die.visibility():null,
   guideDisplayOffsetUm:GUIDE_UM,actualRegisteredPose:null,actualEndpointDeltaZUm:null,operationQualified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,sceneLayer:INSPECTION_LAYER})});
 }catch(error){try{dispose();}catch(cleanup){throw new AggregateError([error,cleanup],'Source inspection construction failed.',{cause:error});}throw error;}
}
