import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Raycaster,Vector3,Plane,Mesh,BoxGeometry,MeshStandardMaterial} from 'three'
import {SOURCE,ROW,SOURCE_MATRIX,SOURCE_GRAM,sourceMatrixValid,projectedMouseDrag,makeControllerObserver,referenceDrag} from './controller-observe.mjs'
const fixture=()=>{
 const root=new Group(),payload=new Group(),anchor=new Group()
 root.matrixAutoUpdate=false;root.matrix.fromArray(SOURCE_MATRIX);root.updateMatrixWorld(true);anchor.userData.modelSha256=SOURCE
 root.add(payload);const stage=new Group(),mouse=new Group();stage.name='Stage_XY';mouse.name='Multi_Mouse';root.add(stage,mouse);const mesh=new Mesh(new BoxGeometry(.001,.001,.001),new MeshStandardMaterial());mesh.name='Tentative first ribbon contact PAD-A';payload.add(mesh)
 const localDir=new Vector3(.1,-1,.02).normalize(),o=new Vector3(.04,.42,.1).applyMatrix4(root.matrixWorld),dir=localDir.clone().transformDirection(root.matrixWorld)
 const ray=new Raycaster(o,dir,.035,2.3),token=Symbol('owner'),cycle=Symbol('right'),calls={begin:0,step:0}
 // Pure model of the exact frozen source rig method's readonly plane and rounding.
 // This is NOT the actual native rig/renderer/input, which only the real CI can prove.
 const rig={root,payload,parts:{stage,mouse},beginMouseDrag(r,offset){calls.begin++;const local=r.ray.clone().applyMatrix4(root.matrixWorld.clone().invert()),plane=new Plane(new Vector3(0,1,0),-.04);return {plane,origin:local.intersectPlane(plane,new Vector3()),offset:[...offset]}},
 mouseDragStep(r,drag,offset){calls.step++;const local=r.ray.clone().applyMatrix4(root.matrixWorld.clone().invert()),point=local.intersectPlane(drag.plane,new Vector3()),desired=[drag.offset[0]+(point.x-drag.origin.x)/.000006,drag.offset[1]-(point.z-drag.origin.z)/.000006];return desired.map((v,i)=>Math.round((v-offset[i])/10)*10)}}
 const handle={owner:token,cycleOwner:cycle,holding:null,group:root,anchor,rig,readonly:false}
 const run={sampleId:'package-fanout-01',revision:0,operations:[],padMap:{sampleId:'package-fanout-01',units:'um',pads:[{id:'PAD-A',centerUm:[0,0,0],sizeUm:[200,180]},{id:'PAD-B',centerUm:[500,0,0],sizeUm:[200,180]}],keepouts:[{id:'LID',minUm:[200,-50],maxUm:[300,50],topUm:115}]},
 setup:{power:true,mounted:true,phase:'loop',panel:{mode:'semi',channel:1},pendingProgram:{channel:1,loopUm:160},apex:160,turnDeg:90,ids:['PAD-A','PAD-B'],grossOffset:[0,0],offset:[1.5308084989341916e-14,250]},
 events:[{action:'release',ok:true,phaseBefore:'search1',phaseAfter:'loop',revisionAfter:0}]}
 const pose={visible:true,readonly:false,cycleReady:true,stageReady:true,holding:null,cycleOwner:'tracked'}
 return {handle,ray,run,pose,action:{type:'mouseDrag',surface:'Multi_Mouse'},current:{placementMode:'installed-owner',operator:{tableId:'custom:25'},row:[...ROW]},token,cycle,calls}
}
const near=(a,b,t=1e-9)=>a.every((v,i)=>Math.abs(v-b[i])<t)
test('exact source-world and source-specific Gram reject unrelated translation, scale and shear',()=>{
 assert.equal(sourceMatrixValid(new Matrix4().fromArray(SOURCE_MATRIX)),true)
 for(const [i,d] of [[0,1e-6],[12,1e-6],[6,1e-6]]){let a=[...SOURCE_MATRIX];a[i]+=d;assert.equal(sourceMatrixValid(new Matrix4().fromArray(a)),false)}
 assert.equal(sourceMatrixValid(new Matrix4()),false);assert.equal(sourceMatrixValid(null),false)
})
test('real Three vector/ray math translates +3mm source-local and only invokes readonly rig methods once',()=>{
 const f=fixture(),before=JSON.stringify(f.run),rayBefore=f.ray.ray.origin.toArray(),matrixBefore=f.handle.group.matrixWorld.elements.slice()
 const q=projectedMouseDrag(f)
 assert.ok(q);assert.deepEqual(f.calls,{begin:1,step:1});assert.deepEqual(q.actualRigPredictedStep,[0,-500])
 assert.ok(near(q.localDelta,[0,0,.003]));assert.ok(near(q.expectedFine,[0,-250]))
 assert.equal(JSON.stringify(f.run),before);assert.deepEqual(f.ray.ray.origin.toArray(),rayBefore);assert.deepEqual(f.handle.group.matrixWorld.elements,matrixBefore)
 const rigMatrix=new Matrix4().makeRotationY(.31).setPosition(2,1,-3),ref=referenceDrag(q,rigMatrix,rigMatrix.clone().invert())
 assert.ok(ref);assert.ok(near(ref.start.direction,ref.target.direction))
 for(const k of ['start','target'])assert.ok(near(new Vector3(...ref[k].origin).applyMatrix4(rigMatrix).toArray(),q[k].origin))
 assert.equal(referenceDrag(q,rigMatrix,new Matrix4()),null)
})
test('ineligible geometry, wrong fixture/source/held/cycle refuse without even the readonly method calls',()=>{
 for(const bad of [
  f=>f.run.setup.apex=120,f=>f.run.setup.offset=[0,-250],f=>f.run.setup.pendingProgram=null,
  f=>f.pose.stageReady=false,f=>f.pose.holding='tracked',f=>f.handle.cycleOwner=null,
  f=>f.action.surface='unverified',f=>f.action.type='manualZ',f=>f.run.padMap.pads[1].centerUm[0]=510,
  f=>f.handle.group.matrixWorld.elements[12]+=1e-4,f=>f.run.events[0].action='cancel']){
   const f=fixture();bad(f);assert.equal(projectedMouseDrag(f),null);assert.deepEqual(f.calls,{begin:0,step:0})
 }
 const f=fixture(),old=f.handle.rig.mouseDragStep;f.handle.rig.mouseDragStep=(...args)=>{old(...args);return [0,-490]}
 assert.equal(projectedMouseDrag(f),null);assert.deepEqual(f.calls,{begin:1,step:1})
})
test('actual source identity observer distinguishes installed owner and cycle token continuity, payload geometry not a command',()=>{
 const f=fixture(),o=makeControllerObserver();let q=o(f)
 assert.ok(q);assert.equal(q.cycleSerial,1);assert.equal(q.ownerSerial,1);assert.equal(q.holding,false);assert.deepEqual(q.gram,SOURCE_GRAM);assert.equal(q.mechanism.stage.name,'Stage_XY');assert.equal(q.mechanism.mouse.name,'Multi_Mouse');assert.equal(q.payload.rows[0].name,'Tentative first ribbon contact PAD-A')
 f.handle.holding=f.cycle;f.pose.holding='tracked';q=o(f);assert.equal(q.cycleSerial,1);assert.equal(q.heldByCycle,true);assert.equal(q.observedDrag,null)
 f.handle.holding=null;f.handle.cycleOwner=null;f.pose.holding=null;f.pose.cycleOwner=null;f.run.setup.phase='reset';f.run.revision=1
 f.handle.rig.payload.children[0].name='Accepted ribbon test'
 q=o(f);assert.equal(q.cycleSerial,null);assert.equal(q.revision,1);assert.ok(q.payload.rows[0].vertices.length>0)
 f.current.placementMode='temporary';assert.equal(o(f),null)
 f.current.placementMode='installed-owner';f.handle.anchor.userData.modelSha256='wrong';assert.equal(o(f),null)
 f.handle.anchor.userData.modelSha256=SOURCE;f.handle.owner=Symbol();assert.equal(o(f),null)
})
