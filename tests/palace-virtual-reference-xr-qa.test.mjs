// Pure coordinator routing/retirement protocol. Fake scope/render leases are
// explicitly synthetic; actual recovered source fixtures are tested separately.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {explicitVirtualReferenceXRQA} from '../src/lib/crystal-palace/native-reference-xr.js';
const source=await readFile(new URL('../src/lib/crystal-palace/native-reference-xr-qa.js',import.meta.url),'utf8');
const build=new Function('createVirtualReferenceXRFixture','explicitVirtualReferenceXRQA',source.replace(/^import .*;$/m,'').replace('export function createPalaceVirtualReferenceXRQA','function createPalaceVirtualReferenceXRQA')+'\nreturn createPalaceVirtualReferenceXRQA;');
const query='?route=bond&stop=4&graphics=fast&wedgePlacement=installed&wedgeQA=1&wedgeXRQA=1&wedgeVirtualReferenceXRQA=1';
function fixture(q=query){
 const owner=Symbol('actual fixture owner'),epoch=Symbol('fixture private modal epoch'),calls=[],emits=[],gl={},session={},rig={matrixWorld:new T.Matrix4()},renderer={xr:{isPresenting:true,getSession:()=>session},getContext:()=>gl};
 let outer=true,ownerNow=owner,scopeReady=true,armed=false,retired=false,retireCallback,activeGate=false,t=1,pending=false,closeDown=false,powerDown=false,drawOkay=true,scopeCreates=0;
 const panel={isOpen:false};let modal=false;
 const draw={matrixWorld:new T.Matrix4().toArray(),frameId:1,nodeId:1,textureId:1,aimPointWorldM:[0,0,0]};
 function lease(kind){return {finish(){calls.push(['finish',kind]);return drawOkay?draw:null;}};}
 const viewpoint={observe:()=>({valid:modal,reason:modal?'virtual-content-ready':'virtual-presentation-retired'}),state:()=>({visible:panel.isOpen,mode:panel.isOpen?'virtual':'static-closed'}),armXRDraw:()=>lease('pane'),
   cancelCloseEdge(){closeDown=false;calls.push(['cancel-close']);},retire(){modal=panel.isOpen=false;calls.push(['retire-view']);},closeXREdge(e){
     if(!e.close)return null;
     if(e.phase==='selectstart'){closeDown=true;return {armed:true};}
     if(closeDown){closeDown=false;modal=panel.isOpen=false;return {epoch};}return null;
   }};
 const route={observeReferenceParked:o=>({valid:o===ownerNow}),nativeXRClaim:()=>ownerNow,get referenceOpen(){return modal;},
   cancelVirtualReferenceXRPair(){pending=powerDown=false;calls.push(['cancel-pair']);},armVirtualReferenceXRNameplateDraw:o=>{assert.equal(o,owner);return lease('tag');},
   virtualReferenceXREdge(o,b,c,s,e,p,outer,ep,l){assert.equal(o,owner);assert.equal(ep,undefined);calls.push(['tag',e.phase]);if(!e.nameplate){pending=false;return null;}if(e.phase==='selectstart'){pending=true;return {faceIndex:209,pointWorldM:[0,0,1]};}if(pending){pending=false;modal=panel.isOpen=true;return {faceIndex:209,pointWorldM:[0,0,1],presentation:viewpoint};}return null;},
   virtualReferenceXRFreshPower(o,s,e,ep){assert.equal(o,owner);assert.equal(ep,epoch);calls.push(['power',e.phase]);if(!e.power)return false;if(e.phase==='selectstart')return powerDown=true;if(powerDown){powerDown=false;return true;}return false;}};
 const fakeScope={update:()=>armed&&!retired,event(e,visit){if(!armed)return false;if(!retired&&e.hand==='right'&&e.type!=='selectend')visit({phase:e.type,origin:[0,0,0],direction:[0,0,-1],...e});return true;},
   consume:()=>false,retire(why){if(retired)return false;retired=true;retireCallback(why);return true;},remove(s){if(s==='right')this.retire('source removed');},report:()=>({phase:retired?'retired':armed?'armed':'setup',armed:armed&&!retired})};
 const make=build(async options=>{scopeCreates++;retireCallback=options.retire;return scopeReady?fakeScope:null;},explicitVirtualReferenceXRQA);
 const app=make({query:q,T,scene:{},renderer,canvas:{},camera:{},rig,route:()=>route,bench:()=>({}),panel,lights:()=>({}),nativeGate:()=>({active:activeGate}),outer:()=>outer,graphics:()=>true,publish:x=>emits.push(x),announce:x=>calls.push(['announce',x]),resolveSource:()=>null,now:()=>t});
 const audit={ready:true,pose:{readonly:false},custody:{mode:'coupon',placement:{mode:'installed-owner'},couponSession:{revision:1,operations:[{}]},program:{memory:{revision:1,count:1}}},worldRays:{power:{origin:[0,0,0],direction:[0,0,-1]}}};
 const e=(type,vars={})=>({type,hand:'right',inputSource:{handedness:vars.hand??'right'},frame:{session},...vars});
 const prepare=async()=>{assert.equal(app.beforeFrame(t,{},audit),null);await Promise.resolve();assert.equal(app.state().scopeReady,true);};
 const arm=()=>{armed=true;const w=app.beforeFrame(++t,{},audit);assert.equal(app.state().phase,'armed');assert.ok(w);app.afterFrame(w);return w;};
 const open=()=>{app.event(e('selectstart',{nameplate:true}));app.event(e('select',{nameplate:true}));app.event(e('selectend'));assert.equal(app.state().phase,'active');};
 return {app,owner,epoch,calls,emits,renderer,rig,route,panel,audit,e,prepare,arm,open,get creates(){return scopeCreates;},setOuter:v=>outer=v,setOwner:v=>ownerNow=v,setGate:v=>activeGate=v,setDraw:v=>drawOkay=v,setTime:v=>t=v};
}
test('XR evidence coordinator default/duplicate/ordinary URL is absent, actual prep only exact r1 bank1 and no native hold',async()=>{
 for(const q of ['',query+'&stop=4',query.replace('graphics=fast','graphics=balanced'),query.replace('wedgeVirtualReferenceXRQA=1','wedgeVirtualReferenceQA=1')])assert.equal(fixture(q).app,null);
 const f=fixture();f.setGate(true);f.app.beforeFrame(1,{},f.audit);assert.equal(f.creates,0);
 f.setGate(false);const bad=structuredClone(f.audit);bad.custody.couponSession.revision=0;f.app.beforeFrame(1,{},bad);assert.equal(f.creates,0);
 await f.prepare();assert.equal(f.creates,1);assert.equal(f.app.blocks(),false);assert.equal(f.app.event(f.e('selectstart')),false);
 assert.equal(f.app.beforeFrame(1,{},f.audit),null);assert.equal(f.app.state().phase,'setup');assert.equal(f.app.state().panelState,null);
});
test('XR evidence coordinator synthetic raw dispatch stays exclusive, fixed pane waits real draw and fresh explicit epoch only',async()=>{
 const f=fixture();await f.prepare();f.arm();assert.equal(f.app.blocks(),true);assert.equal(f.app.state().sourceDraws,1);
 assert.equal(f.app.event(f.e('selectstart',{power:true})),true);assert.equal(f.app.event(f.e('select',{power:true})),true);assert.equal(f.app.state().phase,'armed');
 assert.ok(f.app.consume({},'selectend'));f.open();assert.equal(f.app.visible(),true);assert.equal(f.app.state().panelState.visible,true);
 f.setDraw(false);let w=f.app.beforeFrame(5,{},f.audit);f.app.afterFrame(w);assert.equal(f.app.state().phase,'active');assert.equal(f.app.state().pane,null);
 f.setDraw(true);w=f.app.beforeFrame(6,{},f.audit);f.app.afterFrame(w);assert.equal(f.app.state().paneDraws,1);
 assert.equal(f.app.event(f.e('selectstart',{hand:'left',close:true})),true);assert.equal(f.app.state().raw.at(-1).visited,false);
 f.app.event(f.e('selectstart',{close:true}));f.app.event(f.e('select',{close:true}));f.app.event(f.e('selectend'));assert.equal(f.app.state().phase,'closed');assert.equal(f.app.state().closedPanel.visible,false);assert.equal(f.app.state().privateEpochAvailable,true);
 f.app.event(f.e('select',{hand:'left',power:true}));assert.equal(f.app.state().raw.at(-1).visited,false);
 f.app.event(f.e('selectstart',{power:true}));assert.equal(f.app.state().phase,'closed');f.app.event(f.e('select',{power:true}));assert.equal(f.app.state().phase,'complete');assert.equal(f.app.state().privateEpochAvailable,false);
 f.app.retire('actual XR session ended');assert.equal(f.app.state().phase,'complete');assert.equal(f.app.state().scope.phase,'retired');f.renderer.xr.isPresenting=false;assert.equal(f.app.blocks(),false);
 assert.deepEqual(f.calls.filter(x=>x[0]==='power'),[['power','selectstart'],['power','select']]);
});
test('XR evidence retirement: actual outer/rig/source/deadline changes never fall through or act on another source',async()=>{
 for(const reason of ['outer','rig','source','deadline','escape']){
   const f=fixture();await f.prepare();f.arm();f.open();
   if(reason==='outer')f.setOuter(false);
   else if(reason==='rig')f.rig.matrixWorld.makeTranslation(.001,0,0);
   else if(reason==='source')f.app.remove('right');
   else if(reason==='deadline')f.setTime(90001+6);
   else{const e={type:'keydown',code:'Escape',isTrusted:true,cancelable:true,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};assert.equal(f.app.blockDOM(e,{}),true);assert.ok(e.prevented&&e.stopped);}
   assert.equal(f.app.beforeFrame(10,{},f.audit),null);assert.equal(f.app.state().phase,'failed',reason);assert.equal(f.app.state().privateEpochAvailable,false);assert.equal(f.panel.isOpen,false);
   assert.ok(f.app.event(f.e('select',{power:true})));assert.ok(f.app.consume({},'selectend'));assert.equal(f.calls.filter(x=>x[0]==='power').length,0);
 }
});
test('actual Palace integration source has only explicit exclusive raw precedence and one ordinary natural render',async()=>{
 const vr=await readFile(new URL('../src/lib/crystal-palace/palace-vr.js',import.meta.url),'utf8');
 assert.ok(vr.includes('createPalaceVirtualReferenceXRQA({query:firstParams'));
 assert.ok(vr.includes("listen(session,kind,e=>{if(!virtualReferenceXR?.event(e))inputGate.event(kind,e);})"));
 assert.ok(vr.indexOf("listen(session,kind,e=>{if(!virtualReferenceXR?.event(e))inputGate.event(kind,e);})")<vr.indexOf('await renderer.xr.setSession(session)'));
 for(const kind of ['selectstart','selectend'])assert.ok(vr.includes("virtualReferenceXR?.consume(e.data,'"+kind+"')||nativeXR?.consume(e.data,'"+kind+"')"));
 assert.ok(vr.includes('const witness=virtualReferenceXR.beforeFrame(time,frame,wedgeXRFrameAudit);\n      try{renderPalace();}finally{virtualReferenceXR.afterFrame(witness);}'));
 assert.ok(vr.includes('if(!virtualReferenceXR?.blocks())nativeXR?.update(frame);'));
 assert.ok(vr.includes('visibleVirtualQA&&virtualQA?.phase===\'active\'||virtualReferenceXR?.visible()||canUseRoute()'));
});
