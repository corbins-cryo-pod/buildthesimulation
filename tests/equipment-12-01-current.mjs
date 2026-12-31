import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/12-01/solver.mjs';
import {createCodec,createCustody,canonicalUTF8,encodeUnits,decodeUnits,KEY,SOURCES,HISTORY_DECODED,LIMIT,ZOOMS} from '../public/equipment-prototypes/12-01/current/session.mjs';
import {buildRig,parseGLB,sourceAccessor,EXPECTED,HISTORY_OFFSET,ASSETS,VIEWS,fixedView} from '../public/equipment-prototypes/12-01/current/rig.mjs';
import {diagramGeometry,renderDiagram} from '../public/equipment-prototypes/12-01/current/diagrams.mjs';
import {adaptThreeSource} from '../scripts/viewer-publication.mjs';
const bytes=k=>read(new URL('../public'+SOURCES[k].path,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex'),json=k=>JSON.parse(bytes(k));
const codec=createCodec(solver,json('plan'),json('archive'),json('verification')),A=codec.appendRaw(null,{action:'cycle',value:null}),B=codec.appendRaw(A,{action:'center',value:null});
const model=bytes('model'),history=gunzipSync(bytes('history')),rig=()=>buildRig(T,model,history,json('interaction'));
function mem(raw=null){let writes=0,reads=0,deny=false,quota=false,held=true,withdraw=0;const storage={getItem(k){assert.equal(k,KEY);reads++;if(deny)throw Error('deny');return raw},setItem(k,v){assert.equal(k,KEY);if(quota)throw Error('quota');writes++;raw=v}};const c=createCustody({storage,holds:()=>held,onWithdraw(){withdraw++;held=false}}),token=c.begin();c.bind(codec,token);return {c,get raw(){return raw},get writes(){return writes},get reads(){return reads},get held(){return held},get withdrawn(){return withdraw},peer:r=>raw=r,deny:()=>deny=true,quota:()=>quota=true}}
test('exact original immutable source bytes, original solver mirror and archived evidence unchanged',()=>{for(const k of Object.keys(SOURCES)){const p=SOURCES[k],b=bytes(k);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256)}assert.equal(history.length,HISTORY_DECODED.bytes);assert.equal(sha(history),HISTORY_DECODED.sha256);assert.deepEqual(bytes('solver'),read(new URL('../src/lib/equipment/12-01/solver.mjs',import.meta.url)));assert.deepEqual(codec.archived(),json('archive'));});
test('all five finite original diagram zoom and original datum, independent runtime values not stored in input authority',()=>{
 for(let i=0;i<5;i++){const raw=codec.appendRaw(null,{action:'select',value:i}),s=codec.parseRaw(raw).state,d=codec.report(s);assert.equal(d.authoritative,false);assert.equal(d.original.zoomFactor,ZOOMS[i]);assert.equal(d.original.fiducial.floorDisparityPx,0);assert.ok(d.original.fiducial.raisedDisparityPx>0);assert.ok(Math.abs(d.original.calibration.scaleBarPx-d.original.calibration.gridSpacingPx)<1e-8);assert.equal(raw.includes('pixelsPerMm'),false);assert.equal(raw.includes('raisedDisparityPx'),false)}
 assert.deepEqual(codec.parseRaw(B).state.pointer,[240,160]);assert.deepEqual(codec.report(codec.parseRaw(B).state).original.pointerSampleMm,{xMm:0,yMm:0,zMm:0});
});
test('canonical exact input revision, finite pixel/zoom boundaries, invalid events and malformed journal refuse',()=>{
 for(const [action,value]of [['select',5],['select',.8],['select',true],['point',[481,0]],['point',[0,-1]],['point',[1.1,0]],['point',[null,1]],['point',[true,0]],['point',[0,0,0]],['cycle',1],['center',[]],['view',false],['reset',1],['seal',1],['focus',null]])assert.throws(()=>codec.appendRaw(A,{action,value}));
 for(const r of [' '+A,A+'\n',A.replace('"schema":','"schema":"forged","schema":'),A.replace('"sequence":1','"sequence":2'),A.replace('"index":1','"index":0'),A.replace('"authoritativeMeasurement":false','"authoritativeMeasurement":true')])assert.throws(()=>codec.parseRaw(r));
 let raw=A;raw=codec.appendRaw(raw,{action:'point',value:[480,320]});assert.deepEqual(codec.parseRaw(raw).state.pointer,[480,320]);raw=codec.appendRaw(raw,{action:'reset',value:null});assert.deepEqual(codec.parseRaw(raw).state,{sequence:3,sealed:false,index:0,pointer:null,displayRevision:0});
});
test('terminal reserve allows explicit seal only, no abandoned active journal or graft',()=>{let raw=null;for(let i=0;i<LIMIT-1;i++)raw=codec.appendRaw(raw,{action:'view',value:null});assert.throws(()=>codec.appendRaw(raw,{action:'cycle',value:null}));raw=codec.appendRaw(raw,{action:'seal',value:null});assert.equal(codec.parseRaw(raw).state.sequence,LIMIT);assert.equal(codec.parseRaw(raw).state.sealed,true);assert.throws(()=>codec.appendRaw(raw,{action:'reset',value:null}));});
test('exact UTF8 valid file and exact malformed forensic UTF16 code units retained, no silent normalization',()=>{const exact=new TextEncoder().encode(A);assert.equal(canonicalUTF8(exact),A);assert.throws(()=>canonicalUTF8(new Uint8Array([239,187,191,...exact])));assert.throws(()=>canonicalUTF8(new Uint8Array([0xc3,0x28])));const bad='A\0\ud800B\udc00\r\n';assert.equal(decodeUnits(encodeUnits(bad)),bad);assert.deepEqual([...encodeUnits(bad)],[65,0,0,0,0,216,66,0,0,220,13,0,10,0]);assert.throws(()=>codec.parseRaw(bad));});
test('raw first lease/read drift/peer clear/denial and immutable corrupt forensic, exact explicit replacement',()=>{
 for(const peer of [B,null]){const h=mem(A),t=h.c.current();h.peer(peer);assert.equal(h.c.apply({action:'view',value:null},t).ok,false);assert.equal(h.c.current().known,false);assert.equal(h.raw,peer);assert.equal(h.writes,0);assert.equal(h.held,false)}
 let h=mem(A),t=h.c.current();h.deny();assert.equal(h.c.current().known,false);assert.equal(h.writes,0);assert.equal(h.held,false);
 h=mem(A);t=h.c.current();h.quota();assert.equal(h.c.apply({action:'view',value:null},t).ok,false);assert.equal(h.raw,A);assert.equal(h.writes,0);
 const corrupt='A\0\ud800B\udc00\r\n';h=mem(corrupt);t=h.c.current();assert.equal(t.valid,false);assert.equal(t.raw,corrupt);assert.equal(h.c.replace(codec.blankRaw(),t,{repair:true,forensic:'wrong'}).ok,false);assert.equal(h.writes,0);assert.equal(h.c.replace(codec.blankRaw(),t,{repair:true,forensic:corrupt}).ok,true);assert.equal(h.writes,1);assert.equal(h.c.current().valid,true);
});
test('source direct 14/32/5216/11464 and distinct historical 170/170/18708/20440, all original attrs/index/matrices preserved',()=>{
 const r=rig();for(const [d,key] of [[r.direct,'direct'],[r.historical,'history']]){assert.deepEqual(d.counts,EXPECTED[key]);let k=0;for(let i=0;i<d.source.j.nodes.length;i++){let node=d.source.j.nodes[i],g=d.nodes[i];if(key==='history'){assert.equal(g.matrixAutoUpdate,false);for(let z=0;z<16;z++)assert.ok(Object.is(g.matrix.elements[z],node.matrix[z]))}else assert.deepEqual(g.position.toArray(),node.translation);
  for(const [pi,p]of d.source.j.meshes[node.mesh].primitives.entries()){let mesh=d.meshes[k++],tag=d.tags.get(mesh);assert.equal(tag.nodeIndex,i);assert.equal(tag.primitive,pi);assert.equal(tag.source,true);assert.equal(tag.authored,false);for(const [src,dst]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[src]!==undefined)assert.deepEqual(mesh.geometry.attributes[dst].array,sourceAccessor(d.source,p.attributes[src]).arr);assert.deepEqual(mesh.geometry.index.array,sourceAccessor(d.source,p.indices).arr);if(key==='history')assert.equal(tag.action,null)}}
 }
 assert.deepEqual(r.historicDatum.position.toArray(),HISTORY_OFFSET);assert.deepEqual(r.historicDatum.scale.toArray(),[1,1,1]);assert.deepEqual(r.historicDatum.rotation.toArray().slice(0,3),[0,0,0]);
 assert.ok(r.sourceBounds.history.size[1]>r.sourceBounds.direct.size[1]&&r.sourceBounds.history.size[0]>r.sourceBounds.direct.size[0]);
});
test('all original source vertices within common whole metric views at fixed 4:3, no scale/fit/graft',()=>{
 const r=rig();for(const v of VIEWS.slice(0,5)){assert.deepEqual(fixedView('direct',v),fixedView('history',v));for(const asset of ASSETS){r.selectAsset(asset);const f=fixedView(asset,v),c=new T.OrthographicCamera(-f.width/2,f.width/2,f.width*3/8,-f.width*3/8,f.near,f.far);c.position.fromArray(f.eye);c.lookAt(new T.Vector3(...f.target));c.updateMatrixWorld(true);r.root.updateMatrixWorld(true);
  for(const m of (asset==='direct'?r.direct:r.historical).meshes){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(c);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&Math.abs(p.z)<=1,asset+' '+v+' '+m.name+' '+p.toArray())}}
 }}
});
function camera(r,asset,v){r.selectAsset(asset);const f=fixedView(asset,v),c=new T.OrthographicCamera(-f.width/2,f.width/2,f.width*3/8,-f.width*3/8,f.near,f.far);c.position.fromArray(f.eye);c.lookAt(new T.Vector3(...f.target));c.updateMatrixWorld(true);return c}
test('actual CPU original closest rays find three named source actions only, fixed focus passive, history passive',()=>{
 const r=rig();for(const [node,view,action]of [[10,'controls','cycle'],[8,'oculars','view'],[12,'ruler','center'],[6,'focus',null]]){const c=camera(r,'direct',view),o=r.direct.nodes[node],box=new T.Box3().setFromObject(o,true),n=box.getCenter(new T.Vector3()).project(c);let found=null;
 for(let j=-30;j<=30&&!found;j++)for(let i=-30;i<=30&&!found;i++){const q=new T.Raycaster();q.setFromCamera({x:n.x+i*.004,y:n.y+j*.004},c);const h=r.nearest(q);if(h?.nodeIndex===node&&h.action===action)found=h}
 assert.ok(found,'actual original visible named source node '+node);assert.equal(found.source,true);assert.equal(found.authored,false);}
 const c=camera(r,'history','whole');for(let y=-.8;y<=.8;y+=.15)for(let x=-.8;x<=.8;x+=.15){const q=new T.Raycaster();q.setFromCamera({x,y},c);const h=r.nearest(q);if(h)assert.equal(h.action,null)}
 r.root.visible=false;const q=new T.Raycaster();q.setFromCamera({x:0,y:0},c);assert.equal(r.nearest(q),null);
});
test('finite original diagrams at all zoom values retain nominal grid spacing, source disparity sign, explicit out-of-frame rather than fit',()=>{
 for(let i=0;i<5;i++){let raw=codec.appendRaw(null,{action:'select',value:i}),s=codec.parseRaw(raw).state,d=codec.report(s),left=diagramGeometry(d,'L',s.pointer),right=diagramGeometry(d,'R',s.pointer);assert.equal(left.width,480);assert.equal(right.height,320);assert.ok(left.point.x>right.point.x);assert.equal(left.scaleBar.x2,left.scaleBar.x1+d.original.frame.pixelsPerMm);assert.ok(left.lines.length>=2);if(i===4)assert.equal(left.point.visible,false)}
});
test('exact source final renderer attachment order and source-only shared publication adapter leaves Reflect.construct',()=>{
 const source=read(new URL('../public/equipment-prototypes/12-01/current/app.mjs',import.meta.url),'utf8');assert.equal(adaptThreeSource(source),source);const a=source.indexOf('Reflect.construct(T.WebGLRenderer'),b=source.indexOf('window.BTSViewer.attach(renderer)'),c=source.indexOf('installOuterRender(renderer,',b);assert.ok(a>0&&a<b&&b<c);assert.equal(source.match(/Reflect\.construct\(T\.WebGLRenderer/g).length,1);assert.equal(source.match(/window\.BTSViewer\.attach\(renderer\)/g).length,1);
 assert.match(read(new URL('../public/equipment-prototypes/12-01/current/station.css',import.meta.url),'utf8'),/\[hidden\]\{display:none!important\}/);
});
