import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as D from '../src/lib/equipment/08-07/documentary.mjs';
import * as S from '../src/lib/equipment/08-07/coverage-ledger.mjs';
import {buildDesk,deskViews,deskFov,deskBounds,sitePosition,markerHeight,plaqueRasterSize,plaqueRegions,fitPlaqueLine} from '../src/lib/equipment/08-07/coverage-rig.mjs';
import {mapGeometry,zoneGeometry,markerInk} from '../src/lib/equipment/08-07/coverage-charts.mjs';
import {pickFrontmost,createGesture} from '../src/lib/equipment/08-07/gesture.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const direct=read('public/equipment/08-07/evg810.glb'),gz=read('public/simulations/crystal-palace/working-models/08-07.glb.gz'),history=gunzipSync(gz);
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const gltf={direct:await parse(direct),history:await parse(history)};
function nodes(kind){return D.resolveNodes(gltf[kind],kind)}
test('Original exact direct and historical GLB source bytes and complete immutable associations',()=>{
 assert.deepEqual([direct.length,sha(direct)],[D.assets.direct.bytes,D.assets.direct.sha256]);assert.deepEqual([gz.length,sha(gz),history.length,sha(history)],[D.assets.history.bytes,D.assets.history.sha256,D.assets.history.rawBytes,D.assets.history.rawSHA]);
 for(const kind of ['direct','history']){
  const j=gltf[kind].parser.json,p=D.assets[kind],n=nodes(kind);
  assert.equal(n.size,p.nodes);assert.equal(j.meshes.length,p.meshes);assert.equal(j.meshes.flatMap(m=>m.primitives).reduce((a,q)=>a+j.accessors[q.indices].count/3,0),p.triangles);assert.equal(j.images?.length??0,0);
  const parts=kind==='direct'?D.directParts:D.installedParts,ids=parts.flatMap(q=>q.indices);assert.equal(ids.length,p.meshes);assert.equal(new Set(ids).size,p.meshes);
  const {owners,glazing}=D.documentaryOwners(n,kind);assert.equal(owners.size,p.meshes);assert.equal(glazing.size,kind==='direct'?4:3);
  assert.equal(parts.length,kind==='direct'?24:42);assert.ok(parts.every(q=>q.indices.length&&q.note&&q.label));
  for(const [o,id]of owners){assert.equal(o.isMesh,true);assert.ok(parts.some(q=>q.id===id))}
 }
});
test('Original direct legacy visual poses change only named head/wafer pivots, never historical source geometry',()=>{
 const n=nodes('direct'),head=n.get(133),wafer=n.get(128),positions=new Map([...n].map(([i,o])=>[i,o.position.toArray()]));
 assert.equal(D.previewPose(n,'direct',true,true,false),true);assert.equal(head.position.y,positions.get(133)[1]+.22);assert.equal(wafer.rotation.x,Math.PI);assert.equal(wafer.visible,false);
 for(const [i,o]of n)if(i!==133)assert.deepEqual(o.position.toArray(),positions.get(i));
 assert.equal(D.effectiveVisible(n.get(126)),false);assert.equal(D.partBounds(n,D.directParts.find(x=>x.id==='126')).isEmpty(),true);
 assert.equal(D.previewPose(n,'history',true,true,true),false);assert.equal(D.previewPose(n,'direct','true',true,true),false);
 assert.equal(D.previewPose(n,'direct',false,false,true),true);assert.deepEqual(head.position.toArray(),positions.get(133));assert.equal(wafer.rotation.x,0);assert.equal(wafer.visible,true)
});
test('Documentary ray skips only exact clear glazing and hidden source wafer, opaque foreground remains first',()=>{
 const n=nodes('direct'),{owners,glazing}=D.documentaryOwners(n,'direct'),glass=n.get(16),face=n.get(126),lid=n.get(129);
 assert.equal(D.pickDocumentary([{object:glass},{object:face}],owners,glazing),'126');
 assert.equal(D.pickDocumentary([{object:lid},{object:face}],owners,glazing),'129');
 D.previewPose(n,'direct',true,false,false);assert.equal(D.pickDocumentary([{object:face},{object:lid}],owners,glazing),'129');assert.equal(D.pickDocumentary([{object:face}],owners,glazing),null);
 D.previewPose(n,'direct',false,false,true);
 const h=nodes('history'),v=D.documentaryOwners(h,'history');assert.equal(D.pickDocumentary([{object:h.get(154)},{object:h.get(75)}],v.owners,v.glazing),'74');assert.equal(D.pickDocumentary([{object:h.get(162)},{object:h.get(75)}],v.owners,v.glazing),'162')
});
function corners(box){return [box[0][0],box[1][0]].flatMap(x=>[box[0][1],box[1][1]].flatMap(y=>[box[0][2],box[1][2]].map(z=>new T.Vector3(x,y,z))))}
function fixedCamera(kind,view,aspect){const p=D.viewPlan(kind,view,aspect);assert.ok(p,kind+' '+view+' '+aspect);const c=new T.PerspectiveCamera(p.fov,aspect,.006,15);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c}
test('Every fixed documentary view fits all modeled extent corners and each grouped source component at narrow and desktop aspect',()=>{
 for(const kind of ['direct','history']){
  const n=nodes(kind),parts=kind==='direct'?D.directParts:D.installedParts,B=kind==='direct'?D.directBounds:D.historicalBounds;
  for(const [view,box]of Object.entries(B))for(const a of [.35,.6,1,1.8,3]){const c=fixedCamera(kind,view,a);for(const w of corners(box)){const p=w.project(c);assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<=.88001&&p.z>-1&&p.z<1,kind+' '+view+' '+a+' '+p.toArray())}}
  for(const p of parts){const b=D.partBounds(n,p),w=B[p.view];assert.ok(b.min.toArray().every((v,i)=>v>=w[0][i]-1e-8)&&b.max.toArray().every((v,i)=>v<=w[1][i]+1e-8),kind+' '+p.id+' '+p.label)}
 }
 const n=nodes('direct');D.previewPose(n,'direct',true,true,true);const b=D.partBounds(n,D.directParts.find(p=>p.id==='129'));assert.ok(b.max.y<=D.directBounds.chamber[1][1]+1e-8);D.previewPose(n,'direct',false,false,true);
 assert.equal(D.viewPlan('direct','whole',0),null);assert.equal(D.viewPlan('direct','bad',1),null)
});
function searchRay(kind,view,targets){const c=fixedCamera(kind,view,1.5),scene=gltf[kind].scene,n=nodes(kind),{owners,glazing}=D.documentaryOwners(n,kind),ray=new T.Raycaster();scene.updateMatrixWorld(true);const hits=new Set();
 for(let y=0;y<45;y++)for(let x=0;x<67;x++){ray.setFromCamera({x:2*(x+.5)/67-1,y:1-2*(y+.5)/45},c);const hit=D.pickDocumentary(ray.intersectObject(scene,true),owners,glazing);if(hit)hits.add(hit);if(targets.every(t=>hits.has(t)))return hits}return hits
}
test('Independent actual donor Three ray sees direct coupon A and B, passive console and historical chamber',()=>{
 const n=nodes('direct');D.previewPose(n,'direct',true,false,true);assert.ok(searchRay('direct','coupon',['126']).has('126'));
 D.previewPose(n,'direct',true,true,true);assert.ok(searchRay('direct','coupon',['127']).has('127'));D.previewPose(n,'direct',false,false,true);
 assert.ok(searchRay('direct','console',['63']).has('63'));const h=searchRay('history','chamber',['74']);assert.ok(h.has('74')||h.has('120')||h.has('67'),'visible original historical chamber owner')
});
test('37 stable loci in unique radial zones with exact immutable independent face scores',()=>{
 assert.equal(S.sites.length,37);assert.equal(new Set(S.sites.map(p=>p.id)).size,37);assert.equal(new Set(S.sites.map(p=>p.x+':'+p.y)).size,37);
 assert.deepEqual(['core','middle','rim'].map(z=>S.sites.filter(p=>p.zone===z).length),[9,12,16]);
 const s=S.initial();assert.equal(s.site,'P19');const r=S.solve(s);assert.equal(r.faces.A.total,0);assert.equal(r.faces.B.total,0);assert.equal(r.faces.A.range,0);assert.equal(r.faces.A.above,0);assert.equal(r.measured,false);assert.equal(r.calibrated,false)
});
test('All 125 finite patterns per independent face obey exact integer saturation, zone means, threshold and no opposite-face change',()=>{
 const tuples=[];for(let e=0;e<=4;e++)for(let c=0;c<=4;c++)for(let r=0;r<=4;r++)tuples.push({even:e,centre:c,rim:r});
 function independent(n,z){return Math.min(12,2*n.even+(z==='core'?4:z==='middle'?2:1)*n.centre+(z==='core'?1:z==='middle'?2:4)*n.rim)}
 for(const A of tuples)for(const B of tuples){const s={...S.initial(),revision:24,counts:{A,B}},r=S.solve(s);
  for(const face of S.faces){const q=r.faces[face],scores=S.sites.map(p=>independent(s.counts[face],p.zone)),sum=scores.reduce((a,b)=>a+b,0);assert.deepEqual(q.rows.map(p=>p.score),scores);assert.equal(q.total,sum);assert.equal(q.mean,sum/(37*12));assert.equal(q.min,Math.min(...scores));assert.equal(q.max,Math.max(...scores));assert.equal(q.range,q.max-q.min);assert.equal(q.above,scores.filter(v=>v>=8).length);
   for(const k of q.zones){const expected=S.sites.filter(p=>p.zone===k.zone).map(p=>independent(s.counts[face],p.zone));assert.equal(k.total,expected.reduce((a,b)=>a+b,0));assert.equal(k.count,expected.length);assert.equal(k.mean,k.total/(k.count*12))}
  }
 }
});
test('Typed marks change only selected face and profile, inspect matches locus, finite cap and explicit reset',()=>{
 let s=S.initial(),old=S.encode(s);for(let i=0;i<4;i++)s=S.transition(s,'mark');assert.deepEqual(s.counts.A,{even:4,centre:0,rim:0});assert.deepEqual(s.counts.B,S.initial().counts.B);assert.throws(()=>S.transition(s,'mark'));assert.equal(S.encode(S.initial()),old);
 s=S.transition(s,'inspect','B','P01');assert.equal(s.face,'B');assert.equal(s.site,'P01');s=S.transition(s,'profile','rim');s=S.transition(s,'mark');assert.equal(s.counts.B.rim,1);assert.equal(s.counts.A.even,4);s=S.transition(s,'reset');assert.deepEqual(s.counts,S.initial().counts);assert.equal(s.revision,8);
 for(const args of [['face','a'],['profile',''],['site','P99'],['inspect','B'],['mark',1],['reset',1],['face','A',1],['unknown']])assert.throws(()=>S.transition(s,...args))
});
test('Canonical finite state and exact BOM-free UTF-8, no extraneous properties or fabricated count revision',()=>{
 const raw=S.encode(S.initial());assert.deepEqual(S.decodeBytes(new TextEncoder().encode(raw)),S.initial());assert.throws(()=>S.decode(raw+' '));assert.throws(()=>S.decode(raw.replace('"schema":','"schema":"bad","schema":')));assert.throws(()=>S.decodeBytes(new Uint8Array([239,187,191,...new TextEncoder().encode(raw)])));assert.throws(()=>S.decodeBytes(new Uint8Array([0xc0,0xaf])));
 for(const mutate of [s=>s.revision=-0,s=>s.revision=Infinity,s=>s.counts.A.even=1,s=>s.counts.A.rim=-1,s=>s.counts.B.even=5,s=>s.counts.A.centre='2',s=>s.counts.A.even=true,s=>s.face='C',s=>s.site='P00',s=>s.profile='other',s=>s.counts.B.extra=0,s=>s.counts.A=[0,0,0],s=>s.extra=0]){const q=S.initial();mutate(q);assert.throws(()=>S.validate(q))}
 assert.throws(()=>S.transition({...S.initial(),revision:Number.MAX_SAFE_INTEGER},'mark'));const r=S.report(S.initial());assert.equal(r.measured,false);assert.equal(r.calibrated,false);assert.throws(()=>S.decode(JSON.stringify(r)))
});
test('Pure 3D desk has all 74 exact selectable loci, seven keys, source score colors/heights and both matched highlights',()=>{
 const textureRows=[],desk=buildDesk((name,text,w,d)=>{textureRows.push({name,text,w,d});return new T.Texture()});
 let s=S.initial();s=S.transition(s,'profile','centre');s=S.transition(s,'mark');s=S.transition(s,'inspect','B','P01');s=S.transition(s,'profile','rim');s=S.transition(s,'mark');const r=S.solve(s);desk.update(s,r);
 assert.equal(desk.markers.get('A').size,37);assert.equal(desk.markers.get('B').size,37);assert.equal(desk.keyMeshes.size,7);assert.equal(desk.owners.size,164);
 assert.equal(new Set(textureRows.map(x=>x.name)).size,textureRows.length);assert.equal(textureRows.filter(x=>x.name.startsWith('Locus plaque')).length,74);
 for(const face of S.faces)for(const p of r.faces[face].rows){const q=desk.markers.get(face).get(p.id),[x,y,z]=sitePosition(face,p.id),h=markerHeight(p.score);assert.deepEqual(q.body.position.toArray(),[x,y+h/2,z]);assert.equal(q.body.scale.y,h);assert.equal('#'+q.body.material.color.getHexString(),S.scoreColor(p.score));assert.deepEqual(desk.owners.get(q.body),['inspect',face,p.id]);assert.deepEqual(desk.owners.get(q.text),['inspect',face,p.id])}
 assert.deepEqual(desk.owners.get(desk.highlights.get('A')),['inspect','A','P01']);assert.deepEqual(desk.owners.get(desk.highlights.get('B')),['inspect','B','P01']);
 const ray=new T.Raycaster(),hits=new Set();for(const face of S.faces)for(const p of S.sites){const [x,,z]=sitePosition(face,p.id);ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0));const a=pickFrontmost(ray.intersectObjects(desk.meshes,false),desk.owners);assert.deepEqual(a,['inspect',face,p.id]);hits.add(a.join('|'))}assert.equal(hits.size,74);
 for(const m of desk.keyMeshes.values()){ray.set(new T.Vector3(m.position.x,1,m.position.z),new T.Vector3(0,-1,0));assert.deepEqual(pickFrontmost(ray.intersectObjects(desk.meshes,false),desk.owners),desk.owners.get(m))}
 const box=new T.Box3().setFromObject(desk.scene);assert.ok(box.min.toArray().every((v,i)=>v>=deskBounds[0][i]-1e-8)&&box.max.toArray().every((v,i)=>v<=deskBounds[1][i]+1e-8));
 for(const [view,[p,t]]of Object.entries(deskViews))for(const aspect of [.35,.6,1,1.8,3]){const c=new T.PerspectiveCamera(deskFov(view,aspect),aspect,.01,8);c.position.set(...p);c.lookAt(...t);c.updateMatrixWorld(true);for(const v of corners(deskBounds)){const q=v.project(c);assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))<=.88001&&q.z>-1&&q.z<1)}}
});
test('Exact chart source geometry and readable independent plaque aspect, matched face values and palette',()=>{
 let s=S.initial();s=S.transition(s,'mark');s=S.transition(s,'inspect','B','P01');const r=S.solve(s);
 for(const face of S.faces){const chart=mapGeometry(s,r,face);assert.equal(chart.length,37);for(const p of chart){const z=S.sites.find(q=>q.id===p.id);assert.deepEqual([p.x,p.y],[160+35*z.x,159-35*z.y]);assert.equal(p.score,r.faces[face].rows.find(q=>q.id===p.id).score);assert.equal(p.fill,S.scoreColor(p.score));assert.equal(p.ink,markerInk(p.score))}}
 assert.equal(zoneGeometry(r).length,6);assert.ok(zoneGeometry(r).every(p=>p.y===178-138*p.mean&&p.height===138*p.mean));
 assert.deepEqual(plaqueRasterSize(.036,.021),[74,43]);const region=plaqueRegions(74,43,1)[0],g={font:'',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return{actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*n*.6,actualBoundingBoxAscent:n*.8,actualBoundingBoxDescent:n*.1}}};const fit=fitPlaqueLine(g,'P19',region);assert.ok(fit.inkWidth<=region.width&&fit.inkHeight<=region.height);assert.ok(fit.fontSize>10)
});
test('Passive foreground cannot delegate hidden actions; exact source old selector and bounded chart scope remain',()=>{
 const passive={},active={},owners=new Map([[active,['mark']]]);assert.equal(pickFrontmost([{object:passive},{object:active}],owners),null);assert.deepEqual(pickFrontmost([{object:active}],owners),['mark']);
 const astro=read('src/pages/simulations/equipment/08-07/review.astro').toString();assert.match(astro,/data-bts-preserve-backdrop="true"/);assert.equal((astro.match(/data-bts-preserve-backdrop="true"/g)||[]).length,2);assert.match(astro,/not a measured surface|No actual material compatibility/);
 const old=read('src/pages/simulations/equipment/08-07/simulator.astro').toString();assert.match(old,/Open documentary and fictional coverage viewer/);assert.match(old,/Face eligibility exercise/);
});

test('Review-only narrow title wraps and authority uses exact upright installed heading face despite global italic strong',()=>{
 const astro=read('src/pages/simulations/equipment/08-07/review.astro').toString(),layout=read('src/layouts/Layout.astro').toString();
 assert.match(astro,/<article[^>]*id="evga0807"/);assert.match(astro,/@media\(max-width:480px\)\{[^\n]*:global\(body:has\(#evga0807\) \.pageTitle\)\{overflow-wrap:anywhere;word-break:normal;min-width:0\}/);
 assert.match(layout,/:global\(strong\),\s*:global\(b\)\s*\{[^}]*font-style:\s*italic;/);assert.match(layout,/@font-face\s*\{\s*font-family:\s*"Twentieth Century";[^}]*font-weight:\s*700;\s*font-style:\s*normal;/);
 assert.match(astro,/\.evga-authority strong\{font-family:var\(--font-heading,"Twentieth Century",Arial,sans-serif\);font-weight:700;font-style:normal\}/);
 assert.equal(sha(read('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')),'67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7');
});

// Independently sampled full-dark ink interiors, pinned Twentieth Century Bold,
// exact 1004x113 raster, UV rounded at 1e-5; modeled source, not native pixels.
const faceIdentityInk={"Face A identity":{"W":0.49,"D":0.055,"points":[[39791,13717],[58416,19027],[9014,20796],[59014,21681],[93476,22566],[50349,24336],[79133,25221],[18177,26991],[70169,27876],[70568,29646],[72361,31416],[72859,33186],[72659,34956],[72560,36726],[74054,38496],[44671,40265],[90986,41150],[54532,42920],[11205,44690],[64094,45575],[23456,47345],[78635,48230],[58018,50000],[49950,51770],[30329,53540],[10807,55310],[77241,56195],[53635,57965],[29333,59735],[14791,61504],[60807,62389],[18775,64159],[75747,65044],[29133,66814],[87002,67699],[60110,69469]]},"Face B identity":{"W":0.49,"D":0.055,"points":[[38894,13717],[52540,19027],[87201,19912],[43177,21681],[75747,22566],[17878,24336],[53038,25221],[79631,26106],[29333,27876],[16982,29646],[17679,31416],[22958,33186],[29333,34956],[29631,36726],[31424,38496],[91683,39381],[54731,41150],[12500,42920],[59512,43805],[22460,45575],[69771,46460],[25050,48230],[11404,50000],[11504,51770],[90787,52655],[79333,54425],[72659,56195],[59711,57965],[48755,59735],[29731,61504],[80129,62389],[30926,64159],[80727,65044],[42779,66814],[89193,67699],[57420,69469]]}};
test('Both passive face identity plaques remain foreground across finite count patterns and both source poses',()=>{
 const desk=buildDesk(()=>new T.Texture()),ray=new T.Raycaster(),rows=Object.entries(faceIdentityInk);
 assert.equal(rows.length,2);const plaques=rows.map(([n,q])=>{const m=desk.meshes.find(v=>v.name===n);assert.ok(m);assert.deepEqual(m.position.toArray(),[n==='Face A identity'?-.35:.35,.039,.16]);assert.equal(m.geometry.parameters.width,q.W);assert.equal(m.geometry.parameters.height,q.D);assert.equal(desk.owners.has(m),false);assert.equal(q.points.length,36);return [m,q]});
 const all={even:4,centre:4,rim:4},views=Object.entries(deskViews).map(([name,[p,t]])=>{const c=new T.PerspectiveCamera(deskFov(name,1.6),1.6,.01,8);c.position.set(...p);c.lookAt(...t);c.updateMatrixWorld(true);return c});let checked=0;
 function occluded(){let hidden=0;desk.scene.updateMatrixWorld(true);for(const c of views)for(const [m,q]of plaques)for(const [x,y]of q.points){const world=m.localToWorld(new T.Vector3((x/1e5-.5)*q.W,(.5-y/1e5)*q.D,0));ray.set(c.position,world.clone().sub(c.position).normalize());const h=ray.intersectObjects(desk.meshes,false).find(v=>v.object.visible);if(h?.object!==m)hidden++;checked++}return hidden}
 for(const face of S.faces)for(let even=0;even<=4;even++)for(let centre=0;centre<=4;centre++)for(let rim=0;rim<=4;rim++){const s=S.initial();s.counts.A={...all};s.counts.B={...all};s.counts[face]={even,centre,rim};s.revision=24;desk.update(s,S.solve(s));assert.equal(occluded(),0,face+' '+[even,centre,rim].join('/'))}
 assert.equal(checked,36000);
 // Exact original V1 rear placement is a deliberate negative control. The
 // currently saturated score columns must occlude actual sampled plaque ink.
 for(const [m]of plaques)m.position.z=-.445;assert.ok(occluded()>0);
});


// The static caption must not overpaint the source's bottom map cells at
// any uniform responsive SVG scale, using the entire pinned font's signed
// global ink box as a conservative bound (not merely its nominal em).
test('Both exact source map plates reserve a separate contained caption band',()=>{
 const astro=read('src/pages/simulations/equipment/08-07/review.astro').toString();
 const map=astro.match(/<svg id=\{'evga-cov-map-'\+face\}[^>]*viewBox="0 0 (\d+) (\d+)"[^>]*><rect class="graph-paper" x="0" y="0" width="(\d+)" height="(\d+)"\/><text[^>]*>Fictional face \{face\}<\/text><g id=\{'evga-cov-grid-'\+face\}\/><text x="160" y="(\d+)" text-anchor="middle">Locus ID \/ integer score<\/text><\/svg>/);
 assert.ok(map);const [width,height,paperWidth,paperHeight,caption]=map.slice(1).map(Number);assert.deepEqual([width,height,paperWidth,paperHeight,caption],[320,320,320,320,305]);
 assert.match(astro,/\.evga-graph\{[^}]*font-size:16px/);assert.match(astro,/\.evga0807 :global\(\.cell\.selected\)\{[^}]*stroke-width:2\.5\}/);
 const font=read('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf');assert.equal(sha(font),'67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7');
 let head;for(let i=0;i<font.readUInt16BE(4);i++){const off=12+16*i;if(font.toString('ascii',off,off+4)==='head')head=font.readUInt32BE(off+8)}
 assert.ok(Number.isInteger(head));const em=font.readUInt16BE(head+18),yMin=font.readInt16BE(head+38),yMax=font.readInt16BE(head+42);assert.deepEqual([em,yMin,yMax],[2048,-477,1747]);
 const top=y=>y-16*yMax/em,bottom=y=>y-16*yMin/em;
 let s=S.initial();const r=S.solve(s);for(const face of S.faces){const g=mapGeometry(s,r,face);assert.equal(g.length,37);const cellBottom=Math.max(...g.map(p=>p.y+16+2.5/2));assert.equal(cellBottom,281.25);assert.ok(top(285)<cellBottom);assert.ok(top(caption)-cellBottom>9);assert.ok(height-bottom(caption)>10)}
});
