// QA-only source census companion. Source identity is not visibility,
// render coverage, geometry, custody or input authority.
import {sourceSceneChildren,sourceOwn,sourceOwnVisible} from './scene-source-membership.js';
import {observeWorkingDetailRootRoster} from './working-detail.js';
import {observeCultureRootRoster} from './culture/room.js';
import {observeTableRootRoster} from './table-model.js';
import {observeLampRootRoster} from './palace-lamps.js';
const scope='direct-source-root-roster-callback-diagnostic-only';
const limits={completeScene:false,subtreeCoverage:false,sourceTransformVerified:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false};
export function createRootRosterFrameDiagnostic(scene,identify){
 let active=null,detail=null,culture=null,table=null,lighting=null;
 const bind=(kind,owner)=>{
  if(!owner||typeof owner!=='object')return false;
  if(kind==='detail'&&detail===null)detail=owner;
  else if(kind==='culture'&&culture===null)culture=owner;
  else if(kind==='table'&&table===null)table=owner;
  else if(kind==='lighting'&&lighting===null)lighting=owner;
  else return false;return true;
 };
 function capture(){
  const actual=sourceSceneChildren(scene);
  if(!actual)return {available:false,reason:'scene-direct-membership-unavailable'};
  const known=new Map(),ownerReports=[];
  const add=q=>{
   if(!q||!actual.includes(q.object)||known.has(q.object)||q.visible!==sourceOwnVisible(q.object))return false;
   const nested=q.workbench?{layer:identify(q.workbench.layer),visible:q.workbench.visible,card:identify(q.workbench.card),cardVisible:q.workbench.cardVisible,strip:identify(q.workbench.strip),stripVisible:q.workbench.stripVisible,
    items:q.workbench.items.map(i=>({id:i.id,object:identify(i.object),mesh:identify(i.mesh),parent:identify(i.parent),visible:i.visible}))}:null;
   known.set(q.object,{source:q.source,group:q.group?identify(q.group):null,workbench:nested});return true;
  };
  for(const [kind,owner,observe] of [['detail',detail,observeWorkingDetailRootRoster],['culture',culture,observeCultureRootRoster],['table',table,observeTableRootRoster],['lighting',lighting,observeLampRootRoster]]){
   if(owner===null){ownerReports.push({kind,owner:null,status:'not-created-or-bound',count:0});continue;}
   const q=observe(owner,scene),qs=kind==='detail'?q:q?[q]:null;
   // No partial attribution from a failed producer.
   if(!Array.isArray(qs)||qs.some(x=>!x||!actual.includes(x.object)||known.has(x.object)||x.visible!==sourceOwnVisible(x.object))||new Set(qs.map(x=>x.object)).size!==qs.length){
    ownerReports.push({kind,owner:identify(owner),status:'source-unavailable',count:0});continue;
   }
   if(!qs.every(add))return {available:false,reason:'source-owner-roster-unavailable'};
   ownerReports.push({kind,owner:identify(owner),status:'source-observed',count:qs.length});
  }
  const label=(o,k)=>{const v=sourceOwn(o,k);return typeof v==='string'?v.slice(0,160):null;};
  const roots=actual.map(o=>({identity:identify(o),visible:sourceOwnVisible(o),name:label(o,'name'),type:label(o,'type'),known:known.get(o)??null}));
  return {available:true,scene:identify(scene),roots,owners:ownerReports,knownCount:known.size,unknownCount:actual.length-known.size,visibilityFlagsComplete:roots.every(r=>typeof r.visible==='boolean')};
 }
 function begin(token){if(active||!token)return false;active={token,samples:[]};return true;}
 function sample(token,stage){
  if(!active||active.token!==token||['before','after','return'][active.samples.length]!==stage)return false;
  let observation;try{observation=capture();}catch{observation={available:false,reason:'source-roster-capture-unavailable'};}
  active.samples.push({stage,observation});return true;
 }
 function finish(token,frameComplete,epoch,renderFrame){
  if(!active||active.token!==token)return null;const {samples}=active;active=null;
  const frameContractCompleted=frameComplete===true&&Number.isSafeInteger(epoch)&&epoch>0&&Number.isSafeInteger(renderFrame)&&renderFrame>0;
  const observed=samples.length===3&&samples.every(s=>s.observation.available===true);
  const equal=observed&&samples.slice(1).every(s=>JSON.stringify(s.observation)===JSON.stringify(samples[0].observation));
  const q=samples[0]?.observation;
  const stablePartialInventory=frameContractCompleted&&equal&&q.visibilityFlagsComplete&&q.owners.every(o=>o.status!=='source-unavailable')&&q.owners.filter(o=>['table','lighting','detail'].includes(o.kind)).every(o=>o.status==='source-observed');
  return {scope,...limits,frameContractCompleted,epoch:frameContractCompleted?epoch:null,renderFrame:frameContractCompleted?renderFrame:null,stages:samples,
   stablePartialInventory,allActualDirectRootsKnown:stablePartialInventory&&q.unknownCount===0,reason:!frameContractCompleted?'normal-frame-contract-unavailable':!observed?'source-capture-unavailable':!equal?'source-census-changed':!stablePartialInventory?'source-owner-or-visible-flag-unavailable':q.unknownCount?'unknown-direct-source-roots-retained':'all-direct-roots-known-subset-only'};
 }
 return Object.freeze({bind,begin,sample,finish});
}
