// Disposable opt-in QA observer. Never writes instrument state or drives input.
import {Matrix4,Raycaster,Vector3} from 'three'
export const SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
export const ROW=[9.26,2.0217,.34,.35,-0.11920999999999982,1.4300000000000002,.9]
export const SOURCE_MATRIX=[.9929023852438993,0,.1189323406362693,0,0,1,0,0,-.1189323406362693,0,.9929023852438993,0,9.260004373968329,.9000000175928438,2.0216993045829197,1]
export const SOURCE_GRAM=[1.0000000482722462,1,1.0000000482722462,0,0,0,1.0000000482722462]
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const near=(a,b,t=1e-9)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<t)
const arr=v=>v.toArray()
const rayData=r=>({origin:arr(r.ray.origin),direction:arr(r.ray.direction)})
function basis(m){const a=new Vector3(...m.slice(0,3)),b=new Vector3(...m.slice(4,7)),c=new Vector3(...m.slice(8,11))
 return [a.dot(a),b.dot(b),c.dot(c),a.dot(b),a.dot(c),b.dot(c),a.clone().cross(b).dot(c)]}
export function sourceMatrixValid(matrix){const m=matrix?.elements
 return near(m,SOURCE_MATRIX)&&near(basis(m),SOURCE_GRAM)}
function correctFixture(run){const s=run?.setup,a=run?.padMap
 return run?.sampleId==='package-fanout-01'&&run.revision===0&&run.operations?.length===0&&s?.power===true&&s.mounted===true&&s.phase==='loop'&&s.panel?.mode==='semi'&&s.panel.channel===1&&s.pendingProgram?.channel===1&&s.pendingProgram?.loopUm===160&&s.apex===160&&s.turnDeg===90&&eq(s.ids,['PAD-A','PAD-B'])&&eq(s.grossOffset,[0,0])&&near(s.offset,[0,250])&&
  a?.sampleId===run.sampleId&&a.units==='um'&&eq(a.pads?.map(p=>[p.id,p.centerUm,p.sizeUm]),[['PAD-A',[0,0,0],[200,180]],['PAD-B',[500,0,0],[200,180]]])&&
  eq(a.keepouts,[{id:'LID',minUm:[200,-50],maxUm:[300,50],topUm:115}])&&run.events?.at(-1)?.action==='release'&&run.events.at(-1).ok===true&&run.events.at(-1).phaseBefore==='search1'&&run.events.at(-1).phaseAfter==='loop'&&run.events.at(-1).revisionAfter===0
}
export function projectedMouseDrag({handle,ray,run,pose,action}){
 if(!correctFixture(run)||!pose?.cycleReady||!pose.stageReady||pose.holding!==null||pose.cycleOwner!=='tracked'||handle.cycleOwner==null||handle.holding!=null||action?.type!=='mouseDrag'||action.surface!=='Multi_Mouse'||!sourceMatrixValid(handle.group.matrixWorld)||handle.rig.root!==handle.group)return null
 const matrix=handle.group.matrixWorld.clone(),inv=matrix.clone().invert()
 const drag=handle.rig.beginMouseDrag(ray,run.setup.offset)
 if(!drag||!near(arr(drag.plane.normal),[0,1,0])||!near(arr(drag.origin).slice(1,2),[-drag.plane.constant])||!near(drag.offset,run.setup.offset))return null
 // Exact fixture spacing 500um, native 6um per um mouse displacement:
 // +3mm source-local Z produces -500um fine stage Z, with actual 10um rounding.
 const localDelta=new Vector3(0,0,.003)
 const worldDelta=localDelta.clone().applyMatrix4(matrix).sub(new Vector3().setFromMatrixPosition(matrix))
 const target=new Raycaster(ray.ray.origin.clone().add(worldDelta),ray.ray.direction.clone(),ray.near,ray.far)
 const localRay=target.ray.clone().applyMatrix4(inv),point=localRay.intersectPlane(drag.plane,new Vector3())
 if(!point||!near(arr(point.clone().sub(drag.origin)),arr(localDelta),1e-12))return null
 const step=handle.rig.mouseDragStep(target,drag,run.setup.offset)
 if(!eq(step,[0,-500])||!sourceMatrixValid(handle.group.matrixWorld)||!near(matrix.elements,handle.group.matrixWorld.elements))return null
 return {sourceSurface:action.surface,sourceAction:action.type,matrix:matrix.elements.slice(),inverse:inv.elements.slice(),
  plane:{normal:arr(drag.plane.normal),constant:drag.plane.constant},startLocal:arr(drag.origin),targetLocal:arr(point),
  localDelta:arr(localDelta),worldDelta:arr(worldDelta),start:rayData(ray),target:rayData(target),
  padIds:run.setup.ids.slice(),padSpacingUm:500,currentFine:run.setup.offset.slice(),expectedFine:run.setup.offset.map((v,i)=>v+step[i]),
  actualRigPredictedStep:step,teachingMouseRatio:6,roundingUm:10}
}
function payloadWitness(handle){
 const payload=handle.rig.payload,root=handle.group
 if(!payload||!root)return null
 const ancestry=[];for(let n=payload;n;n=n.parent){ancestry.push(n);if(n===root)break}
 if(ancestry.at(-1)!==root||!ancestry.every(n=>n.visible))return null
 const rows=[]
 for(const o of payload.children){
  if(!o.isMesh||o.parent!==payload||!o.visible||!o.geometry?.attributes?.position)return null
  const p=o.geometry.attributes.position,idx=o.geometry.index
  if(p.count>10000||idx?.count>30000||!p.array.every(Number.isFinite))return null
  const accepted=o.name.startsWith('Accepted ribbon ')||o.name.startsWith('Accepted contact ')
  rows.push({name:o.name,position:arr(o.position),rotation:[o.rotation.x,o.rotation.y,o.rotation.z],
   vertexCount:p.count,indexCount:idx?.count??null,materialVisible:o.material?.visible===true,
   ...(accepted?{vertices:Array.from(p.array),indices:idx?Array.from(idx.array):null}:{} )})
 }
 return {attachedToSource:true,ancestorNames:ancestry.map(o=>o.name),rows}
}
function mechanismWitness(handle){
 const part=(key,name)=>{
  const o=handle.rig.parts?.[key];if(!o||o.name!==name||handle.group.getObjectByName(name)!==o)return null
  let n=o;while(n&&n!==handle.group)n=n.parent
  return n===handle.group?{name,position:arr(o.position),parent:o.parent?.name??null}:null
 }
 const stage=part('stage','Stage_XY'),mouse=part('mouse','Multi_Mouse')
 return stage&&mouse?{stage,mouse}:null
}
export function makeControllerObserver(){
 let ownerToken=null,ownerSerial=0,cycleToken=null,cycleSerial=0
 return ({handle,current,token,run,pose,ray,action})=>{
  // Only the actual unchanged installed layout and source donor can qualify.
  if(!handle||!current||current.placementMode!=='installed-owner'||current.operator?.tableId!=='custom:25'||!eq(current.row,ROW)||
   handle.owner!==token||token==null||handle.anchor.userData.modelSha256!==SOURCE||!sourceMatrixValid(handle.group.matrixWorld)||
   !pose||pose.readonly!==false||pose.visible!==true||handle.readonly!==false||!handle.anchor.visible)return null
  if(ownerToken!==token){ownerToken=token;ownerSerial++}
  const owner=handle.cycleOwner,holding=handle.holding
  if(owner!=null&&cycleToken!==owner){cycleToken=owner;cycleSerial++}
  const projected=ray?projectedMouseDrag({handle,ray,run,pose,action}):null
  return {source:SOURCE,placement:{mode:current.placementMode,row:current.row.slice(),tableId:current.operator.tableId},
   ownerSerial,cycleSerial:owner==null?null:cycleSerial,heldByCycle:holding!=null&&holding===owner,holding:holding!=null,
   matrix:handle.group.matrixWorld.elements.slice(),gram:basis(handle.group.matrixWorld.elements),sourceBasisResidual:SOURCE_GRAM[0]-1,
   phase:run?.setup?.phase??null,revision:run?.revision??null,payload:payloadWitness(handle),mechanism:mechanismWitness(handle),observedDrag:projected}
 }
}
export function referenceDrag(receipt,rigMatrix,inv){
 if(!receipt||!Array.isArray(receipt.start?.origin)||!Array.isArray(receipt.target?.origin))return null
 const convert=r=>({origin:arr(new Vector3(...r.origin).applyMatrix4(inv)),direction:arr(new Vector3(...r.direction).transformDirection(inv))})
 const matrix=rigMatrix.elements.slice(),inverse=inv.elements.slice()
 if(!near(new Matrix4().fromArray(matrix).multiply(new Matrix4().fromArray(inverse)).elements,new Matrix4().elements))return null
 return {rigMatrix:matrix,rigInverse:inverse,start:convert(receipt.start),target:convert(receipt.target)}
}
