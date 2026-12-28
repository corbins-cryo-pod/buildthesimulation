// Exact known direct source root census, intentionally not a full Palace
// scene/geometry/visibility or hand/operation authority. No generic root
// registration, root names, raycasts, scene changes or input callbacks.
import {sourceSceneChildren} from './scene-source-membership.js';
import {observeWorkingDetailRootRoster} from './working-detail.js';
import {observeCultureRootRoster} from './culture/room.js';
import {observeTableRootRoster} from './table-model.js';
import {observeLampRootRoster} from './palace-lamps.js';
const base={kind:'known-direct-source-root-roster',completeScene:false,subtreeCoverage:false,sourceTransformVerified:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false};
export function observeKnownSceneSourceRootRoster({scene,detail=null,culture=null,table=null,lighting=null}={}){
 const fail=(reason,details={})=>Object.freeze({...base,ok:false,reason,...details});
 try{
  const actual=sourceSceneChildren(scene);if(!actual)return fail('scene-direct-membership-unavailable');
  const known=new Map(),add=q=>{if(!q||known.has(q.object))return false;known.set(q.object,q);return true;};
  if(detail!==null){const sources=observeWorkingDetailRootRoster(detail,scene);if(!sources||!sources.every(add))return fail('working-detail-source-unavailable');}
  for(const [owner,observe,kind] of [[culture,observeCultureRootRoster,'culture'],[table,observeTableRootRoster,'table'],[lighting,observeLampRootRoster,'lamp']]){
   if(owner!==null&&!add(observe(owner,scene)))return fail(kind+'-source-unavailable');
  }
  const missing=[...known.keys()].filter(root=>!actual.includes(root));
  const roots=actual.filter(root=>known.has(root)).map(root=>known.get(root)),unknown=actual.filter(root=>!known.has(root));
  const details={actualRootCount:actual.length,knownRoots:Object.freeze(roots),unknownRoots:Object.freeze(unknown),missingRoots:Object.freeze(missing),
    directSourceRosterOnly:true};
  if(missing.length||unknown.length)return fail('unknown-or-missing-direct-source-root',details);
  return Object.freeze({...base,ok:true,reason:'all-direct-roots-have-known-subset-source',...details});
 }catch{return fail('source-root-roster-unavailable');}
}
