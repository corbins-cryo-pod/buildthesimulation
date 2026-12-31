import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/12-03/solver.mjs';
import {createCodec} from '../../../public/equipment-prototypes/12-03/current/session.mjs';
import {seedRows,replay,provePlot,proveProfile,exactCSV} from './qa-science.mjs';
import {proveOriginal,provePhantom,proveFixedView,findProbe,proveRay} from './qa-geometry.mjs';
const h=x=>createHash('sha256').update(x).digest('hex'),eq=assert.deepEqual;
const mode=process.argv[2];
if(mode==='--probe'){
 const q=JSON.parse(read(0,'utf8'));const z=findProbe(q.asset,q.frame,q.name,q.kind);console.log(JSON.stringify(z));
}else if(mode==='--replay'){
 const input=JSON.parse(read(process.argv[3],'utf8')),seen=new Set();
 const rows=input.map(r=>{
  assert(typeof r.name==='string'&&!seen.has(r.name));seen.add(r.name);const s=replay(r.raw),result={name:r.name,kind:r.kind??'science-geometry',rawSHA:r.raw===null?null:h(r.raw),sequence:s.sequence,canonical:s.canonical,checkpoint:s.checkpoint,report:s.report,csv:s.report?exactCSV(r.raw):null};
  if(r.kind==='raw')return result;
  assert.equal(r.kind,'science-geometry');assert.equal(r.audit.raw,r.raw);assert.equal(r.audit.dom.theme,r.theme);const f=r.geometry.frame;assert.equal(f.draw,r.audit.draws);assert.equal(f.theme,r.theme);assert.equal(f.canvas.same,true);assert.equal(f.canvas.owner,true);assert.equal(f.host.contains,true);assert.equal(f.contextLost,false);
  assert.equal(r.audit.dom.asset.length,1);assert.equal(r.audit.dom.asset[0],r.asset);
  assert.deepEqual(f.sourceRoots.filter(x=>x.visible).map(x=>x.name),[r.asset==='phantom'?'Detached_analytic_volume':'Original_LSM980_'+r.asset]);
  const direct=proveOriginal(r.geometry,'direct',r.plot),history=proveOriginal(r.geometry,'history'),phantom=provePhantom(r.raw,r.theme,r.geometry);
  proveFixedView(r.view,f);
  result.geometry={direct:{primitives:direct.sourcePrimitives,triangles:direct.sourceTriangles},history:{primitives:history.sourcePrimitives,triangles:history.sourceTriangles},phantom};
  result.plot=provePlot(r.raw,r.theme,r.plot);result.profile=proveProfile(r.raw,r.theme,r.profile);
  if(r.probe){const p=r.probe;assert.deepEqual(p.request.frame,f);const want=findProbe(p.request.asset,p.request.frame,p.request.name,p.request.kind);assert.deepEqual(want,p.derived);assert.deepEqual(p.native.point,want.point);assert.equal(p.native.frame.camera.uuid,f.camera.uuid);assert.deepEqual(p.native.frame.camera,f.camera);assert.deepEqual(p.native.frame.canvas,f.canvas);const native=proveRay(r.asset,p.native,r.asset==='direct'?direct:history);assert.deepEqual(native,{nearest:want.nearest,underlyingAction:want.underlyingAction});result.ray=native}
  return result;
 });write(process.argv[4],JSON.stringify(rows)+'\n');
}else{
 const rows=seedRows(createCodec(solver));assert.equal(rows.length,14);const canonical=JSON.stringify(rows);assert.equal(h(canonical+'\n'),'9e8ebc1e35a6551f9a02bb6a58dc554d897f5d1f9eb2880e970765054a38954a');if(mode)write(mode,canonical+'\n');else console.log(canonical);
}
