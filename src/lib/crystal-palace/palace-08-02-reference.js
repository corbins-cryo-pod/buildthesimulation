// Link-only source index. No photos, PDF pages, cache, remote fetch or embedding.
// Source identity matches the existing reviewed register entry, not arbitrary JSON.
import { PALACE_EQUIPMENT_SCHEMA, externalSourceUrl } from './palace-equipment-contract.js';
import {ID08 as ID,KTH,OEM,PHOTO_RIGHTS,MANUAL_RIGHTS,MANUAL_TITLE,EDITION,PHOTO_PUBLISHER,reviewedReferenceUrl} from './palace-08-02-rights.js';
const topics=Object.freeze([
 ['Model and limits',25,'Printed pp. 1-5–1-6. Published machine envelope, travel and reset limits; not calibrated virtual values.'],
 ['Head and chassis',43,'Printed pp. 3-1–3-5. Identify the main head, lifters, clamp and stock-feed arrangement.'],
 ['Mouse and right panel',52,'Printed pp. 4-2–4-5. Distinguish the separate Semi Auto, Manual Z, Stitch and right-panel controls.'],
 ['Keypad parameters',58,'Printed pp. 4-8–4-12. Identify Search, Loop, Tail, Tear and raw display fields.'],
 ['Program and memory',67,'Printed pp. 4-17–4-22. Identify dedicated keys, SAVE/LOAD and confirmation; programmed channels are not proof of physical stitch execution.'],
 ['Tools, optics and ribbon feed',75,'Printed pp. 5-1–5-2, 5-7–5-8; Figs. 5-12/13. Source setup geometry, optic adjustments and ribbon option.'],
 ['Standard 4523D operation',97,'Printed pp. 6-1–6-4. Semi Auto and progressive Manual Z roles, distinct from machine qualification.'],
 ['Mechanical and electrical reference',143,'Printed pp. 8-1, 9-2–9-3. Identify OEM service architecture; not a live service procedure.'],
].map(Object.freeze));
const sourceActions=new WeakMap();
function admitted(row,url,sourceKind){
 const value=Object.freeze({...row,kind:'citation',url});
 sourceActions.set(value,Object.freeze({url,kind:sourceKind,label:sourceKind==='manufacturer-portal'?'Open manufacturer portal':'Open source (separate tab)'}));
 return value;
}
function oneExact(rows,predicate){
 const hits=rows.filter(predicate);return hits.length===1?hits[0]:null;
}
// An unmatched 08-02 citation must not fall back to an arbitrary link.
export function sourceIndex08(record,id,tab,rows){
 if(id!==ID)return null;
 if(record?.id!==ID||record.schema!==PALACE_EQUIPMENT_SCHEMA||!Array.isArray(rows))return [];
 if(tab==='photos'){
  const exact=oneExact(rows,r=>reviewedReferenceUrl(ID,'photo',r)===KTH);
  if(!exact)return [];
  return [admitted({
    title:'KTH photographs · installed 4523D',publisher:PHOTO_PUBLISHER,rights:PHOTO_RIGHTS,
    scope:'Real institution photographs, round-wire installation (not the modeled ribbon option). DSCN0775/0777: cabinet; 0778/0780: tool and fixture; 0782: keypad; 0783: panel and mouse; 0784/0785: holder sides. Open KTH’s original gallery to see the images.'
  },KTH,'facility-gallery')];
 }
 if(tab==='documents'){
  const exact=oneExact(rows,r=>reviewedReferenceUrl(ID,'document',r)===OEM);
  const root={publisher:'Kulicke & Soffa',edition:EDITION,rights:MANUAL_RIGHTS};
  if(!exact)return [Object.freeze({...root,kind:'citation',title:MANUAL_TITLE,scope:'Licensed manual copy unavailable; the current manufacturer portal reference could not be verified.'})];
  return [
    admitted({...root,title:MANUAL_TITLE,scope:'Manufacturer-authored shared manual, March 2002. Includes Standard 4523D and other separately identified variants. Licensed manual copy unavailable. The link is a manufacturer technical publications access portal; specific manual availability is unverified.'},OEM,'manufacturer-portal'),
    ...topics.map(([title,_page,scope])=>admitted({...root,title,scope},OEM,'manufacturer-portal'))
  ];
 }
 return null;
}
export function sourceAction08(item){
 return sourceActions.get(item)??null;
}
// The existing canvas dispatcher supplies the actual desktop DOM input event.
// XR Three synthetic events and keyboard repeats are not authorization. A
// missing transient activation shows the existing source-link fallback.
export function requestSource08(item,doc,event){
 const action=sourceAction08(item);
 if(!action||externalSourceUrl(action.url)!==action.url)return 'unavailable';
 const canvas=event?.currentTarget;
 const actualCanvas=event?.isTrusted===true&&canvas===event.target&&canvas?.ownerDocument===doc&&canvas.matches?.('.palace-stage > canvas');
 const w=doc?.defaultView;
 const pointer=typeof w?.PointerEvent==='function'&&event instanceof w.PointerEvent&&event.type==='pointerdown'&&event.button===0&&event.isPrimary===true;
 const key=typeof w?.KeyboardEvent==='function'&&event instanceof w.KeyboardEvent&&event.type==='keydown'&&['Enter','Space'].includes(event.code)&&event.repeat===false;
 if(!actualCanvas||!(pointer||key)||w?.navigator?.userActivation?.isActive!==true||typeof w.open!=='function')return 'fallback';
 try{
  // noopener may return null even on success. Never claim popup opened.
  w.open(action.url,'_blank','noopener,noreferrer');return 'requested';
 }catch{return 'fallback';}
}
