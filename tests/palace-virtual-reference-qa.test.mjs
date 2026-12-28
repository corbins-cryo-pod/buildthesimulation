// Exact wrapper protocol, extracted from the source to exercise the local
// dispatch boundary without constructing WebGL or claiming a browser event.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/lib/crystal-palace/palace-vr.js',import.meta.url),'utf8');
const start=source.indexOf('  function virtualRetire(reason){'),end=source.indexOf('  function referenceQAPublish(){');
assert.ok(start>0&&end>start);
const protocol=new Function('deps',`const {virtualQA,culture,canvas,document,renderer,referencePanel,camera,furniture,lamps,THREE,KeyboardEvent,performance,virtualOuterClear,canUseRoute,announce,virtualPublish,nativeDesktopView,desktopPatchRay,sampleReferenceDesktopPointer,sameReferenceDesktopPair}=deps;${source.slice(start,end)};return {virtualArm,virtualCanvasEdge,virtualRetire,virtualVisible};`);
function fixture(enabled=true){
 const canvas={},lamps={},owner=Symbol('source fixture owner'),epoch=Symbol('private fixture epoch'),gl={},calls=[],events=[];
 class KeyFixture{constructor(values){Object.assign(this,values);}}
 const state=enabled?{phase:'setup',owner:null,view:null,epoch:null,pointer:null,frame:0,draws:[],edges:[],reason:null,gl:null,deadline:null,observation:null,closedPanel:null}:null;
 let clear=true,time=1,pending=false,closeDown=false,admit=true;const panel={isOpen:false};
 const view={cancelCloseEdge(){closeDown=false;},retire(){calls.push('retire');panel.isOpen=false;return true;},state(){return {mode:'static-closed',visible:false};},closeEdge(e,phase){if(!e.close)return null;if(phase==='pointerdown'){closeDown=true;return {armed:true};}if(!closeDown)return null;closeDown=false;panel.isOpen=false;return {epoch};}};
 const culture={nativeWedgeAudit:()=>({ready:true,custody:{mode:'coupon',placement:{mode:'installed-owner'},couponSession:{revision:1,operations:[{}]},program:{memory:{revision:1}}},pose:{readonly:false}}),nativeXRClaim:()=>owner,observeReferenceParked:()=>({valid:admit}),get referenceOpen(){return panel.isOpen;},cancelVirtualReferenceDesktopPair(){pending=false;calls.push('cancel-pair');},virtualReferenceDesktopEdge(o,b,c,e,phase,panel,outer,ep,l){assert.equal(o,owner);assert.equal(l,lamps);if(!e.nameplate){pending=false;return null;}if(phase==='pointerdown'){pending=true;return {faceIndex:42,pointWorldM:[0,0,0]};}if(!pending)return null;pending=false;panel.isOpen=true;return {faceIndex:42,pointWorldM:[0,0,0],presentation:view};},virtualReferenceFreshPower(o,r,k){return o===owner&&r.power&&k===epoch;},pointer(type,e,r,k){assert.equal(k,epoch);calls.push(type);return type==='down';}};
 const p=protocol({virtualQA:state,culture,canvas,document:{activeElement:canvas},renderer:{getContext:()=>gl},referencePanel:panel,camera:{},furniture:{group:{}},lamps,THREE:{},KeyboardEvent:KeyFixture,performance:{now:()=>time},virtualOuterClear:()=>clear,canUseRoute:()=>true,announce:t=>events.push(t),virtualPublish:()=>{},nativeDesktopView:{interrupt(){calls.push('interrupt');},validate:()=>true,begin(){}},desktopPatchRay:e=>e,sampleReferenceDesktopPointer:({event})=>event.isTrusted?event:null,sameReferenceDesktopPair:(a,b)=>!!a&&!!b&&a.pointerId===b.pointerId});
 const event=(type,extra={})=>({type,isTrusted:true,isPrimary:true,button:0,target:canvas,pointerId:1,buttons:type==='pointerdown'?1:0,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra});
 const chord=(extra={})=>new KeyFixture({...event('keydown'),code:'KeyR',altKey:true,shiftKey:true,ctrlKey:false,metaKey:false,repeat:false,...extra});
 return {state,p,canvas,calls,events,panel,event,chord,setClear:v=>clear=v,setAdmit:v=>admit=v,setTime:v=>time=v};
}
test('explicit QA wrapper synthetic protocol: default unaffected, arm never opens, misses never fall through, fresh discrete only',()=>{
 const no=fixture(false);assert.equal(no.p.virtualArm(no.chord()),false);assert.equal(no.p.virtualCanvasEdge(no.event('pointerdown')),false);assert.deepEqual(no.calls,[]);
 const f=fixture();assert.equal(f.p.virtualArm(f.chord({isTrusted:false})),false);assert.equal(f.p.virtualArm(f.chord({repeat:true})),false);f.setAdmit(false);assert.equal(f.p.virtualArm(f.chord()),true);assert.equal(f.state.phase,'setup');f.setAdmit(true);
 assert.ok(f.p.virtualArm(f.chord()));assert.equal(f.state.phase,'armed');assert.equal(f.panel.isOpen,false);assert.deepEqual(f.state.edges,[]);
 const miss=f.event('pointerdown',{power:true});assert.ok(f.p.virtualCanvasEdge(miss));assert.ok(miss.prevented&&miss.stopped);assert.ok(f.p.virtualCanvasEdge(f.event('pointerup',{power:true})));assert.equal(f.state.phase,'armed');assert.deepEqual(f.calls,[]);
 f.p.virtualCanvasEdge(f.event('pointerdown',{nameplate:true}));f.p.virtualCanvasEdge(f.event('pointerup',{isPrimary:false}));f.p.virtualCanvasEdge(f.event('pointerup',{nameplate:true}));assert.equal(f.state.phase,'armed');
 f.p.virtualCanvasEdge(f.event('pointerdown',{nameplate:true}));f.p.virtualCanvasEdge(f.event('pointerup',{nameplate:true}));assert.equal(f.state.phase,'active');assert.ok(f.panel.isOpen);assert.ok(f.p.virtualVisible());
 f.p.virtualCanvasEdge(f.event('pointerdown',{power:true}));f.p.virtualCanvasEdge(f.event('pointerup',{power:true}));assert.equal(f.state.phase,'active');assert.ok(!f.calls.includes('down'));
 f.p.virtualCanvasEdge(f.event('pointerdown',{close:true}));f.p.virtualCanvasEdge(f.event('pointerup',{close:true}));assert.equal(f.state.phase,'closed');assert.equal(f.panel.isOpen,false);assert.equal(typeof f.state.epoch,'symbol');
 f.p.virtualCanvasEdge(f.event('pointerup',{power:true}));assert.ok(!f.calls.includes('down'));
 f.p.virtualCanvasEdge(f.event('pointerdown',{power:true}));f.p.virtualCanvasEdge(f.event('pointerup',{power:true}));assert.equal(f.state.phase,'complete');assert.equal(f.state.epoch,null);assert.deepEqual(f.calls.filter(x=>x==='down'||x==='up'),['down','up']);
 f.p.virtualCanvasEdge(f.event('pointerdown',{power:true}));assert.equal(f.calls.filter(x=>x==='down').length,1);
});
test('explicit QA wrapper synthetic protocol: actual owner gating and retirement consume stale pending input',()=>{
 const f=fixture();f.p.virtualArm(f.chord());f.p.virtualCanvasEdge(f.event('pointerdown',{nameplate:true}));f.setClear(false);f.p.virtualCanvasEdge(f.event('pointerup',{nameplate:true}));assert.equal(f.state.phase,'failed');assert.equal(f.state.owner,null);assert.equal(f.panel.isOpen,false);assert.ok(!f.calls.includes('down'));
 const g=fixture();g.p.virtualArm(g.chord());g.p.virtualCanvasEdge(g.event('pointerdown',{nameplate:true}));g.p.virtualCanvasEdge(g.event('pointerup',{nameplate:true}));assert.equal(g.state.phase,'active');g.setTime(100000);g.p.virtualCanvasEdge(g.event('pointerdown',{close:true}));assert.equal(g.state.phase,'failed');assert.equal(g.state.epoch,null);assert.equal(g.panel.isOpen,false);assert.equal(g.calls.filter(x=>x==='retire').length,1);
});

test('explicit QA status badge synthetic DOM protocol: absent before arm/default, one noninteractive current-stage node',()=>{
 const p0=source.indexOf('  function virtualPublish(){'),p1=source.indexOf('  function virtualRetire(reason){');assert.ok(p0>0&&p1>p0);
 const publish=new Function('deps',`const {virtualQA,root,stage,document,ready,camera,canvas,renderer,referencePanel,virtualOuterClear,observePalaceGraphics}=deps;${source.slice(p0,p1)};return virtualPublish;`);
 const nodes=[],created=[],root={dataset:{}},stage={append(b){b.parentElement=this;nodes.push(b);}},document={createElement(tag){assert.equal(tag,'div');const b={style:{},dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;}};created.push(b);return b;}};
 const gl={},state={phase:'setup',draws:[],edges:[],gl:null,epoch:null};
 const deps={virtualQA:null,root,stage,document,ready:false,camera:{},canvas:{},renderer:{getContext:()=>gl},referencePanel:{isOpen:false},virtualOuterClear:()=>true,observePalaceGraphics:()=>true};
 publish(deps)();assert.equal(created.length,0);assert.deepEqual(root.dataset,{});
 const update=publish({...deps,virtualQA:state});update();assert.equal(created.length,0);assert.equal(JSON.parse(root.dataset.wedgeVirtualReferenceAudit).phase,'setup');
 state.phase='armed';update();assert.equal(nodes.length,1);const b=nodes[0];assert.equal(b.parentElement,stage);assert.equal(b.style.position,'absolute');assert.equal(b.style.pointerEvents,'none');assert.equal(b.style.left,'8px');assert.equal(b.style.top,'8px');assert.deepEqual(b.attrs,{role:'status','aria-live':'polite'});assert.equal(b.textContent,'QA EVIDENCE\nREAD-ONLY · ARMED');
 state.phase='active';update();update();assert.equal(nodes.length,1);assert.equal(b.textContent,'QA EVIDENCE\nREAD-ONLY · ACTIVE');state.phase='closed';update();assert.equal(b.textContent,'QA EVIDENCE\nREAD-ONLY · CLOSED');assert.equal(created.length,1);
});
