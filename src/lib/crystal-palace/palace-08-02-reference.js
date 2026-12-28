// Link-only source index. No photos, PDF pages, cache, remote fetch or embedding.
// Source identity matches the existing reviewed register entry, not arbitrary JSON.
import { PALACE_EQUIPMENT_SCHEMA, externalSourceUrl } from './palace-equipment-contract.js';
const ID='08-02';
const KTH='https://www.nanophys.kth.se/nanolab/bonder/bonder.html';
const OEM='https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf';
const RIGHTS='Link only. Permission to copy, cache, embed or redistribute this material was not established.';
const MANUAL_TITLE='K&S 4500 Digital Series Manual Wire Bonders Operations and Maintenance Manual';
const EDITION='P/N 94500-000D-000-01, ver03/02';
const PHOTO_TITLE='KTH AlbaNova installed Kulicke & Soffa 4523D photograph';
const PHOTO_PUBLISHER='KTH Royal Institute of Technology, AlbaNova NanoFabLab';
const topics=Object.freeze([
 ['Model and limits',25,'Printed pp. 1-5–1-6 / PDF 25–26. Published machine envelope, travel and reset limits; not calibrated virtual values.'],
 ['Head and chassis',43,'Printed pp. 3-1–3-5 / PDF 43–47. Identify the main head, lifters, clamp and stock-feed arrangement.'],
 ['Mouse and right panel',52,'Printed pp. 4-2–4-5 / PDF 52–55. Distinguish the separate Semi Auto, Manual Z, Stitch and right-panel controls.'],
 ['Keypad parameters',58,'Printed pp. 4-8–4-12 / PDF 58–62. Identify Search, Loop, Tail, Tear and raw display fields.'],
 ['Program and memory',67,'Printed pp. 4-17–4-22 / PDF 67–72. Identify dedicated keys, SAVE/LOAD and confirmation; programmed channels are not proof of physical stitch execution.'],
 ['Tools, optics and ribbon feed',75,'Printed pp. 5-1–5-2, 5-7–5-8; Figs. 5-12/13 / PDF 75–76, 81–82, 95–96. Source setup geometry, optic adjustments and ribbon option.'],
 ['Standard 4523D operation',97,'Printed pp. 6-1–6-4 / PDF 97–100. Semi Auto and progressive Manual Z roles, distinct from machine qualification.'],
 ['Mechanical and electrical reference',143,'Printed pp. 8-1, 9-2–9-3 / PDF 143, 175–176. Identify OEM service architecture; not a live service procedure.'],
].map(Object.freeze));
const sourceActions=new WeakMap();
function admitted(row,url){
 const value=Object.freeze({...row,kind:'citation',url});
 sourceActions.set(value,Object.freeze({url,label:'Open original source in separate tab'}));
 return value;
}
function oneExact(rows,predicate){
 const hits=rows.filter(predicate);return hits.length===1?hits[0]:null;
}
// Return null for another station/tab or an unrecognized source; caller keeps
// its normal citation list without any new external-open action.
export function sourceIndex08(record,id,tab,rows){
 if(record?.id!==ID||id!==ID||record.schema!==PALACE_EQUIPMENT_SCHEMA||!Array.isArray(rows))return null;
 if(tab==='photos'){
  const exact=oneExact(rows,r=>r?.title===PHOTO_TITLE&&r.publisher===PHOTO_PUBLISHER&&
    r.imageOrigin==='facility-photograph'&&r.rights===RIGHTS&&r.url===KTH);
  if(!exact)return null;
  return rows.map(r=>r!==exact?{...r,kind:'citation'}:admitted({
    title:'KTH photographs · installed 4523D',publisher:PHOTO_PUBLISHER,rights:RIGHTS,
    scope:'Real institution photographs, round-wire installation (not the modeled ribbon option). DSCN0775/0777: cabinet; 0778/0780: tool and fixture; 0782: keypad; 0783: panel and mouse; 0784/0785: holder sides. Open KTH’s original gallery to see the images.'
  },KTH));
 }
 if(tab==='documents'){
  const exact=oneExact(rows,r=>r?.title===MANUAL_TITLE&&r.publisher==='Kulicke & Soffa'&&r.edition===EDITION&&
     r.kind==='operator-manual'&&r.rights===RIGHTS&&r.url===OEM);
  if(!exact)return null;
  const root={publisher:'Kulicke & Soffa',edition:EDITION,rights:RIGHTS};
  return rows.flatMap(r=>r!==exact?[{...r,kind:'citation'}]:[
    admitted({...root,title:MANUAL_TITLE,scope:'Manufacturer-authored shared manual, March 2002. Includes Standard 4523D (not AD), 4523AD and 4524 variants. The university-hosted PDF is link-only; not a locally licensed reading copy.'},OEM),
    ...topics.map(([title,page,scope])=>admitted({...root,title,scope},OEM+'#page='+page))
  ]);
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
