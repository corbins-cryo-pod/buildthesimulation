// Die-only geometric source inspection controller. Shares the caller's
// source camera, source scene and renderer. No mounted board/specimen or
// operation. The authoritative native source die mesh owns its surfaces.
import {artwork64D} from '../../../simulations/foundry/cleanroom-64d-artwork.js';
import {sourceDie64D} from '../../../simulations/foundry/cleanroom-64d-die-artwork.js';
import {createNominal64DDieMesh,sourceDryDie64D} from '../../../simulations/foundry/cleanroom-64d-die-mesh.js';
import {dieToDisplayPlanUm} from '../../../simulations/foundry/cleanroom-64d-pcb-plan.js';

const UM=1e-6,GUIDE_UM=2;
export const DIE_VIEWS=Object.freeze(['top','bottom','oblique','site','bond','marks','baseMarks']);
const siteRing=channel=>{const [x,z]=artwork64D.sitesUm[channel-1];return [[x-5,z-5],[x+5,z-5],[x+5,z+5],[x-5,z+5]];};
const bands=Object.freeze({
 marks:sourceDie64D.unassignedMarks.filter(r=>r.polygonUm.every(p=>p[1]>-3000)),
 baseMarks:sourceDie64D.unassignedMarks.filter(r=>r.polygonUm.every(p=>p[1]<-3000)),
});
const validChannel=ch=>Number.isInteger(ch)&&ch>=1&&ch<=64;
export function createDieSourceInspection(T){
 const group=new T.Group();group.name='64D short · independent nominal die reference';group.visible=false;
 const owned=new Set(),own=r=>(owned.add(r),r);let die,dead=false;
 function dispose(){
  if(dead)return;dead=true;const errors=[],attempt=fn=>{try{fn();}catch(error){errors.push(error);}};
  attempt(()=>group.removeFromParent());if(die)attempt(()=>die.dispose());
  for(const r of owned)attempt(()=>r.dispose());owned.clear();
  for(const child of [...group.children])attempt(()=>group.remove(child));
  if(errors.length)throw new AggregateError(errors,'Die source inspection cleanup failed.');
 }
 try{
 die=createNominal64DDieMesh(T);group.add(die.group);
 const material=own(new T.LineBasicMaterial({color:0xffedb7,depthTest:true}));
 function makeLoop(n,name){
  const g=own(new T.BufferGeometry());
  g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setDrawRange(0,0);
  const line=new T.LineLoop(g,material);line.name=name;line.frustumCulled=false;group.add(line);return line;
 }
 const site=makeLoop(4,'Selected recording window · display guide, not contact');
 const bond=makeLoop(4,'Selected die bond window · display guide, not contact');
 const mark=makeLoop(Math.max(...sourceDie64D.unassignedMarks.map(r=>r.polygonUm.length)),'Selected unassigned source marking · display guide only');
 function v(p,y=0){const [x,z]=dieToDisplayPlanUm(p);return new T.Vector3(x*UM,y*UM,z*UM);}
 function setLoop(line,ring){
  const a=line.geometry.attributes.position;
  ring.forEach((p,i)=>{const q=v(p,GUIDE_UM);a.setXYZ(i,q.x,q.y,q.z);});a.needsUpdate=true;line.geometry.setDrawRange(0,ring.length);
 }
 const fullBounds=new T.Box3().setFromObject(die.group,true);
 function target(mode,channel){
  if(dead||!DIE_VIEWS.includes(mode)||!validChannel(channel))return null;
  if(mode==='site'){
   return new T.Box3().setFromPoints(siteRing(channel).map(p=>v(p))).expandByVector(new T.Vector3(.000030,.000004,.000030));
  }
  if(mode==='bond'){
   return new T.Box3().setFromPoints(artwork64D.bondOpeningPolysUm[channel-1].map(p=>v(p))).expandByVector(new T.Vector3(.00010,.000005,.00013));
  }
  if(mode in bands){
   return new T.Box3().setFromPoints(bands[mode].flatMap(r=>r.polygonUm.map(p=>v(p)))).expandByVector(new T.Vector3(.000020,.000004,.000020));
  }
  return fullBounds.clone();
 }
 function apply({mode,channel,mask,lastPick}){
  if(dead||!DIE_VIEWS.includes(mode)||!validChannel(channel)||typeof mask!=='boolean')return false;
  const top=mode!=='bottom',markMode=mode==='marks'||mode==='baseMarks';
  // In the two lettering-reading views only, the shared camera's display
  // projection is reflected horizontally to match the author's GDS plan.
  // Its projection reverses screen winding, not the source die geometry.
  // Correct culling on this private reference instance; restore the normal
  // top-only materials on every ordinary die view.
  const facing=markMode?T.DoubleSide:T.FrontSide;
  for(const m of new Set([die.mesh('routes').material,die.mesh('marks').material,die.mesh('mask').material]))if(m.side!==facing){m.side=facing;m.needsUpdate=true;}

  die.setMaskVisible(mask);
  setLoop(site,siteRing(channel));setLoop(bond,artwork64D.bondOpeningPolysUm[channel-1]);
  site.visible=top&&!markMode;bond.visible=top&&!markMode;
  const selected=lastPick?.kind==='source-die-unassigned-metal'&&sourceDie64D.unassignedMarks.find(r=>r.recordId===lastPick.sourceRecordIds?.[0]);
  mark.visible=!!selected&&top&&!mask;
  if(mark.visible)setLoop(mark,selected.polygonUm);
  return true;
 }
 function pickRay(ray,face){return !dead&&group.visible?die.pickRay(ray,face):null;}
 function witness(kind,id){
  if(dead||!group.visible)return null;
  let point,expect;
  if(kind==='die-site'||kind==='die-bond'){
   if(!validChannel(id))return null;
   const opening=kind==='die-site'?'site':'bond',p=opening==='site'?artwork64D.sitesUm[id-1]:artwork64D.bondPadCentersUm[id-1];
   point=v(p);expect=r=>r?.kind==='source-die-neural-metal-artwork'&&r.channel===id&&r.selectedOpening===opening;
  }else if(kind==='die-mark'){
   const mesh=die.mesh('marks'),range=mesh.userData.recordRanges.find(r=>r.sourceRecordIds[0]===id);if(!range)return null;
   const a=mesh.geometry.attributes.position;point=new T.Vector3();for(let i=0;i<3;i++)point.add(new T.Vector3().fromBufferAttribute(a,range.first*3+i));point.multiplyScalar(1/3);
   expect=r=>r?.kind==='source-die-unassigned-metal'&&r.channel===null&&r.sourceRecordIds[0]===id;
  }else return null;
  return {point,expect};
 }
 function theme(dark){if(!dead)material.color.setHex(dark?0xfff1c7:0xffe3a0);}
 return Object.freeze({group,scope:sourceDryDie64D,target,apply,pickRay,witness,theme,dispose,
  visibility:()=>!dead?Object.freeze({body:die.body.visible,mask:die.mesh('mask').visible,metal:die.mesh('routes').visible,marks:die.mesh('marks').visible}):null});
 }catch(error){try{dispose();}catch(cleanup){throw new AggregateError([error,cleanup],'Die source inspection initialization failed.',{cause:error});}throw error;}
}
