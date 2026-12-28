import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {PALACE_EQUIPMENT_SCHEMA} from '../src/lib/crystal-palace/palace-equipment-contract.js';
import {sourceAction08,requestSource08} from '../src/lib/crystal-palace/palace-08-02-reference.js';
import {referenceContent,createPalaceInroomReference} from '../src/lib/crystal-palace/palace-inroom-reference.js';

const KTH='https://www.nanophys.kth.se/nanolab/bonder/bonder.html';
import {OEM,MANUAL_RIGHTS,MANUAL_RECORD_TITLE,EDITION} from '../src/lib/crystal-palace/palace-08-02-rights.js';
const RIGHTS='Link only. Permission to copy, cache, embed or redistribute this material was not established.';
const record={id:'08-02',schema:PALACE_EQUIPMENT_SCHEMA,name:'Manual wedge bonder',model:'Kulicke & Soffa 4523',kind:'virtual',
 scope:'Dry artwork/keepout and passive layout observation, no wire/control settings',media:[],project:[],
 photos:[{title:'KTH AlbaNova installed Kulicke & Soffa 4523D photograph',publisher:'KTH Royal Institute of Technology, AlbaNova NanoFabLab',imageOrigin:'facility-photograph',rights:RIGHTS,url:KTH}],
 handbooks:[{title:MANUAL_RECORD_TITLE,publisher:'Kulicke & Soffa',edition:EDITION,kind:'manufacturer-guide-resource',rights:MANUAL_RIGHTS,url:OEM}]};
const saved=JSON.stringify(record);
test('exact reviewed 08-02 link-only source records, real KTH photo IDs and source-page topic index; no media or register mutation',()=>{
 const photos=referenceContent(record,'08-02','photos'),docs=referenceContent(record,'08-02','documents');
 assert.equal(photos.length,1);assert.equal(docs.length,9);
 assert.equal(sourceAction08(photos[0]).url,KTH);
 for(const code of ['0775','0777','0778','0780','0782','0783','0784','0785'])assert.ok(photos[0].scope.includes(code));
 assert.match(photos[0].scope,/round-wire installation/);
 assert.equal(sourceAction08(docs[0]).url,OEM);
 assert.deepEqual(docs.slice(1).map(x=>sourceAction08(x).url),Array(8).fill(OEM));
 for(const row of [...photos,...docs]){assert.equal(row.kind,'citation');assert.equal(row.rights,row===photos[0]?RIGHTS:MANUAL_RIGHTS);assert.equal(row.assetUrl,undefined);assert.equal(Object.isFrozen(row),true);}
 assert.equal(JSON.stringify(record),saved);assert.deepEqual(record.media,[]);
});
test('unknown identity, duplicate, unreviewed media or arbitrary/scheme URL never authorizes a new reference action',()=>{
 for(const change of [{url:'javascript:alert(1)'},{url:'http://example.org/'},{url:'https://evil.test/'},{url:OEM+'#page=99'},{url:'https://user:pass@www.kns.com/software/'},{rights:'Unverified'},{edition:'other'},{kind:'pdf'},{publisher:'other'}]){
  const r={...record,handbooks:[{...record.handbooks[0],...change}]};
  const rows=referenceContent(r,'08-02','documents');assert.equal(rows.length,1);assert.equal(sourceAction08(rows[0]),null);assert.equal(rows[0].url,undefined);assert.match(rows[0].scope,/Licensed manual copy unavailable/);
 }
 for(const r of [{...record,id:'08-03'},{...record,schema:'wrong'},{...record,handbooks:[record.handbooks[0],record.handbooks[0]]}]){
  assert.ok(referenceContent(r,r.id,'documents').every(x=>!sourceAction08(x)));
 }
 const row=referenceContent(record,'08-02','documents')[1];assert.equal(sourceAction08({...row}),null);
});
function sourceFixture(){
 class PointerFixture{constructor(x){Object.assign(this,x);}}
 class KeyFixture{constructor(x){Object.assign(this,x);}}
 const calls=[],doc={defaultView:{PointerEvent:PointerFixture,KeyboardEvent:KeyFixture,navigator:{userActivation:{isActive:true}},open(...args){calls.push(args);return null;}}};
 const canvas={ownerDocument:doc,matches(s){return s==='.palace-stage > canvas';}};
 const e=new PointerFixture({isTrusted:true,type:'pointerdown',button:0,isPrimary:true,currentTarget:canvas,target:canvas});
 const p=x=>new PointerFixture({...e,...x}),k=x=>new KeyFixture({...e,type:'keydown',code:'Enter',repeat:false,...x});
 return {doc,e,calls,p,k};
}
test('only explicit admitted reference action with genuine-shaped current desktop input and activation requests separate safe tab (fixture; not browser)',()=>{
 const row=referenceContent(record,'08-02','documents')[1],{doc,e,calls,p,k}=sourceFixture();
 for(const event of [undefined,{...e},p({isTrusted:false}),p({type:'pointerup'}),p({button:2}),p({isPrimary:false}),p({target:{}}),p({currentTarget:{}}),k({repeat:true})]){
  assert.equal(requestSource08(row,doc,event),'fallback');assert.equal(calls.length,0);
 }
 doc.defaultView.navigator.userActivation.isActive=false;assert.equal(requestSource08(row,doc,e),'fallback');assert.equal(calls.length,0);
 doc.defaultView.navigator.userActivation.isActive=true;
 assert.equal(requestSource08({...row},doc,e),'unavailable');assert.equal(calls.length,0);
 assert.equal(requestSource08(row,doc,e),'requested');
 assert.deepEqual(calls,[[OEM,'_blank','noopener,noreferrer']]);assert.equal(sourceAction08(row).kind,'manufacturer-portal');
 assert.equal(requestSource08(row,doc,k({})),'requested');
 assert.equal(calls.length,2);doc.defaultView.open=()=>{throw Error('blocked');};assert.equal(requestSource08(row,doc,e),'fallback');
});
test('actual existing Three reference plane ray routing, source tab choice, close and stale source ray remain read-only (fixture input; no external browser)',async()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(66,1.5,.045,420);camera.updateMatrixWorld(true);
 const {doc,e,calls,k}=sourceFixture(),text=[],announcements=[];
 const ctx={measureText(s){return {width:String(s).length*18};},fillText(s){text.push(String(s));},fillRect(){},strokeRect(){},drawImage(){}};
 doc.createElement=type=>{assert.equal(type,'canvas');return {getContext:()=>ctx,width:0,height:0};};
 const oldFetch=globalThis.fetch,requests=[];
 globalThis.fetch=async(url,options)=>{requests.push({url,credentials:options.credentials});return {ok:true,json:async()=>structuredClone(record)}};
 const panel=createPalaceInroomReference({scene,doc,announce:s=>announcements.push(s)});
 try{
  assert.equal(panel.open({stationId:'08-02',label:'Manual wedge bonder'},camera),true);
  await new Promise(r=>setTimeout(r,0));
  assert.deepEqual(requests,[{url:'/simulations/crystal-palace/equipment/08-02.json',credentials:'omit'}]);
  const plane=scene.getObjectByName('Equipment reference · in-room');
  const ray=(x,y)=>{const point=plane.localToWorld(new Vector3((x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0));return new Raycaster(camera.position,point.sub(camera.position).normalize(),.035,5);};
  const click=(x,y,event)=>panel.select(ray(x,y),event);
  assert.equal(click(500,200,e),true); // Photos tab, not external
  assert.equal(click(300,395,e),true); // citation details, not external
  assert.equal(calls.length,0);assert.ok(text.some(s=>s.includes('Link only.')));
  assert.equal(click(400,1050),true); // XR/missing actual desktop event: fallback
  assert.equal(calls.length,0);assert.match(announcements.at(-1),/External tab unavailable/);
  assert.equal(click(400,1050,e),true);assert.deepEqual(calls,[[KTH,'_blank','noopener,noreferrer']]);
  assert.match(announcements.at(-1),/requested/);
  assert.equal(click(100,195,e),true);assert.equal(click(900,200,e),true); // back, Documentation
  assert.equal(click(300,515,e),true); // first source topic
  assert.equal(calls.length,1);
  // Keyboard starts at Close, next Back, next source action.
  panel.key('ArrowRight');panel.key('ArrowRight');panel.key('ArrowRight');
  panel.key('Enter',k({}));
  assert.equal(calls.length,2);assert.equal(calls[1][0],OEM);assert.ok(text.some(s=>s.includes('Open manufacturer portal')));assert.ok(text.some(s=>s.includes('licensed manual copy unavailable')));assert.match(announcements.at(-1),/Manufacturer portal requested/);
  panel.close();assert.equal(panel.isOpen,false);assert.equal(click(400,1050,e),false);assert.equal(calls.length,2);
  assert.equal(requests.length,1);assert.equal(JSON.stringify(record),saved);
 }finally{panel.dispose();globalThis.fetch=oldFetch;}
});
test('exact production desktop dispatcher supplies real pointer/keyboard event, XR remains no-open fallback and no native authority change',()=>{
 const s=readFileSync(new URL('../src/lib/crystal-palace/palace-vr.js',import.meta.url),'utf8');
 assert.match(s,/listen\(canvas, 'pointerdown', event => \{[\s\S]*?if\(!handled\)handled=referencePanel.select\(referenceRay,event\);/);
 assert.match(s,/listen\(canvas,'keydown',e => \{\s*if\(referencePanel.key\(e.code,e\)\)/);
 assert.match(s,/item.controller.addEventListener\('selectstart',[\s\S]*?if\(referencePanel.select\(referenceRay\)\)return;/);
 assert.match(s,/listen\(targetMenu, 'change', \(\) => \{\s*culture\?\.end\(\);\s*instruments.close\(\);\s*referencePanel.close\(\);/);
});
