import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,nominal,family,REST,views,fit,validPose,transition,pickVisible,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/04-11/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/04-11/source-geometry.mjs';
const src=await loadSources(),m=src.physical,R=m.root;
const g=n=>{const o=R.getObjectByName(n);assert.ok(o,n);return o};
const V=(...p)=>new T.Vector3(...p),near=(a,b,e=2e-6)=>assert.ok(Math.abs(a-b)<=e,[a,b]),close=(a,b,e=2e-6)=>assert.ok(a.distanceTo(b)<=e,[a.toArray(),b.toArray()]);
const B=o=>new T.Box3().setFromObject(typeof o==='string'?g(o):o,true);
function hits(o,pt,d){return new T.Raycaster(pt,d).intersectObject(typeof o==='string'?g(o):o,false)}
function section(o,pt,axis){const a=V(...pt),d=V(...[0,1,2].map(i=>i===axis?1:0)),A=hits(o,a.clone().addScaledVector(d,-3),d),Z=hits(o,a.clone().addScaledVector(d,3),d.clone().negate());assert.ok(A.length&&Z.length,JSON.stringify([typeof o==='string'?o:o.name,pt,axis]));return [A[0].point.getComponent(axis),Z[0].point.getComponent(axis)]}
function seat(a,b,pt,axis,min=.00045){const A=section(a,pt,axis),Z=section(b,pt,axis),d=Math.min(A[1],Z[1])-Math.max(A[0],Z[0]);assert.ok(d>=min-2e-6,JSON.stringify([a,b,pt,A,Z,d]));return d}
const terminals=Array.from({length:8},(_,n)=>({doors:1,x:n&1,y:(n>>1)&1,z:(n>>2)&1}));
const rows=()=>geometryRows(R);
test('immutable original raw/decoded source admission and exact original mesh/PNG roster',()=>{
 const d=geometryRows(src.direct),h=geometryRows(src.history),count=q=>q.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0);
 assert.deepEqual([d.length,count(d),h.length,count(h)],[83,1348,163,7866]);
 assert.equal(src.images.length,1);const I=src.images[0];assert.equal(I.bytes.length,8248);assert.equal(I.sha256,'e66a62513b8103e161d791e7aee7a93f9f2f2cfb45ef8381afba78c385c0f6c9');assert.deepEqual([I.width,I.height],[630,140]);
 assert.deepEqual(h.filter(q=>q.material.sourceImage!==null).map(q=>[q.path,q.name,q.material.sourceImage]),[[[162],'mesh_12',0]]);
 for(const p of Object.values(PINS)){const b=readFileSync('public'+p.url);assert.equal(b.length,p.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),p.sha)}
});
test('source named physical assembly finite owned indexed mesh roster and genuine transparent panes',()=>{
 m.displayPose(REST);let n=0,tri=0;const names=new Set();R.traverse(o=>{if(!o.isMesh)return;n++;assert.ok(m.owners.has(o)&&o.name&&!names.has(o.uuid));names.add(o.uuid);const a=o.geometry.attributes.position,b=o.geometry.attributes.normal;assert.ok(a&&b&&a.count===b.count&&a.count>0&&a.array.every(Number.isFinite)&&b.array.every(Number.isFinite));if(o.geometry.index)assert.ok(o.geometry.index.array.every(i=>Number.isInteger(i)&&i>=0&&i<a.count));tri+=(o.geometry.index?.count??a.count)/3;assert.ok([...o.matrixWorld.elements].every(Number.isFinite))});
 assert.equal(n,m.owners.size);assert.equal(n,335);assert.equal(tri,38174);assert.equal(m.labels.length,3);assert.equal(m.parts.doors.length,2);assert.equal(m.parts.cable.length,24);
 assert.equal(m.glazing.size,8);for(const o of m.glazing){assert.equal(o.material.transparent,true);assert.equal(o.material.depthWrite,false);assert.ok(o.material.opacity>0&&o.material.opacity<.3)}
 assert.deepEqual(nominal,[1.143,1.8034,.8128]);assert.deepEqual(family.table,[.508,.1524]);
});
test('finite independent dry pose contract and source-only return',()=>{
 assert.ok(validPose(REST,true));for(const q of terminals)assert.ok(validPose(q,true));
 for(const q of [{...REST,x:1},{...REST,y:1},{...REST,z:1},{doors:.5,x:1,y:0,z:0},{...REST,doors:true},{...REST,z:NaN},{...REST,doors:2},{...REST,extra:0}])assert.equal(validPose(q),false);
 assert.equal(transition(REST,'x'),null);assert.equal(transition(REST,'run'),null);assert.equal(transition({doors:1,x:1,y:0,z:0},'doors'),null);
 const o=transition(REST,'doors');assert.deepEqual(o,{...REST,doors:1});for(const k of ['x','y','z'])assert.deepEqual(transition(o,k),{...o,[k]:1});assert.deepEqual(transition(o,'doors'),REST);assert.throws(()=>m.displayPose({...REST,z:1}));
});
test('actual chassis nominal envelope and indexed fixed rail/shelf/plazing seats',()=>{
 m.displayPose(REST);const [W,H,D]=nominal,A=.047,X=W/2-A/2,Z=D/2-A/2,bb=new T.Box3();
 R.traverse(o=>{if(o.isMesh&&(/^Full-height slotted upright|^Upper profile end closure|^Continuous horizontal [xz] slot rail/.test(o.name)))bb.union(B(o))});
 near(bb.max.x-bb.min.x,W);near(bb.max.z-bb.min.z,D);near(bb.max.y,H);near(B(R).min.y,0);
 for(const y of [.242,.909,H-A/2])for(const x of [-X,X])for(const z of [-Z,Z]){
  seat('Continuous horizontal x slot rail '+y+' '+z,'Full-height slotted upright '+x+' '+z,[0,y+.012,z+Math.sign(z)*.012],0);
  seat('Continuous horizontal z slot rail '+y+' '+x,'Full-height slotted upright '+x+' '+z,[x+Math.sign(x)*.012,y+.012,0],2)}
 for(const z of [-Z+.014,Z-.014]){const pt=[0,0,z-Math.sign(z)*.006];seat('Lower shelf seated concealed edge bearing '+z,'Observed lower dark solid shelf',pt,1);seat('Lower shelf seated concealed edge bearing '+z,'Continuous horizontal x slot rail '+.242+' '+Math.sign(z)*Z,pt,1)}
 for(const z of [-Z+.016,Z-.016]){const pt=[0,0,z-Math.sign(z)*.004];seat('Upper tray seated edge bearing '+z,'Solid upper inert support tray',pt,1);seat('Upper tray seated edge bearing '+z,'Continuous horizontal x slot rail '+.909+' '+Math.sign(z)*Z,pt,1)}
 for(const x of [-X,X]){seat('Fixed lower side glazing seat '+x,'Fixed clear side pane '+x,[x,0,0],1);seat('Fixed lower side glazing seat '+x,'Continuous horizontal z slot rail '+.909+' '+x,[x+.010,0,0],1);seat('Fixed upper side glazing adapter '+x,'Fixed clear side pane '+x,[x,0,0],1);seat('Fixed upper side glazing adapter '+x,'Continuous horizontal z slot rail '+(H-A/2)+' '+x,[x+.010,0,0],1)}
 seat('Fixed lower rear glazing seat','Fixed clear rear pane',[0,0,-Z],1);seat('Fixed lower rear glazing seat','Continuous horizontal x slot rail '+.909+' '+(-Z),[0,0,-Z+.010],1);seat('Fixed upper rear glazing adapter','Fixed clear rear pane',[0,0,-Z],1);seat('Fixed upper rear glazing adapter','Continuous horizontal x slot rail '+(H-A/2)+' '+(-Z),[0,0,-Z+.010],1);
 // Slot recess is geometrically open at the outside midline; neighbouring
 // profile lip at the same cross-section is true solid indexed geometry.
 const beam=g('Full-height slotted upright '+X+' '+Z);
 const v=V(X,.5,Z);assert.ok(hits(beam,v.clone().add(V(1,0,0)),V(-1,0,0))[0].point.x<X+A/2-.008);
 const lip=hits(beam,v.clone().add(V(1,0,.012)),V(-1,0,0))[0].point.x;near(lip,X+A/2);
});
test('four real caster axle openings and captive seated forks/crowns',()=>{
 m.displayPose(REST);const [W,,D]=nominal,X=W/2-.047/2,Z=D/2-.047/2;
 for(const x of [-X,X])for(const z of [-Z,Z]){const q=g('Seated passive caster '+x+' '+z),at=o=>q.getObjectByName(o),ray=V(x-1,.037,z),d=V(1,0,0);
  for(const n of ['Caster fork cheek with true axle opening -1','Caster fork cheek with true axle opening 1','Stationary dark caster tread with true axle aperture','Caster hub face with true axle aperture -1','Caster hub face with true axle aperture 1'])assert.equal(hits(at(n),ray,d).length,0,n);
  assert.ok(hits(at('One stationary captive caster axle'),ray,d).length>0);near(B(at('Stationary dark caster tread with true axle aperture')).min.y,0);
  seat(at('Caster mounting plate'),g('Full-height slotted upright '+x+' '+z),[x,0,z],1,.0009);seat(at('Caster mounting plate'),at('Caster swivel collar'),[x,0,z],1);seat(at('Caster swivel collar'),at('Caster yoke seated crown'),[x,0,z],1);
  for(const side of [-1,1]){seat(at('Caster fork cheek with true axle opening '+side),at('Caster yoke seated crown'),[x+side*.021,0,z],1);seat(at('Caster captive axle head '+side),at('Caster fork cheek with true axle opening '+side),[0,.0445,z],0)}
 }
});
test('same physically perforated table, captive hole backing and source identity in every dry pose',()=>{
 const o=g('One true perforated metallic documentary witness table'),id=o.uuid,carrier=g('Same inert table dark carrier');let n=0;
 for(const p of terminals){m.displayPose(p);assert.equal(o.uuid,id);for(let i=-9;i<=9;i++)for(let j=-2;j<=2;j++){const a=o.localToWorld(V(i*.0254,.030,j*.0254)),b=o.localToWorld(V(i*.0254+.008,.030,j*.0254));assert.equal(hits(o,a,V(0,-1,0)).length,0);assert.ok(hits(o,b,V(0,-1,0)).length>0);assert.ok(hits(carrier,a,V(0,-1,0)).length>0);n+=3}}
 assert.equal(n,2280);m.displayPose(REST);
});
test('actual reciprocal indexed supporting contacts for all eight dry terminal combinations',()=>{
 for(const p of terminals){m.displayPose(p);const xx=.045*p.x,yy=.035*p.y,zz=.030*p.z;
  seat('Solid dark granite base documentary envelope','Solid upper inert support tray',[0,0,0],1);seat('Solid black vertical granite column','Solid dark granite base documentary envelope',[0,0,-.235],1);
  for(const a of [-.112,.112]){seat('Fixed longitudinal guide rail '+a,'Solid dark granite base documentary envelope',[a,0,.05],1);for(const b of [.028,.147]){seat('Same Y slide shoe '+a+' '+b,'Fixed longitudinal guide rail '+a,[a,0,b+yy],1);seat('Same Y slide shoe '+a+' '+b,'Same Y carriage backing plate',[a,0,b+yy],1)}}
  for(const b of [.041,.134]){seat('Same carriage transverse rail '+b,'Same Y carriage backing plate',[0,0,b+yy],1);for(const a of [-.10,.10]){seat('Same X carriage guide shoe '+a+' '+b,'Same carriage transverse rail '+b,[a+xx,0,b+yy],1);seat('Same X carriage guide shoe '+a+' '+b,'Same inert table dark carrier',[a+xx,0,b+yy],1)}}
  seat('One true perforated metallic documentary witness table','Same inert table dark carrier',[xx+.008,0,.0875+yy],1);seat('Observed right table-end passive dark housing','Right table-end silver retaining collar',[0,1.137,.0875+yy],0);seat('Right table-end silver retaining collar','Same inert table dark carrier',[0,1.137,.0875+yy],0);
  for(const a of [-.073,.073]){seat('Fixed vertical guide rail '+a,'Solid black vertical granite column',[a,1.30,0],2);for(const b of [1.294,1.392]){seat('Same head guide shoe '+a+' '+b,'Fixed vertical guide rail '+a,[a,b+zz,0],2);seat('Same head guide shoe '+a+' '+b,'Observed charcoal upper sliding head plate',[a,b+zz,0],2)}}
  seat('Observed charcoal upper sliding head plate','Black inert head mounting projection',[0,1.307+zz,0],2);seat('Black inert head mounting projection','Silver rectangular spindle seating clamp',[0,1.303+zz,0],2);seat('Silver rectangular spindle seating clamp','One capped vertical spindle-shaped dummy',[.015,1.32+zz,0],2);seat('One capped vertical spindle-shaped dummy','Capped lower dummy outer collar',[.015,0,.052],1);seat('Capped lower dummy outer collar','Closed inert head bottom face, no cutter',[.015,0,.052],1);seat('One capped vertical spindle-shaped dummy','Upper dummy cable seat collar',[.015,0,.052],1);seat('Fixed upper carrier jacket seat','Observed fixed upper black axis-cap silhouette',[.042,0,-.190],1)
 }m.displayPose(REST)
});
test('true separate source hinge pin/sleeve geometry coaxial through all dry folding postures',()=>{
 for(let i=0;i<=40;i++){m.displayPose({...REST,doors:i/40});for(const side of ['left','right'])for(const place of ['outer','inner'])for(const y of [-.284,.284]){
  const n=side+' '+place+' '+y,pin=g('Stationary hinge pivot pin '+n),mid=g('Moving central annular hinge knuckle '+n),p0=pin.getWorldPosition(V()),p1=mid.getWorldPosition(V());close(p0,p1);
  const d=V(0,1,0),r=p0.clone().add(V(.007,-1,0)),q=p0.clone().add(V(0,-1,0));
  for(const v of [V(.001,0,.0007),V(-.001,0,-.0007)])assert.ok(hits(pin,q.clone().add(v),d).length>0);assert.equal(hits(mid,q,d).length,0);assert.ok(hits(mid,r,d).length>0);
  for(const dy of [-.014,.014]){const fixed=g('Fixed annular hinge knuckle '+n+' '+dy);assert.equal(hits(fixed,q,d).length,0);assert.ok(hits(fixed,r,d).length>0);near(fixed.getWorldPosition(V()).y-p0.y,dy)}
 }}
 m.displayPose(REST)
});
test('all four moving leaf bodies, grips, mounting flanges and captive screws clear other leaves and enclosure at 41 actual poses',()=>{
 const leaf=m.parts.doors.flatMap(q=>[q.first,q.second]),skip=o=>/annular hinge knuckle|hinge pivot pin/.test(o.name),parts=leaf.map(q=>q.children.filter(o=>o.isMesh&&!skip(o))),fixed=[];
 R.traverse(o=>{if(o.isMesh&&['frame','glazing','shelf','doors'].includes(o.userData.owner)&&!skip(o)&&!leaf.some(q=>{for(let z=o;z;z=z.parent)if(z===q)return true;return false}))fixed.push(o)});
 // Transformed mesh AABBs can overlap even where the actual oriented
 // slotted solid surfaces do not. For such a pair, independently compare
 // every actual indexed triangle's world bounds, and reject whole-solid
 // containment as well. No overlap of triangle bounds proves no surface
 // crossing for this exact geometry, rather than waiving an AABB overlap.
 function triBoxes(o){const a=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:a.count,out=[];for(let i=0;i<n;i+=3){const v=[0,1,2].map(j=>V().fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld));out.push(new T.Box3().setFromPoints(v))}return out}
 let checks=0,candidatePairs=0,trianglePairs=0;
 for(let i=0;i<=40;i++){m.displayPose({...REST,doors:i/40});const boxes=new Map(),tris=new Map();for(const o of [...parts.flat(),...fixed])boxes.set(o,B(o));const tb=o=>{if(!tris.has(o))tris.set(o,triBoxes(o));return tris.get(o)};
  const clear=(a,b)=>{checks++;const A=boxes.get(a),Z=boxes.get(b);if(!A.intersectsBox(Z))return;candidatePairs++;assert.ok(!A.containsBox(Z)&&!Z.containsBox(A),a.name+' / '+b.name+' complete containment @ '+i);for(const x of tb(a))for(const y of tb(b)){trianglePairs++;assert.ok(!x.intersectsBox(y),a.name+' / '+b.name+' actual indexed triangle domain @ '+i)}};
  for(let j=0;j<parts.length;j++)for(const a of parts[j]){for(const b of fixed)clear(a,b);for(let k=j+1;k<parts.length;k++)for(const b of parts[k])clear(a,b)}
 }assert.ok(checks>450000&&candidatePairs>0&&trianglePairs>0);m.displayPose(REST)
});
test('same dry axes and noncontact head clearance at 729 exact geometric combinations',()=>{
 const head=g('Closed inert head bottom face, no cutter'),table=g('One true perforated metallic documentary witness table'),id=[head.uuid,table.uuid],home=[head.getWorldPosition(V()),table.getWorldPosition(V())];
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)for(let k=0;k<=8;k++){let p={doors:1,x:i/8,y:j/8,z:k/8};m.displayPose(p);assert.deepEqual([head.uuid,table.uuid],id);close(table.getWorldPosition(V()),home[1].clone().add(V(.045*p.x,0,.035*p.y)));close(head.getWorldPosition(V()),home[0].clone().add(V(0,.030*p.z,0)));assert.ok(B(head).min.y-B(table).max.y>.09);assert.ok(B(table).max.x<.45&&B(table).max.z<.28)}
 m.displayPose(REST);close(head.getWorldPosition(V()),home[0]);close(table.getWorldPosition(V()),home[1]);
});
test('connected passive cable jacket has exact seated endpoints and overlapping adjacent links at all head witness postures',()=>{
 const ss=m.parts.cable,ids=ss.map(o=>o.uuid);
 for(let k=0;k<=32;k++){m.displayPose({...REST,doors:1,z:k/32});assert.deepEqual(ss.map(o=>o.uuid),ids);const end=(o,s)=>o.localToWorld(V(0,s*.5,0));const col=g('Fixed upper carrier jacket seat'),cap=g('Upper dummy cable seat collar');assert.ok(B(col).containsPoint(end(ss[0],-1)));assert.ok(B(cap).containsPoint(end(ss.at(-1),1)));for(let i=0;i<ss.length-1;i++)assert.ok(end(ss[i],1).distanceTo(end(ss[i+1],-1))<=.00251);for(const o of ss){assert.ok(o.scale.y>0&&B(o).max.y<1.72)}}
 m.displayPose(REST)
});
test('same-world original and enhanced whole views fit; reciprocal source owner macro rays across four actual CSS widths',()=>{
 m.displayPose(REST);for(const o of [src.direct,src.history,R])for(const [w,h]of [[1100,850],[253,458],[323,458],[701,408],[1358,738]]){const C=coverage(o,w,h);for(const name of ['overview','front','side','rear'])assert.equal(C.views[name].outsideVertices,0,'full unscaled matched source '+name+' '+w)}
 R.traverse(o=>{if(o.isMesh)o.geometry.computeBoundingBox()});const target={overview:'frame',front:'doors',side:'frame',rear:'frame',frame:'doors',caster:'shelf',doors:'doors',core:'granite',table:'table',head:'head',guide:'guides'};
 for(const [w,h]of [[253,458],[323,458],[701,408],[1358,738]])for(const [name,owner]of Object.entries(target)){
  m.displayPose(['doors','core','table','head','guide'].includes(name)?{...REST,doors:1}:REST);const c=new T.OrthographicCamera(-1,1,1,-1,.01,30);fit(c,name,w/h);let n=0,N=name==='front'?40:20;
  for(let i=1;i<N;i++)for(let j=1;j<N;j++){const ray=new T.Raycaster;ray.setFromCamera(new T.Vector2(2*i/N-1,1-2*j/N),c);const q=pickVisible(ray,R);if(q&&m.owners.get(q.object)===owner)n++}
  assert.ok(n>0,name+' '+owner+' '+w+' reciprocal source ray missing')
 }m.displayPose(REST)
});
test('actual source client original integrity and trusted current render/owner state guard; original circle remains separate',()=>{
 const s=readFileSync('src/lib/equipment/04-11/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/04-11/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/04-11/simulator.astro','utf8');
 for(const a of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','e.isTrusted===true','renderer.getContext().isContextLost()','requestAnimationFrame(tick)','model.displayPose','placed=label.getBoundingClientRect()','pickVisible(ray,active)','if(departed||!owns())return'])assert.ok(s.includes(a),a);
 assert.ok(!/(startGrinding|spindleRpm|feedRate|machineConnect|websocket|GCode)/i.test(s));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original detached circle drawing'));assert.equal((page.match(/id="gx-doc-canvas"/g)||[]).length,1);assert.ok(old.includes('/simulations/equipment/04-11/review/'));assert.ok(old.includes('Detached circle inspection'))
});

test('station scoped exact current owner and controls reject moved foreign/replacement nodes',()=>{const doc={getElementById:id=>ids.get(id)},ids=new Map();const node=(id,tag,parent)=>{const n={id,tagName:tag,ownerDocument:doc,parentElement:parent,isConnected:true,getRootNode:()=>doc,contains(o){for(let q=o;q;q=q.parentElement)if(q===this)return true;return false}};if(id)ids.set(id,n);return n};const outer=node('outer','DIV',null),root=node('gx-doc-root','ARTICLE',outer),sec=node('','SECTION',root),frame=node('gx-doc-frame','DIV',sec),cv=node('gx-doc-canvas','CANVAS',frame),label=node('gx-doc-label','SPAN',frame);const rec=Object.fromEntries(Object.entries({asset:'SELECT',labels:'INPUT',doors:'BUTTON',x:'BUTTON',y:'BUTTON',z:'BUTTON',views:'DIV',status:'P',part:'P'}).map(([k,v])=>[k,node('gx-doc-'+k,v,sec)]));const bs=Object.keys(views).map(v=>Object.assign(node('','BUTTON',rec.views),{dataset:{view:v}}));rec.views.children=bs;const own=()=>currentPhysicalOwner(doc,root,outer,sec,frame,cv,label)&&currentStationControls(doc,root,sec,rec,bs);assert.ok(own());assert.ok(currentPhysicalControl(doc,root,rec.doors));assert.ok(currentPhysicalControl(doc,root,bs[0]));for(const o of [cv,frame,label,rec.z,bs[0]]){const p=o.parentElement;o.parentElement=outer;assert.equal(own(),false);o.parentElement=p;assert.ok(own())}const original=ids.get('gx-doc-z');ids.set('gx-doc-z',node('gx-doc-z','BUTTON',sec));assert.equal(own(),false);assert.equal(currentPhysicalControl(doc,root,original),false);ids.set('gx-doc-z',original);assert.ok(own())});

// Exercise the actual source digest-before-loader body with exact local
// raw original files and same-size altered input, not a synthetic GLB.
test('actual source checked original direct/compressed/decompressed bytes fail closed before loader',async()=>{
 const srcText=readFileSync('src/lib/equipment/04-11/physical-client.mjs','utf8'),code=srcText.slice(srcText.indexOf('async function sha('),srcText.indexOf('const same='));
 const fn=new Function('PINS','fetch','GLTFLoader','Response','crypto',code+';return checked');
 const originalDirect=readFileSync('public'+PINS.direct.url),originalHistory=readFileSync('public'+PINS.history.url);
 const array=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 let loads=0;class Loader{async parseAsync(b){loads++;return {scene:{bytes:b.byteLength}}}}
 const fetcher=async url=>({ok:true,arrayBuffer:async()=>array(url===PINS.direct.url?originalDirect:originalHistory)});
 const check=fn(PINS,fetcher,Loader,Response,crypto);
 assert.equal((await check('direct')).bytes,PINS.direct.bytes);assert.equal((await check('history')).bytes,PINS.history.rawBytes);assert.equal(loads,2);
 for(const [key,buf]of [['direct',originalDirect],['history',originalHistory]]){const bad=Buffer.from(buf);bad[bad.length-12]^=1;await assert.rejects(fn(PINS,async()=>({ok:true,arrayBuffer:async()=>array(bad)}),Loader,Response,crypto)(key),/Original byte mismatch/)}
 class AlteredDecoded{constructor(stream){this.stream=stream}async arrayBuffer(){const b=await new Response(this.stream).arrayBuffer();new Uint8Array(b)[b.byteLength-12]^=1;return b}}
 await assert.rejects(fn(PINS,fetcher,Loader,AlteredDecoded,crypto)('history'),/Historical raw mismatch/);assert.equal(loads,2);
 await assert.rejects(fn(PINS,fetcher,Loader,Response,{subtle:{digest:async()=>{throw Error('digest unavailable')}}})('direct'),/digest unavailable/);assert.equal(loads,2);
});

test('true seated granite caps and non-coplanar roof post closures preserve original visible face elevations',()=>{
 m.displayPose(REST);const [W,H,D]=nominal,A=.047,X=W/2-A/2,Z=D/2-A/2;
 for(const x of [-X,X])for(const z of [-Z,Z]){
  const post='Full-height slotted upright '+x+' '+z,cap='Upper profile end closure '+x+' '+z;
  const a=section(post,[x,0,z],1),b=section(cap,[x,0,z],1);near(a[1],H-.0028);near(b[1],H);near(b[0],H-.003);seat(post,cap,[x,0,z],1,.00015);
  near(B('Continuous horizontal x slot rail '+(H-A/2)+' '+z).max.y,H-.0028);near(B('Continuous horizontal z slot rail '+(H-A/2)+' '+x).max.y,H-.0028)
 }
 for(const x of [-.085,.085])for(const z of [-.13,.16]){const cap='Granite base passive seating face '+x+' '+z;const a=section('Solid dark granite base documentary envelope',[x,0,z],1),b=section(cap,[x,0,z],1);near(a[1],.999);near(b[0],.998);near(b[1],1.0025);seat('Solid dark granite base documentary envelope',cap,[x,0,z],1,.0009)}
});

test('same forward documentary label is seated and entirely visible on its source cover through all dry terminal states',()=>{
 const label=g('Inert forward documentary witness marker'),panel=g('Dark forward passive carriage cover'),id=label.uuid;assert.deepEqual(label.userData.documentaryLabel.lines,['DRY VIEW']);
 R.traverse(o=>{if(o.isMesh)o.geometry.computeBoundingBox()});
 for(const p of terminals){m.displayPose(p);assert.equal(label.uuid,id);for(const x of [-.045,-.022,0,.022,.045])for(const y of [-.011,-.005,0,.005,.011]){
  const a=label.localToWorld(V(x,y,0)),hit=hits(panel,a.clone().add(V(0,0,.02)),V(0,0,-1))[0];assert.ok(hit);near(a.z-hit.point.z,.0001,2e-6)
  for(const name of ['doors','core','guide','table']){const c=new T.OrthographicCamera(-1,1,1,-1,.01,30);fit(c,name,1100/850);const v=a.clone().project(c);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x,v.y),c);assert.equal(pickVisible(ray,R)?.object,panel,name+' complete source label')
 }}
 }m.displayPose(REST)
});
