import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import zlib from'node:zlib';import crypto from'node:crypto';import * as T from'three';import {GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import * as D from'../src/lib/equipment/08-09/documentary.mjs';import * as L from'../src/lib/equipment/08-09/comparison-ledger.mjs';import{chartData,updateCharts}from'../src/lib/equipment/08-09/comparison-charts.mjs';import{deskFov,deskViews,plaqueRasterSize,plaqueRegions,fitPlaqueLine}from'../src/lib/equipment/08-09/comparison-rig.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent??=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};globalThis.createImageBitmap??=async()=>({width:512,height:512,close(){}});
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function gltf(asset){const p=D.assets[asset],b=read('../public'+p.url);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256);let raw=b;if(asset==='history'){raw=zlib.gunzipSync(b);assert.equal(raw.length,p.rawBytes);assert.equal(sha(raw),p.rawSHA)}return new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')}
function rows(g){g.scene.updateMatrixWorld(true);const out=[];g.scene.traverse(o=>{if(!o.isMesh)return;out.push({name:o.name,position:Array.from(o.geometry.attributes.position.array),index:Array.from(o.geometry.index?.array??[]),matrix:o.matrixWorld.toArray(),material:o.material.color?.getHexString(),visible:o.visible})});return out}
const cards={low:[3,4,4,5,4],near:[7,8,9,8,8],high:[11,12,13,12,12]};
for(const mode of ['low','near','high'])for(const offset of [-2,0,2])for(const step of [0,1,2,3,4])test('Exact synthetic integer arithmetic '+mode+'/'+offset+'/'+step,()=>{
 const s={...L.initial(),mode,offset,step},a=L.solve(s),count=step+1,n=cards[mode].slice(0,count).reduce((x,y)=>x+y),m=n/count;
 assert.equal(a.mean,m);assert.equal(a.total,n);assert.equal(a.lower,(n-count)/count);assert.equal(a.upper,(n+count)/count);assert.equal(a.decision,n+count<8*count?'Below reference':n-count>8*count?'Above reference':'Overlaps reference');
 assert.deepEqual(a.rows,cards[mode].map((v,i)=>({index:i+1,raw:v+offset+3,baseline:offset+3,corrected:v,included:i<count})));
 assert.equal(a.curve.length,5);for(let i=0;i<5;i++)assert.equal(a.curve[i].mean,cards[mode].slice(0,i+1).reduce((x,y)=>x+y)/(i+1));
 assert.deepEqual(L.decodeBytes(new TextEncoder().encode(L.encode(s))),s);const chart=chartData(a);assert.equal(chart.included,count);assert.equal(chart.cursor,66+step*53);assert.equal(chart.reference,160);assert.equal(chart.raw.length,5);assert.equal(chart.corrected.length,5);assert.equal(chart.mean.length,5);assert.equal(chart.upper.length,5);assert.equal(chart.lower.length,5);
 assert.equal(L.report(s).measured,false);assert.equal(L.report(s).calibrated,false)
});
test('Original direct and historical exact geometry and complete separate source part owners',async()=>{
 for(const asset of ['direct','history']){const g=await gltf(asset),r=rows(g),n=D.resolveNodes(g,asset),o=D.documentaryOwners(n,asset),p=asset==='direct'?D.directParts:D.installedParts;
 assert.equal(r.length,D.assets[asset].meshes);assert.equal(r.reduce((v,x)=>v+(x.index.length||x.position.length/3)/3,0),D.assets[asset].triangles);assert.equal(n.size,D.assets[asset].nodes);assert.equal(o.owners.size,r.length);assert.equal(new Set(o.owners.values()).size,p.length);assert.equal(new Set(p.flatMap(x=>x.indices)).size,n.size);assert.equal(o.glazing.size,0)}
});
test('Separate source-supported 15 additive passive exterior meshes and exact untouched raw direct geometry',async()=>{
 const g=await gltf('direct'),before=rows(g),n=D.resolveNodes(g,'direct'),{owners}=D.documentaryOwners(n,'direct'),group=D.addCoverDetails(g,owners),after=rows(g);
 assert.deepEqual(after.slice(0,before.length),before);assert.equal(after.length,88);assert.equal(owners.size,88);assert.equal(group.children.length,15);
 assert.deepEqual(group.children.map(o=>owners.get(o)),[...Array(4).fill('46'),...Array(11).fill('47')]);
 for(const o of group.children){assert(o.geometry.attributes.position.count>0);assert(o.name.startsWith('Cover-derived '));assert.equal(o.material.transparent,false);assert.equal(o.visible,true)}
 const parts=group.children.slice(0,4),ticks=group.children.slice(4);for(const o of parts){const b=new T.Box3().setFromObject(o);assert(b.min.y>=.504-1e-7);assert(b.max.y<=.508)}for(const o of ticks){const b=new T.Box3().setFromObject(o);assert(b.min.x>.131&&b.max.x<.137&&b.min.z>=.1884&&b.max.z<.190)}
 group.visible=false;assert(group.children.every(o=>!D.effectiveVisible(o)));assert.deepEqual(rows(g).slice(0,before.length),before);group.visible=true;assert(group.children.every(D.effectiveVisible));
 assert.equal(D.previewPose(n,'direct',true,false,false),true);assert.equal(n.get(72).visible,false);assert([69,70,71].every(i=>!D.effectiveVisible(n.get(i))));
 assert.equal(D.previewPose(n,'direct',false,false,true),true);assert([69,70,71].every(i=>D.effectiveVisible(n.get(i))));assert.equal(D.previewPose(n,'direct',true,true,true),false)
});
test('Documentary source-scale camera plans and visible major exterior surfaces, four viewports',async()=>{
 for(const asset of ['direct','history']){const g=await gltf(asset),n=D.resolveNodes(g,asset),{owners,glazing}=D.documentaryOwners(n,asset);if(asset==='direct')D.addCoverDetails(g,owners);
 const views=asset==='direct'?D.directViews:D.historyViews,ids=asset==='direct'?{whole:'0',port:'8',coil:'21',control:'47','remote-top':'46',side:'2',rear:'65'}:{whole:'25',port:'36',coil:'27',control:'61',side:'44',rear:'3'};
 for(const w of [255,325,703,1328])for(const view of Object.keys(views)){const aspect=w/(w<400?340:680),p=D.viewPlan(asset,view,aspect);assert(p&&p.fov>=38&&p.fov<175);const cam=new T.PerspectiveCamera(p.fov,aspect,.006,15);cam.position.set(...p.position);cam.lookAt(...p.target);cam.updateMatrixWorld(true);if(ids[view]){const point=D.visiblePartPoint(g.scene,cam,owners,glazing,ids[view]);assert(point,asset+' '+view+' '+w)}}}
 for(const v of Object.keys(deskViews))for(const w of[255,325,703,1328])assert(deskFov(v,w/680)>0);
});
test('Canonical raw malformed, byte-level UTF8 and revision/step boundaries',()=>{
 const s=L.initial(),raw=L.encode(s);for(const x of[' '+raw,raw+'\n',raw.replace('"revision":0','"revision":-0'),raw.replace('"revision":0','"revision":0,"revision":0'),raw.replace('"equipment":"08-09"','"equipment":"08-08"'),raw.replace('"mode":"low"','"mode":"bad"'),raw.replace('"offset":0','"offset":3'),raw.replace('"step":0','"step":5')])assert.throws(()=>L.decode(x));
 assert.throws(()=>L.decodeBytes(Uint8Array.from([239,187,191,...new TextEncoder().encode(raw)])));assert.throws(()=>L.decodeBytes(Uint8Array.from([255])));assert.throws(()=>L.decodeBytes(new Uint8Array(2049)));assert.throws(()=>L.transition(s,'step-minus'));assert.throws(()=>L.transition({...s,step:4},'step-plus'));assert.throws(()=>L.transition({...s,revision:Number.MAX_SAFE_INTEGER},'reset'));assert.throws(()=>L.transition(s,'reset',1));assert.throws(()=>L.transition(s,'wrong'));assert.equal(L.transition(s,'mode','high').revision,1);assert.equal(L.transition(s,'step-plus').step,1)
});
test('No gas or machine commands, detached board exact nine targets',()=>{
 assert.equal(Object.keys(L.targets).length,9);for(const v of Object.values(L.targets)){const next=v[0]==='step-minus'?L.transition({...L.initial(),step:1},...v):L.transition(L.initial(),...v);assert.equal(next.revision,1)}for(const id of['gas','vacuum','pump','calibrate','load','blank','replay','valve'])assert.throws(()=>L.transition(L.initial(),id))
});
test('Aspect-matched physical plaques and native ink placement',()=>{
 const [w,h]=plaqueRasterSize(.2,.071);assert.deepEqual([w,h],[410,145]);const r=plaqueRegions(w,h,1)[0];const g={font:'',measureText(){const n=Number(/(\d+)px/.exec(this.font)[1]);return{actualBoundingBoxLeft:0,actualBoundingBoxRight:2*n,actualBoundingBoxAscent:n,actualBoundingBoxDescent:0}}};const fit=fitPlaqueLine(g,'WINDOW -',r);assert(fit.fontSize>0&&fit.inkWidth<=r.width&&fit.inkHeight<=r.height)
});
test('Exact existing legacy route nav and responsive native source view semantics',()=>{
 const p=read('../src/pages/simulations/equipment/08-09/review.astro').toString(),old=read('../src/pages/simulations/equipment/08-09/simulator.astro').toString();assert.equal((p.match(/data-bts-preserve-backdrop="true"/g)||[]).length,2);assert.equal((p.match(/<option value="" disabled selected>Unknown<\/option>/g)||[]).length,3);assert(p.includes('overflow-wrap:anywhere;word-break:normal;min-width:0'));assert(p.includes('font-style:normal'));assert(p.includes('BG 800 387'));assert(old.includes('/simulations/equipment/08-09/review/'));assert(p.includes('No current fictional comparison.'));assert(p.includes('Cover detail')||p.includes('cover detail'))
});

test('Added exterior geometry has separately visible actual Three source silhouette at matched original camera, not ornamental hidden meshes',async()=>{
 const g=await gltf('direct'),n=D.resolveNodes(g,'direct'),{owners}=D.documentaryOwners(n,'direct'),extra=D.addCoverDetails(g,owners);g.scene.updateMatrixWorld(true);
 let hits=0,old=0;
 for(const w of [255,325,703,1328])for(const view of ['remote-top','control']){
  const h=w<400?340:680,p=D.viewPlan('direct',view,w/h),cam=new T.PerspectiveCamera(p.fov,w/h,.006,15);cam.position.set(...p.position);cam.lookAt(...p.target);cam.updateMatrixWorld(true);const ray=new T.Raycaster();
  for(const o of extra.children.filter(o=>view==='remote-top'?o.name.includes('cap key passive face'):o.name.includes('scale index'))){
   const b=new T.Box3().setFromObject(o),pts=[];
   for(const u of [0,1])for(const v of[0,1]){const x=b.min.x+u*(b.max.x-b.min.x),q=new T.Vector3(x,view==='remote-top'?b.max.y:b.min.y+v*(b.max.y-b.min.y),view==='remote-top'?b.min.z+v*(b.max.z-b.min.z):b.max.z).project(cam);pts.push([(q.x+1)*w/2,(1-q.y)*h/2])}
   const dims=[0,1].map(k=>Math.max(...pts.map(p=>p[k]))-Math.min(...pts.map(p=>p[k])));assert(dims[0]>2&&dims[1]>1.25,o.name+' '+w+' projected '+dims);
   for(let u=0;u<3;u++)for(let v=0;v<3;v++){const f=(u+.5)/3,t=(v+.5)/3,x=b.min.x+f*(b.max.x-b.min.x),q=new T.Vector3(x,view==='remote-top'?b.max.y:b.min.y+t*(b.max.y-b.min.y),view==='remote-top'?b.min.z+t*(b.max.z-b.min.z):b.max.z).project(cam);assert(Math.abs(q.x)<1&&Math.abs(q.y)<1);ray.setFromCamera(q,cam);const hit=ray.intersectObject(g.scene,true).find(x=>D.effectiveVisible(x.object));assert.equal(hit?.object,o);hits++}
   const center=b.getCenter(new T.Vector3());if(view==='remote-top')center.y=b.max.y;else center.z=b.max.z;ray.setFromCamera(center.project(cam),cam);extra.visible=false;const first=ray.intersectObject(g.scene,true).find(x=>D.effectiveVisible(x.object));assert.equal(first?.object.name,view==='remote-top'?'Controller_cap':'Vertical_readout');old++;extra.visible=true;
  }
 }
 assert.equal(hits,468);assert.equal(old,52)
});

test('Every named HLT documentary group has genuine reciprocal source anchor at its default inspection camera, all four viewport widths',async()=>{
 let anchors=0;
 for(const asset of ['direct','history']){const g=await gltf(asset),nodes=D.resolveNodes(g,asset),{owners,glazing}=D.documentaryOwners(nodes,asset),detail=asset==='direct'?D.addCoverDetails(g,owners):null;g.scene.updateMatrixWorld(true);
 const parts=asset==='direct'?D.directParts:D.installedParts;
 for(const w of [255,325,703,1328])for(const part of parts){
  if(asset==='direct'){assert(D.applyInspectionMask(nodes,asset,part.view));assert.equal(nodes.get(1).visible,part.view!=='feet')}
  const h=w<400?340:680,v=D.viewPlan(asset,part.view,w/h),cam=new T.PerspectiveCamera(v.fov,w/h,.006,15);cam.position.set(...v.position);cam.lookAt(...v.target);cam.updateMatrixWorld(true);
  const p=D.visiblePartPoint(g.scene,cam,owners,glazing,part.id);assert(p,asset+' '+part.id+' '+w);const q=p.clone().project(cam),r=new T.Raycaster();assert(Math.abs(q.x)<.90&&Math.abs(q.y)<.82&&Math.abs(q.z)<1);r.setFromCamera(q,cam);const first=r.intersectObject(g.scene,true).find(x=>D.effectiveVisible(x.object)&&!glazing.has(x.object));assert.equal(owners.get(first?.object),part.id);assert(first.point.distanceTo(p)<1e-7);anchors++;
  if(asset==='direct'&&['4','73'].includes(part.id)){const want=part.id==='4'?[-.198977783628,0,.104399999904]:[-.2751,.4796,.0887];assert(p.distanceTo(new T.Vector3(...want))<.0002);assert.equal(part.view,part.id==='4'?'feet':'cord')}
 }
 if(detail){detail.visible=false;for(const id of ['4','73']){const part=parts.find(x=>x.id===id);assert(D.applyInspectionMask(nodes,asset,part.view));const v=D.viewPlan(asset,part.view,255/340),cam=new T.PerspectiveCamera(v.fov,255/340,.006,15);cam.position.set(...v.position);cam.lookAt(...v.target);cam.updateMatrixWorld(true);assert(D.visiblePartPoint(g.scene,cam,owners,glazing,id))}}
 }
 assert.equal(anchors,116)
});

test('Underside mask changes only authored toe guard visibility and preserves physical source bytes',async()=>{
 const g=await gltf('direct'),nodes=D.resolveNodes(g,'direct'),before=rows(g);assert(D.applyInspectionMask(nodes,'direct','feet'));const masked=rows(g);assert.deepEqual(masked.map((r,i)=>({...r,visible:before[i].visible})),before);assert.deepEqual(masked.filter((r,i)=>r.visible!==before[i].visible).map(r=>r.name),['Toe_guard']);assert.equal(nodes.get(1).visible,false);assert.equal(D.applyInspectionMask(nodes,'direct','unknown'),false);assert.equal(nodes.get(1).visible,false);assert(D.applyInspectionMask(nodes,'direct','cord'));assert.deepEqual(rows(g),before);
});

test('Source charts change actual SVG hidden content attributes, not HTMLElement-only hidden property',()=>{
 // SVGElement derives from Element, not HTMLElement. This attribute-aware
 // native-shaped model deliberately has no reflecting hidden property.
 // An old assignment would create an expando and leave the actual SSR
 // hidden attribute selected by .hlt-graph[hidden] permanently present.
 class SvgNode{
  constructor(tag){this.tag=tag;this.attrs=new Map();this.kids=[];this.textContent='';this.ownerDocument=doc}
  setAttribute(k,v){this.attrs.set(k,String(v))}
  hasAttribute(k){return this.attrs.has(k)}
  toggleAttribute(k,force){if(force)this.attrs.set(k,'');else this.attrs.delete(k);return this.attrs.has(k)}
  replaceChildren(...v){this.kids=v}
 }
 const doc={createElementNS:(_ns,tag)=>new SvgNode(tag)},elements=new Map();
 for(const k of ['plan','curve','plan-geometry','curve-geometry','chart-note'])elements.set(k,new SvgNode(k.endsWith('geometry')?'g':k==='chart-note'?'p':'svg'));
 const get=k=>elements.get(k),plan=get('plan'),curve=get('curve');plan.setAttribute('hidden','');curve.setAttribute('hidden','');
 const legacy=new SvgNode('svg');legacy.setAttribute('hidden','');legacy.hidden=false;assert.equal(legacy.hasAttribute('hidden'),true,'modeled exact old SVG expando is not a reflected DOM attribute');
 const state=L.initial(),result=L.solve(state);
 updateCharts(get,result,state);
 for(const el of [plan,curve]){assert.equal(el.hasAttribute('hidden'),false);assert.equal(Object.hasOwn(el,'hidden'),false)}
 assert.equal(get('plan-geometry').kids.length,11);assert.equal(get('curve-geometry').kids.length,5);assert.match(get('chart-note').textContent,/prefix contains 1 of five/);
 const next={...state,mode:'high',step:4};updateCharts(get,L.solve(next),next);assert.equal(get('plan-geometry').kids.length,15);assert.equal(get('curve-geometry').kids.length,5);
 updateCharts(get,null,null);for(const el of [plan,curve]){assert.equal(el.hasAttribute('hidden'),true);assert.equal(Object.hasOwn(el,'hidden'),false)}assert.equal(get('plan-geometry').kids.length,0);assert.equal(get('curve-geometry').kids.length,0);assert.equal(get('chart-note').textContent,'Current fictional comparison unavailable. No chart is inferred.');
 updateCharts(get,result,state);assert.equal(plan.hasAttribute('hidden'),false);assert.equal(curve.hasAttribute('hidden'),false);
});

test('Every current dynamically created chart mark uses its station-local global child CSS, including the prefix cursor',()=>{
 // Client-created SVGElement children do not receive the Astro compiler's
 // server scope attribute. The parent station article is scoped; its
 // dynamic child selector must be explicitly global, not site-wide.
 const source=read('../src/pages/simulations/equipment/08-09/review.astro').toString();
 const cursor='.hlt0809 :global(.graph-cursor){fill:none;stroke:var(--hlt-grid);stroke-width:1.2;stroke-dasharray:3 3}';
 assert.equal(source.split(cursor).length,2,'one station-local dynamic cursor rule, preserving the exact source stroke and dash');
 assert.doesNotMatch(source,/(?:^|[}])\s*\.graph-cursor\s*\{/m,'old compiler-scoped child selector cannot reach a client-generated path');
 const styleNames=['raw-bar','corrected-bar','window-dot','interval-band','reference-line','mean-line','graph-cursor'];
 for(const name of styleNames)assert.ok(source.includes('.hlt0809 :global(.'+name+'){'),'runtime child CSS remains inside HLT station: '+name);
 class SvgNode{
  constructor(tag){this.tag=tag;this.attrs=new Map();this.kids=[];this.textContent='';this.ownerDocument=doc}
  setAttribute(k,v){this.attrs.set(k,String(v))}
  toggleAttribute(k,force){if(force)this.attrs.set(k,'');else this.attrs.delete(k);return this.attrs.has(k)}
  replaceChildren(...v){this.kids=v}
 }
 const doc={createElementNS:(ns,tag)=>{assert.equal(ns,'http://www.w3.org/2000/svg');return new SvgNode(tag)}};
 const elements=new Map(['plan','curve','plan-geometry','curve-geometry','chart-note'].map(k=>[k,new SvgNode(k.endsWith('geometry')?'g':k==='chart-note'?'p':'svg')]));
 const get=k=>elements.get(k),seen=new Set();let count=0;
 for(const mode of L.modes)for(const offset of L.offsets)for(const step of L.steps){
  const state={...L.initial(),mode,offset,step},result=L.solve(state);
  updateCharts(get,result,state);
  const all=[...get('plan-geometry').kids,...get('curve-geometry').kids];
  for(const n of all){const name=n.attrs.get('class');assert.ok(styleNames.includes(name));seen.add(name);assert.ok(![...n.attrs.keys()].some(k=>k.startsWith('data-astro-cid-')),'actual generated child has no compiler-owned scope attribute');}
  const cursors=get('curve-geometry').kids.filter(n=>n.attrs.get('class')==='graph-cursor');
  assert.equal(cursors.length,1);assert.equal(cursors[0].tag,'path');assert.deepEqual([...cursors[0].attrs],[['d','M'+(66+step*53)+' 44 V240'],['class','graph-cursor']]);
  assert.equal(get('plan-geometry').kids.some(n=>n.attrs.get('class')==='graph-cursor'),false);
  count++;
 }
 assert.equal(count,45);assert.deepEqual([...seen].sort(),styleNames.sort());
 updateCharts(get,null,null);assert.equal(get('curve-geometry').kids.length,0);
});
