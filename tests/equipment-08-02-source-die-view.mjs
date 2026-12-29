// Actual metric source-reference adoption in a single injected scene.
// Source ray/geometry checks are distinct from actual WebGL screenshots.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/three.module.js';
import {createSourceInspection,SOURCE_INSPECTION_LAYER} from '../public/equipment-prototypes/08-02/current/pcb-inspection.mjs';
import {sourceDie64D as D} from '../public/simulations/foundry/cleanroom-64d-die-artwork.js';
import {artwork64D,channelMapping64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {displayToDiePlanUm,dieToDisplayPlanUm} from '../public/simulations/foundry/cleanroom-64d-pcb-plan.js';

const UM=1e-6,key=p=>p.map(x=>Math.round(x*1000)).join(',');
const nearZero=x=>assert.ok(Math.abs(x)<1e-10,x);
const create=()=>{const scene=new T.Scene(),machine=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());scene.add(machine);const seen=[];
 return {scene,machine,view:createSourceInspection(T,scene,{onPick:p=>seen.push(p)}),seen};};
const realVisible=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
const pose=v=>({position:v.camera.position.toArray(),quaternion:v.camera.quaternion.toArray(),projection:v.camera.projectionMatrix.elements.slice(),fit:v.audit().fit});
function actualPick(v,kind,id){
 const point=v.witnessPoint(kind,id);assert.ok(point,kind+' '+id);
 const p=v.pickNDC(point.x,point.y);assert.ok(p,kind+' '+id);return p;
}
const noOperation=p=>{for(const k of ['actualRegisteredPose','actualEndpointDeltaZUm','conductiveEdge'])assert.equal(p[k],null,k);
 assert.equal(p.operationQualified,false);assert.equal(p.bondCreated,false);assert.equal(p.measuredElectricalContinuity,false);};

test('one existing source camera, lazy single die reference, mutually exclusive metric references and exact prior PCB pose/mask state',()=>{
 const {scene,machine,view}=create();view.setActive(true);view.viewport(744,605);view.setSelection(23,'bottom');view.setView('connector');view.setMask('bottom',false);
 const camera=view.camera,before=pose(view),pick=actualPick(view,'connector',23);
 assert.equal(pick.channel,23);assert.equal(view.audit().dieReferenceLoaded,false);assert.deepEqual(view.audit().visibleModels,{pcb:true,die:false});
 assert.equal(view.group.getObjectByName('64D short · exact nominal source die design only'),undefined);
 const pcb=view.group.getObjectByName('Independent nominal PCB reference and reticle plan guides');
 assert.equal(view.setDesign('die'),true);
 const die=view.group.getObjectByName('64D short · exact nominal source die design only');
 assert.ok(die);assert.strictEqual(view.camera,camera);assert.deepEqual(view.audit().visibleModels,{pcb:false,die:true});
 assert.equal(realVisible(pcb),false);assert.equal(realVisible(die),true);assert.deepEqual(die.scale.toArray(),[1,1,1]);
 assert.equal(view.audit().dieScope.siliconDeviceLayerUm,21);assert.equal(view.audit().dieScope.actualFabricatedDie,null);assert.equal(view.setMask('bottom',true),false);
 view.group.traverse(o=>assert.equal(o.layers.mask,1<<SOURCE_INSPECTION_LAYER));
 assert.equal(view.setDesign('pcb'),true);assert.deepEqual(view.audit().visibleModels,{pcb:true,die:false});
 assert.equal(realVisible(die),false);assert.equal(realVisible(pcb),true);assert.equal(view.audit().mode,'connector');assert.equal(view.audit().bottomMask,false);
 assert.deepEqual(pose(view),before);assert.equal(view.witnessPoint('die-site',23),null);assert.equal(view.setDieMask(false),false);
 view.setDesign('die');assert.strictEqual(view.group.getObjectByName('64D short · exact nominal source die design only'),die);
 assert.equal(scene.children.length,5);assert.equal(machine.layers.mask,1);
 view.setActive(false);assert.deepEqual(view.audit().visibleModels,{pcb:false,die:false});assert.equal(view.pickNDC(0,0),null);
 const resources=new Set();view.group.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);});
 const counts=new Map([...resources].map(o=>[o,0]));for(const o of resources)o.addEventListener('dispose',()=>counts.set(o,counts.get(o)+1));
 let borrowed=0;machine.geometry.addEventListener('dispose',()=>borrowed++);
 view.dispose();view.dispose();assert.ok([...counts.values()].every(n=>n===1));assert.equal(borrowed,0);assert.deepEqual(scene.children,[machine]);
});

test('PCB mode plan guide now uses complete five-record source outline, separate from any solid die or attached geometry',()=>{
 const {view}=create();view.setActive(true);assert.equal(view.audit().dieReferenceLoaded,false);
 const overlay=view.group.getObjectByName('Complete five-record reticle plan projection · display offset only; no mounted die, bonds or verified Z');
 const p=overlay.children[0].geometry.attributes.position;
 // All 23 exact closed perimeter edges followed by the 64 old bond guides.
 assert.equal(p.count,2*(D.outline.polygonUm.length+64*4));
 const expected=new Set(D.outline.polygonUm.map(key)),actual=new Set();
 for(let i=0;i<2*D.outline.polygonUm.length;i++){const xyz=new T.Vector3().fromBufferAttribute(p,i);assert.ok(Math.abs(xyz.y/UM-2)<1e-5);actual.add(key(displayToDiePlanUm([xyz.x/UM,xyz.z/UM])));}
 assert.deepEqual(actual,expected);assert.equal(view.audit().guideDisplayOffsetUm,2);
 assert.equal(view.audit().actualRegisteredPose,null);assert.equal(view.audit().actualEndpointDeltaZUm,null);view.dispose();
});

test('die mode all256 actual site/bond opening source rays with both author maps and selected macro selection',()=>{
 const {view,seen}=create();view.setActive(true);view.viewport(744,605);view.setDesign('die');
 for(const face of ['top','bottom'])for(let ch=1;ch<=64;ch++){
  const m=channelMapping64D(ch,face);view.setSelection(ch,face);
  for(const mode of ['site','bond']){
   view.setView(mode);const hit=actualPick(view,'die-'+mode,ch);
   assert.equal(hit.kind,'source-die-neural-metal-artwork');assert.equal(hit.channel,ch);assert.equal(hit.face,face);assert.equal(hit.selectedOpening,mode);
   assert.equal(hit.sourceOpeningRecordId,mode==='site'?m.siteRecord:m.bondRecord);
   assert.equal(hit.authorConnectorChannel,m.connectorPin);assert.equal(hit.intanAcquisitionZero,m.amplifierZero);assert.equal(view.audit().dieSelection.channel,ch);
   assert.equal(view.audit().lastPick,hit);noOperation(hit);
  }
 }
 assert.equal(seen.length,256);
 view.setSelection(1,'top');view.setView('site');const neighbor=actualPick(view,'die-site',26);
 assert.equal(neighbor.channel,26);assert.equal(view.audit().channel,26);assert.equal(view.audit().dieSelection.channel,26);
 assert.equal(view.witnessPoint('landing',26),null);assert.equal(view.setView('landing'),false);
 view.setView('bottom');assert.equal(view.witnessPoint('die-site',26),null);assert.equal(view.witnessPoint('die-bond',26),null);view.dispose();
});

test('all31 actual raw marking source rays are unassigned and mask-gated; mark band macro switches only reference mask',()=>{
 const {view}=create();view.setActive(true);view.setDesign('die');view.setSelection(19,'bottom');
 for(const [mode,records] of [['marks',D.unassignedMarks.filter(r=>r.polygonUm.every(p=>p[1]>-3000))],['baseMarks',D.unassignedMarks.filter(r=>r.polygonUm.every(p=>p[1]<-3000))]]){
  view.setDieMask(true);view.setView(mode);assert.equal(view.audit().dieMask,false);assert.equal(view.audit().dieVisibility.mask,false);
  for(const r of records){const p=actualPick(view,'die-mark',r.recordId);
   assert.equal(p.kind,'source-die-unassigned-metal');assert.equal(p.channel,null);assert.deepEqual(p.sourceRecordIds,[r.recordId]);noOperation(p);
   assert.equal(view.audit().channel,19);assert.equal(view.audit().face,'bottom');
   assert.equal(view.audit().lastPick,p);
  }
  view.setDieMask(true);assert.equal(view.audit().dieVisibility.mask,true);assert.equal(view.witnessPoint('die-mark',records[0].recordId),null);
 }
 // For actual mouse integration choose two real source fragments whose
 // witness interior remains that same raw record under ±1 CSS pixel
 // quantization, never accepting a nearby source mark or enlarged target.
 for(const [w,h] of [[744,605],[700,630],[750,630],[650,630],[660,630]]){
  view.viewport(w,h);
  for(const [mode,id] of [['marks',32525],['baseMarks',32542]]){
   view.setView(mode);const p=view.witnessPoint('die-mark',id);assert.ok(p);
   for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    const r=view.pickNDC(p.x+2*dx/w,p.y+2*dy/h,{notify:false});assert.equal(r?.sourceRecordIds[0],id,[w,h,mode,id,dx,dy]);assert.equal(r?.channel,null);
   }
  }
 }
 view.setDesign('pcb');assert.equal(view.audit().topMask,true);assert.equal(view.audit().bottomMask,true);assert.equal(view.audit().drillOnly,false);
 view.dispose();
});

test('true metric die camera fits entire independent profile and selected site/bond/mark macro in all screen aspects',()=>{
 const {view}=create();view.setActive(true);view.setDesign('die');
 for(const dims of [[1300,985],[375,450],[800,800]]){
  view.viewport(...dims);view.setSelection(64,'bottom');
  for(const mode of ['top','bottom','oblique','site','bond','marks','baseMarks']){
   view.setView(mode);const a=view.audit(),[p,q]=a.fit.bounds;let maximum=0;
   for(const x of [p[0],q[0]])for(const y of [p[1],q[1]])for(const z of [p[2],q[2]]){
    const v=new T.Vector3(x,y,z).project(view.camera);maximum=Math.max(maximum,Math.abs(v.x),Math.abs(v.y));
   }
   assert.ok(maximum<=.8500001,[dims,mode,maximum]);assert.ok(Math.abs(a.fit.fieldWidthMm/a.fit.fieldHeightMm-dims[0]/dims[1])<1e-12);
   if(mode==='site')assert.ok(a.fit.fieldWidthMm<.16&&a.fit.fieldHeightMm<.16);
   if(mode==='bond')assert.ok(a.fit.fieldWidthMm<.75&&a.fit.fieldHeightMm<.75);
   if(mode==='marks'||mode==='baseMarks'){
    assert.ok(a.fit.fieldWidthMm<1&&a.fit.fieldHeightMm<1.2,[dims,a.fit]);
    assert.match(a.fit.sourceReadingProjection,/reflected display projection only/);
    // The actual projected source x coordinate must read rightward and
    // source z upward, independent of viewport, without changing geometry.
    const point=p=>{const [x,z]=dieToDisplayPlanUm(p);return new T.Vector3(x*UM,0,z*UM).project(view.camera);};
    const o=point([0,-2470]),right=point([10,-2470]),up=point([0,-2460]);
    assert.ok(right.x>o.x&&up.y>o.y);nearZero(right.y-o.y);nearZero(up.x-o.x);
    const die=view.group.getObjectByName('64D short · exact nominal source die design only');assert.deepEqual(die.scale.toArray(),[1,1,1]);
    assert.ok(die.children.filter(x=>x.isMesh).every(x=>x.material.side===T.DoubleSide));
   }else assert.equal(a.fit.sourceReadingProjection,undefined);
   assert.deepEqual(a.unitScale,[1,1,1]);noOperation(a);
  }
 }
 view.setView('top');const die=view.group.getObjectByName('64D short · exact nominal source die design only');
 assert.ok(die.children.filter(x=>x.isMesh&&x.userData.role!=='nominal-silicon-device-layer').every(x=>x.material.side===T.FrontSide));
 view.dispose();
});

test('failed lazy native die construction leaves the old exact visible PCB source view, then later explicit retry can inspect separately',()=>{
 let n=0;class FailSecondExtrude extends T.ExtrudeGeometry{constructor(...a){if(++n===2)throw Error('controlled lazy die allocation failure');super(...a);}}
 const scene=new T.Scene(),view=createSourceInspection({...T,ExtrudeGeometry:FailSecondExtrude},scene);view.setActive(true);view.setSelection(32,'top');view.setView('landing');
 const before=pose(view);assert.throws(()=>view.setDesign('die'),/controlled lazy die allocation failure/);
 assert.equal(view.audit().design,'pcb');assert.equal(view.audit().dieReferenceLoaded,false);assert.deepEqual(view.audit().visibleModels,{pcb:true,die:false});
 assert.deepEqual(pose(view),before);assert.equal(actualPick(view,'landing',32).channel,32);
 assert.equal(view.setDesign('die'),true);assert.deepEqual(view.audit().visibleModels,{pcb:false,die:true});view.setView('site');assert.equal(actualPick(view,'die-site',32).channel,32);
 view.dispose();assert.equal(scene.children.length,0);
});
