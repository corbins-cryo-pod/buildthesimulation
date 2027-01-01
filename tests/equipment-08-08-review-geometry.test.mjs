import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import crypto from 'node:crypto';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import * as S from '../src/lib/equipment/08-08/seam-ledger.mjs';import * as D from '../src/lib/equipment/08-08/documentary.mjs';import * as R from '../src/lib/equipment/08-08/seam-rig.mjs';import {updateCharts} from '../src/lib/equipment/08-08/seam-charts.mjs';import {pickFrontmost} from '../src/lib/equipment/08-08/gesture.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),root=new URL('../',import.meta.url);
const bytes=p=>fs.readFileSync(new URL(p,root)),toAB=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const model=async asset=>{const p=D.assets[asset],packed=bytes('public'+p.url);assert.equal(packed.length,p.bytes);assert.equal(sha(packed),p.sha256);const b=asset==='history'?zlib.gunzipSync(packed):packed;if(asset==='history'){assert.equal(b.length,p.rawBytes);assert.equal(sha(b),p.rawSHA)}const g=await new GLTFLoader().parseAsync(toAB(b),'');const nodes=D.resolveNodes(g,asset),o=D.documentaryOwners(nodes,asset);g.scene.updateMatrixWorld(true);return {g,nodes,...o}};
const clone=v=>structuredClone(v);
test('Original two exact geometry sources retain all authored primitives, triangles, node names, coordinates and passive owners',async()=>{
 for(const asset of ['direct','history']){const {g,nodes,owners,glazing}=await model(asset),pin=D.assets[asset];assert.equal(nodes.size,pin.nodes);assert.equal(owners.size,pin.meshes);assert.equal(glazing.size,0);
  const p=g.parser.json;let tris=0;for(const [m]of owners){const a=g.parser.associations.get(m);const prim=p.meshes[a.meshes].primitives[a.primitives];assert.equal(m.geometry.index.count,p.accessors[prim.indices].count);tris+=m.geometry.index.count/3}
  assert.equal(tris,pin.triangles);const roster=asset==='direct'?D.directParts:D.installedParts;assert.deepEqual([...new Set(owners.values())].sort(),roster.map(x=>x.id).sort());for(const id of roster.map(x=>x.id))assert.ok([...owners].some(([_,x])=>x===id));
  const parts=asset==='direct'?D.directParts:D.installedParts;for(const p of parts){const box=D.partBounds(nodes,p);assert.equal(box.isEmpty(),false,p.label);assert.ok(box.min.toArray().every(Number.isFinite));assert.ok(box.max.toArray().every(Number.isFinite))}
 }
});
test('Only original direct authored preview shroud transform and inert package visibility can change, history all passive',async()=>{
 const d=await model('direct'),h=await model('history'),before=[...d.nodes].map(([i,o])=>[i,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]);
 assert.equal(D.previewPose(d.nodes,'direct',true,false,false),true);const after=[...d.nodes].map(([i,o])=>[i,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]);assert.equal(after[1][1][1],1.374+.425);assert.equal(after[3][4],false);
 for(const i of [0,2,4,5])assert.deepEqual(after[i],before[i]);assert.deepEqual(after[1].slice(2),before[1].slice(2));assert.deepEqual(after[3].slice(1,4),before[3].slice(1,4));
 assert.equal(D.previewPose(d.nodes,'direct',false,false,true),true);assert.deepEqual([...d.nodes].map(([i,o])=>[i,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]),before);
 const b=[...h.nodes].map(([i,o])=>[i,o.matrixWorld.elements.slice(),o.visible]);assert.equal(D.previewPose(h.nodes,'history',true,false,false),false);assert.deepEqual([...h.nodes].map(([i,o])=>[i,o.matrixWorld.elements.slice(),o.visible]),b);assert.equal(D.previewPose(d.nodes,'direct',true,true,true),false)
});
test('Every original camera has finite fit and actually visible component anchors are reciprocal frontmost native Three intersections',async()=>{
 for(const asset of ['direct','history']){const d=await model(asset),parts=asset==='direct'?D.directParts:D.installedParts,views=asset==='direct'?D.directViews:D.historyViews;
  for(const aspect of [.45,.8,1.5,2.8])for(const view of Object.keys(views)){const p=D.viewPlan(asset,view,aspect);assert.ok(p&&Number.isFinite(p.fov)&&p.fov<170,asset+' '+view);assert.equal(p.position.length,3)}
  for(const part of parts){const p=D.viewPlan(asset,part.view,1.5),camera=new T.PerspectiveCamera(p.fov,1.5,.006,15);camera.position.set(...p.position);camera.lookAt(...p.target);camera.updateMatrixWorld();const pt=D.visiblePartPoint(d.g.scene,camera,d.owners,d.glazing,part.id);if(pt){const v=pt.clone().project(camera),ray=new T.Raycaster();ray.setFromCamera(v,camera);assert.equal(D.pickDocumentary(ray.intersectObject(d.g.scene,true),d.owners,d.glazing),part.id,part.label)}}
  const p=D.viewPlan(asset,'whole',1.5),cam=new T.PerspectiveCamera(p.fov,1.5,.006,15);cam.position.set(...p.position);cam.lookAt(...p.target);cam.updateMatrixWorld();assert.ok(D.visiblePartPoint(d.g.scene,cam,d.owners,d.glazing,parts[0].id));assert.equal(D.visiblePartPoint(d.g.scene,cam,d.owners,d.glazing,'missing'),null)
 }
});
function independent(v){const N=v.length,missing=v.map((x,i)=>x?null:i).filter(x=>x!==null),todo=new Set(missing),sizes=[];while(todo.size){const start=todo.values().next().value,q=[start];todo.delete(start);let n=0;while(q.length){const i=q.pop();n++;for(const j of [(i+N-1)%N,(i+1)%N])if(todo.delete(j))q.push(j)}sizes.push(n)}return {covered:N-missing.length,missing:missing.length,fraction:(N-missing.length)/N,gapRuns:sizes.length,longestGap:Math.max(0,...sizes),closed:!missing.length}}
const check=v=>{const s=S.initial();s.marks.B=v;const out=S.solve(s).drafts.B,e=independent(v);for(const k of Object.keys(e))assert.equal(out[k],e[k],k);for(const span of out.spans)assert.equal(span.covered,S.sites.reduce((a,p,i)=>a+(p.edge===span.edge?v[i]:0),0));assert.equal(S.solve(s).drafts.A.closed,true)};
test('Exact cyclic gap solver against independent graph connected-components: all 1600 single gaps, all 4096 12-bit patterns at cyclic offsets, deterministic 1024 full masks',()=>{
 const base=S.solve(S.initial());assert.deepEqual([base.drafts.A.covered,base.drafts.A.gapRuns,base.drafts.B.covered,base.drafts.B.gapRuns,base.drafts.B.longestGap],[40,0,32,1,8]);let tests=0;
 for(let start=0;start<40;start++)for(let n=1;n<=40;n++){const v=Array(40).fill(1);for(let i=0;i<n;i++)v[(start+i)%40]=0;check(v);tests++}
 for(const off of [0,7,19,34])for(let k=0;k<4096;k++){const v=Array(40).fill(1);for(let i=0;i<12;i++)v[(off+i)%40]=(k>>i)&1;check(v);tests++}
 let seed=0x6d2b79f5;for(let k=0;k<1024;k++){const v=Array.from({length:40},()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&1});check(v);tests++}
 assert.equal(tests,19008);check(Array(40).fill(1))
});
test('Canonical portable state, two independent drafts, cyclic seam boundary and strict malformed/noncanonical refusal',()=>{
 const initial=S.initial(),old=clone(initial);let s=S.transition(initial,'draft','A');s=S.transition(s,'site','S40');s=S.transition(s,'toggle');s=S.transition(s,'site','S01');s=S.transition(s,'toggle');assert.deepEqual(initial,old);const v=S.solve(s);assert.equal(v.drafts.A.gapRuns,1);assert.equal(v.drafts.A.longestGap,2);assert.deepEqual(s.marks.B,old.marks.B);
 const b=new TextEncoder().encode(S.encode(s));assert.deepEqual(S.decodeBytes(b),s);assert.throws(()=>S.decode(S.encode(s)+'\n'));assert.throws(()=>S.decodeBytes(new Uint8Array([255])));assert.throws(()=>S.decodeBytes(new TextEncoder().encode('\ufeff'+S.encode(s))));
 for(const bad of [()=>({...s,draft:'x'}),()=>({...s,site:'S00'}),()=>({...s,revision:-0}),()=>({...s,revision:1.5}),()=>({...s,marks:{A:s.marks.A.slice(1),B:s.marks.B}}),()=>{const n=clone(s);n.marks.B[0]=-0;return n},()=>{const n=clone(s);delete n.marks.B[0];return n},()=>({...s,alien:1})])assert.throws(()=>S.validate(bad()));
 assert.throws(()=>S.transition(s,'toggle',1));assert.throws(()=>S.transition(s,'inspect','A','S41'));assert.throws(()=>S.transition({...s,revision:Number.MAX_SAFE_INTEGER},'reset'));assert.throws(()=>S.decode(JSON.stringify(S.report(s))));assert.equal(S.report(s).measured,false);assert.equal(S.report(s).calibrated,false)
});
test('All 91 physical plaque surfaces from actual source geometry have unobstructed central ink-region rays in both full-board views, exact 80 locus ownership',()=>{
 const desk=R.buildDesk(()=>new T.Texture()),s=S.initial(),labels=desk.meshes.filter(o=>o.material?.map),pts=[-.28,0,.28];assert.equal(labels.length,91);let checks=0;
 for(const site of ['S01','S12','S13','S32','S40'])for(const state of [s,S.transition(s,'blank'),S.transition(s,'full')]){
  const n=S.transition(state,'site',site);desk.update(n,S.solve(n));
  for(const view of ['overview','cards']){const [p,t]=R.deskViews[view],cam=new T.PerspectiveCamera(R.deskFov(view,1.6),1.6,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();const ray=new T.Raycaster();
   for(const mesh of labels){const {width,height}=mesh.geometry.parameters;for(const a of pts)for(const b of pts){const w=new T.Vector3(a*width,b*height,0).applyMatrix4(mesh.matrixWorld),v=w.clone().project(cam);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,mesh.name);ray.setFromCamera(v,cam);const hit=ray.intersectObjects(desk.meshes,false)[0];assert.equal(hit?.object,mesh,view+' '+site+' '+mesh.name);checks++}}
  }
 }
 assert.equal(checks,24570);const actual=S.initial();desk.update(actual,S.solve(actual));for(const draft of S.drafts)for(const p of S.sites){const m=desk.markers.get(draft).get(p.id);assert.deepEqual(desk.owners.get(m.body),S.targetFor(draft,p.id));assert.deepEqual(desk.owners.get(m.text),S.targetFor(draft,p.id));assert.equal(m.body.material.color.getHexString(),actual.marks[draft][S.sites.indexOf(p)]?'d9b66f':'5a5149')}
});
test('The new standalone layout is theme-aware, source-linked, no global publisher draw ownership and old exercise is nav-only',()=>{
 const html=bytes('src/pages/simulations/equipment/08-08/review.astro').toString(),old=bytes('src/pages/simulations/equipment/08-08/simulator.astro').toString();assert.equal((html.match(/data-bts-preserve-backdrop="true"/g)||[]).length,2);assert.match(html,/font-style:normal/);assert.match(html,/body:has\(#amda0808\)/);assert.match(html,/model is pending/);assert.match(html,/No thermal history, dimensions, power, material fusion/);assert.match(html,/990-949 Rev A/);assert.match(old,/href="\/simulations\/equipment\/08-08\/review\/"/);
});

test('Actual source chart DOM uses reflected SVG hidden attribute, exact per-draft geometry, selection and edge summaries',()=>{
 const make=tag=>({tag,attrs:new Map(),children:[],textContent:'',setAttribute(k,v){this.attrs.set(k,v)},toggleAttribute(k,v){if(v)this.attrs.set(k,'');else this.attrs.delete(k)},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v}});
 const old=globalThis.document;globalThis.document={createElementNS:(_,t)=>make(t),createElement:make};const E=new Map(),el=k=>{if(!E.has(k))E.set(k,make(k));return E.get(k)};
 try{updateCharts(el,null,null);assert.equal(el('chart-a').attrs.has('hidden'),true);assert.equal(el('chart-b').attrs.has('hidden'),true);const s=S.initial(),r=S.solve(s);updateCharts(el,r,s);
 for(const d of S.drafts){const x=el('chart-'+d.toLowerCase());assert.equal(x.attrs.has('hidden'),false);const tiles=x.children.filter(v=>v.attrs.has('data-site'));assert.equal(tiles.length,40);tiles.forEach((v,i)=>{const p=S.sites[i];assert.equal(v.attrs.get('data-site'),p.id);assert.equal(v.attrs.get('data-draft'),d);assert.equal(v.attrs.get('class'),'mark-cell '+(s.marks[d][i]?'marked':'unmarked')+(p.id===s.site?' matched':''));assert.equal(v.children[0].tag,'title')})}
 assert.deepEqual(el('edge-table').children.map(x=>x.children.map(y=>y.textContent)),[['North','12 / 12','12 / 12'],['East','8 / 8','0 / 8'],['South','12 / 12','12 / 12'],['West','8 / 8','8 / 8']]);updateCharts(el,null,null);assert.equal(el('chart-a').attrs.has('hidden'),true);assert.equal(el('chart-a').children.length,0);assert.equal(el('edge-table').children.length,0)
 }finally{globalThis.document=old}
});

test('All plaque interior UV regions clear native source geometry in wide and narrow full/isolated draft views',()=>{
 const d=R.buildDesk(()=>new T.Texture()),s=S.initial(),labels=d.meshes.filter(o=>o.material?.map),pts=[-.42,-.25,-.09,.09,.25,.42];let n=0;
 for(const site of ['S01','S12','S13','S32','S40']){const state=S.transition(s,'site',site);d.update(state,S.solve(state));
  for(const view of ['overview','cards','draftA','draftB'])for(const aspect of [.45,1.6]){const [p,t]=R.deskViews[view],cam=new T.PerspectiveCamera(R.deskFov(view,aspect),aspect,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();const ray=new T.Raycaster();
   for(const m of labels){if(view.startsWith('draft')&&!m.name.startsWith('Draft '+view.slice(-1))&&!m.name.startsWith('Locus plaque '+view.slice(-1)+' '))continue;const {width,height}=m.geometry.parameters;
    for(const a of pts)for(const b of pts){const v=new T.Vector3(a*width,b*height,0).applyMatrix4(m.matrixWorld).project(cam);ray.setFromCamera(v,cam);const h=ray.intersectObjects(d.meshes,false)[0];n++;assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,view+' '+m.name);assert.equal(h?.object,m,view+' '+site+' '+m.name)}
   }
  }
 }
 assert.equal(n,95040)
});

test('Exact local last-record row scroll rounding relief remains distinct from clipping or source data change',()=>{
 const html=bytes('src/pages/simulations/equipment/08-08/review.astro').toString();
 assert.equal((html.match(/\.amda-loci\{max-height:28rem;overflow:auto;padding-bottom:1px\}/g)||[]).length,1);
 assert.match(html,/<section class="amda-scroll amda-loci"><table aria-label="Matched individually numbered loci">/);
 assert.equal((html.match(/class="amda-scroll amda-loci"/g)||[]).length,1);
 assert.match(bytes('src/styles/site.css').toString(),/\*, \*::before, \*::after \{ box-sizing: border-box; \}/);
 // Retained official 53092097793 actual narrow320/390 native row39/40
 // dimensions. The existing integer scrollHeight lost .28125 CSS px from
 // the true final row, not a compositor-glyph or QA tolerance issue.
 for(const [width,clientWidth] of [[255,240],[325,310]]){
  const ownerHeight=448,client=433,scrollbar=15,row39top=873.90625,rowHeight=21.1875,row40top=row39top+rowHeight,end=row40top+rowHeight;
  assert.equal(ownerHeight-client,scrollbar);assert.equal(end,916.28125);
  const nativeScrollHeight=Math.round(end),max=nativeScrollHeight-client;
  assert.equal(nativeScrollHeight,916);assert.equal(max,483);assert.equal(end-max-client,.28125);
  // The explicit local 1 CSS px end padding, under native border-box
  // sizing, allows a rounded scroll extent of 917 without changing any
  // actual rows, table widths, owner cap, fonts or source geometry.
  const paddedScrollHeight=Math.round(end+1),newMax=paddedScrollHeight-client;
  assert.equal(paddedScrollHeight,917);assert.equal(newMax,484);assert.equal(client-(end-newMax),.71875);
  assert.equal(width-clientWidth,scrollbar);
 }
});
