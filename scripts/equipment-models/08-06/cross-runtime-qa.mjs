import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const moduleAt=p=>import(pathToFileURL(path.resolve(p)).href);
const T=await moduleAt('public/vendor/three/three.module.js');
const solver=await moduleAt('public/equipment/08-06/pull.mjs');
const {createModel}=await moduleAt('public/equipment-prototypes/08-06/current/state.mjs');
const {decodeOriginal,createRig}=await moduleAt('public/equipment-prototypes/08-06/current/rig.mjs');
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex'),put=(p,b)=>fs.writeFileSync(p,b),dump=(p,x)=>put(p,JSON.stringify(x,null,2)+'\n');
const example=json('public/equipment/08-06/example-event.json'),model=createModel(solver,json('public/equipment/08-06/reference-plan.json'),example),fixturePath='tests/fixtures/equipment-08-06-portable.json',fixture=json(fixturePath),args=process.argv.slice(2),at=k=>{const i=args.indexOf(k);return i===-1?null:args[i+1]};
const fixtureSHA='0d041358d154ddbcd2baeab69af4c794b180d433be1b4f82204800a9becd18c7';assert.equal(sha(read(fixturePath)),fixtureSHA);assert.equal(fixture.records.length,8);
if(at('--version'))assert.equal(process.version,at('--version'));
const engage={type:'engage'},replay={type:'replay'},lost={type:'lost'},park={type:'park'},recover={type:'recover'},select=id=>id==='B1'?[]:[{type:'select',bondId:id}];
const nearcap=[...Array.from({length:156},(_,i)=>({type:'seat',seated:i%2===1})),engage];
const histories={empty:[],B1:[engage,replay],B2:[...select('B2'),engage,replay],B3:[...select('B3'),engage,replay],rest:[{type:'seat',seated:false}],held:[engage,lost],nearcap,cap:[...nearcap,lost,park,recover]};
function canonical(raw){const q=model.parse(raw);assert.equal(model.serialize(q.events),raw);assert.equal(JSON.stringify(q),raw);return q}
function validateDiagnostic(receipt,observed){
 const expected=model.diagnostic(receipt);assert.deepEqual(observed,expected);
 assert.equal(observed.event.peak.forceN,.32);assert.equal(observed.event.peak.displacementUm,140);assert.equal(observed.event.peak.timeS,.4);assert.equal(observed.event.peak.index,4);
 assert.equal(observed.event.classification,'wire-break');assert.deepEqual(observed.event.trace.samples,solver.template);assert.equal(observed.event.provenance.measured,false);
 assert.deepEqual(observed.event.preTest,solver.initial());assert.equal(observed.event.postTest.revision,1);assert.equal(observed.event.postTest.parentRevision,0);
 assert.ok(observed.event.postTest.bonds.every(b=>b.state===(b.id===receipt.bondId?'invalidated':'connected')));
 for(const field of ['physicalMeasurement','mechanicalStrengthQualified','materialModified','physicalBondCreated','measuredElectricalContinuity'])assert.equal(observed[field],false);
 if(receipt.bondId==='B1')assert.deepEqual(observed.event,example);
 return {bondId:receipt.bondId,exactSeparateNumericalDiagnostic:true,measured:false,peak:observed.event.peak,samples:observed.event.trace.samples.length}
}
function generate(dir){
 fs.mkdirSync(dir,{recursive:true});const records=[],live=[];
 for(const f of fixture.records){
  const raw=model.serialize(histories[f.name]);assert.equal(raw,f.raw);assert.equal(sha(raw),f.sha256);const q=canonical(raw);
  put(path.join(dir,f.name+'.json'),raw);records.push({name:f.name,bytes:Buffer.byteLength(raw),sha256:sha(raw)});
  if(q.snapshot.receipt){const d=model.diagnostic(q.snapshot.receipt),data=JSON.stringify(d);validateDiagnostic(q.snapshot.receipt,d);put(path.join(dir,'live-'+f.name+'.json'),data);live.push({name:f.name,bytes:Buffer.byteLength(data),sha256:sha(data)})}
 }
 dump(path.join(dir,'runtime-manifest.json'),{runtime:process.version,fixtureSHA256:fixtureSHA,records,live});return {records:records.length,live:live.length}
}
function verifyDir(dir){
 const index=json(path.join(dir,'runtime-manifest.json'));assert.equal(index.fixtureSHA256,fixtureSHA);assert.equal(index.records.length,8);assert.equal(index.live.length,3);
 const records=[],live=[];
 for(const f of fixture.records){
  const raw=read(path.join(dir,f.name+'.json')).toString('utf8'),r=index.records.find(x=>x.name===f.name);
  assert.equal(raw,f.raw);assert.equal(sha(raw),r.sha256);assert.equal(Buffer.byteLength(raw),r.bytes);const q=canonical(raw);records.push({name:f.name,sha256:sha(raw)});
  if(q.snapshot.receipt){const data=read(path.join(dir,'live-'+f.name+'.json')),desc=index.live.find(x=>x.name===f.name);assert.equal(sha(data),desc.sha256);assert.equal(data.length,desc.bytes);live.push({name:f.name,...validateDiagnostic(q.snapshot.receipt,JSON.parse(data))})}
 }return {runtime:index.runtime,records,live}
}
function verifyBrowser(dir){
 const index=json(path.join(dir,'runtime-browser.json'));assert.equal(index.fixtureSHA256,fixtureSHA);assert.equal(index.portable.length,8);assert.equal(index.peers.length,16);assert.equal(index.imports.length,8);assert.equal(index.operator.length,7);assert.equal(index.targetReports.length,2);assert.equal(index.capStages.length,10);assert.equal(index.custody.length,3);
 const portable=[],peers=[],imports=[],operators=[],live=[];
 for(const f of index.portable){
  const data=read(path.join(dir,f.file)),raw=data.toString('utf8');assert.equal(raw,fixture.records.find(x=>x.name===f.name).raw);assert.equal(sha(data),f.sha256);const q=canonical(raw);portable.push(f);
  if(q.snapshot.receipt){const d=read(path.join(dir,f.liveFile));assert.equal(sha(d),f.liveSHA256);live.push({name:f.name,...validateDiagnostic(q.snapshot.receipt,JSON.parse(d))})}
 }
 for(const [group,target] of [[index.peers,peers],[index.imports,imports]])for(const f of group){
  const data=read(path.join(dir,f.file)),raw=data.toString('utf8');assert.equal(raw,fixture.records.find(x=>x.name===f.name).raw);assert.equal(sha(data),f.sha256);canonical(raw);target.push(f)
 }
 assert.equal(new Set(peers.map(x=>x.runtime+':'+x.name)).size,16);assert.equal(new Set(imports.map(x=>x.runtime+':'+x.name)).size,8);
 for(const f of index.operator){
  const data=read(path.join(dir,f.file));assert.equal(sha(data),f.sha256);const q=canonical(data.toString('utf8'));assert.equal(q.snapshot.revision,f.revision);operators.push(f)
 }
 for(const f of [index.trustedReport,...index.targetReports]){
  const raw=read(path.join(dir,f.rawFile)).toString('utf8'),q=canonical(raw),data=read(path.join(dir,f.diagnosticFile));assert.equal(sha(data),f.diagnosticSHA);
  assert.equal(operators.find(x=>x.file===f.rawFile)?.sha256,sha(raw));live.push({name:f.rawFile,...validateDiagnostic(q.snapshot.receipt,JSON.parse(data))})
 }
 const cap=operators.find(x=>x.file==='operator-cap-terminal.json');assert.equal(cap.sha256,fixture.records.find(x=>x.name==='cap').sha256);
 const replayCap=operators.find(x=>x.file==='operator-cap-replayed-terminal.json');assert.equal(replayCap.sha256,'87707b903d3d978a65157c1d0637ade89337c9fa14b5a9605d0d7e1f73f126c2');
 const capPaths={
  'replay-first-start':nearcap,'replay-first-commit':[...nearcap,replay],'replay-first-lost':[...nearcap,replay,lost],'replay-first-held-lease':[...nearcap,replay,lost],'replay-first-terminal':[...nearcap,replay,lost,recover],
  'loss-first-start':nearcap,'loss-first-lost':[...nearcap,lost],'loss-first-held-lease':[...nearcap,lost],'loss-first-parked':[...nearcap,lost,park],'loss-first-terminal':[...nearcap,lost,park,recover]};
 const capStages=[];
 for(const f of index.capStages){
  const data=read(path.join(dir,f.file)),raw=data.toString('utf8'),wanted=model.serialize(capPaths[f.name]);assert.equal(raw,wanted);assert.equal(sha(data),f.sha256);const q=canonical(raw);assert.deepEqual(q.snapshot,f.snapshot);assert.equal(q.snapshot.revision,f.revision);assert.equal(f.writes,f.expectedWrites);
  assert.equal(f.domDisabled.replay,!f.authority.writer||!model.permitted(q.snapshot,replay));assert.equal(f.domDisabled.recover,!f.authority.writer||!model.permitted(q.snapshot,recover));assert.equal(f.domDisabled['return-step'],!f.authority.writer||!q.snapshot.engaged||!model.permitted(q.snapshot,park));
  assert.equal(f.authority.writer,f.visible);assert.equal(f.graphics.actualLost,!f.authority.writer);
  capStages.push({name:f.name,sha256:f.sha256,revision:f.revision,assemblyRevision:q.snapshot.assembly.revision,separateActualDOM:f.domDisabled,graphics:f.graphics,actualWrites:f.writes})
 }
 assert.equal(new Set(capStages.map(x=>x.name)).size,Object.keys(capPaths).length);assert.equal(capStages.find(x=>x.name==='replay-first-terminal').sha256,replayCap.sha256);assert.equal(capStages.find(x=>x.name==='loss-first-terminal').sha256,cap.sha256);

 for(const id of ['B2','B3'])assert.equal(operators.find(x=>x.file==='operator-'+id+'-replayed.json').sha256,fixture.records.find(x=>x.name===id).sha256);
 const custody=[];
 const expectedCustody={'seated-before':[],'inert-rest':[{type:'seat',seated:false}],reseated:[{type:'seat',seated:false},{type:'seat',seated:true}]};
 for(const entry of index.custody){
  const bytes=read(path.join(dir,entry.file));assert.equal(sha(bytes),entry.sha256);const v=JSON.parse(bytes),expected=model.serialize(expectedCustody[entry.name]);assert.equal(v.name,entry.name);assert.equal(v.canonicalRecord,expected);assert.equal(v.canonicalSHA256,sha(expected));assert.deepEqual(canonical(expected).snapshot,v.snapshot);assert.equal(v.snapshot.assembly.revision,0);assert.equal(v.writesBefore,v.writesAfter);
  if(entry.name==='seated-before'){assert.equal(v.rawKnownEmpty,true);assert.equal(v.rawFile,null);assert.equal(v.rawSHA256,null)}
  else{const body=read(path.join(dir,v.rawFile));assert.equal(body.toString('utf8'),expected);assert.equal(sha(body),v.rawSHA256);canonical(body.toString('utf8'))}
  assert.equal(v.actualRender.bodyCount,1);assert.equal(v.actualRender.specimenParent,'Stage_X');assert.equal(v.actualRender.boardParent,'Specimen');assert.equal(v.actualPose.bodyCount,1);assert.equal(v.actualPose.sampleId,'BTS-WIRE-COUPON-A');assert.equal(v.padPixels.length,6);assert.ok(v.padPixels.every(x=>x.goldLikePixels>0));assert.equal(sha(read(path.join(dir,v.screen))),v.screenSHA256);
  custody.push({name:entry.name,canonicalSHA256:v.canonicalSHA256,rawSHA256:v.rawSHA256,sceneUUID:v.actualRender.sceneUUID,cameraUUID:v.actualRender.cameraUUID,specimenUUID:v.actualRender.specimenUUID,boardUUID:v.actualRender.boardUUID,worldBoardOrigin:v.actualRender.worldBoardOrigin,worldBounds:v.actualRender.board,sourcePadPixels:v.padPixels.map(x=>({name:x.name,goldLikePixels:x.goldLikePixels}))})
 }
 assert.deepEqual(custody.map(x=>x.name),['seated-before','inert-rest','reseated']);
 for(const k of ['sceneUUID','cameraUUID','specimenUUID','boardUUID'])assert.equal(new Set(custody.map(x=>x[k])).size,1);
 assert.deepEqual(custody[0].worldBoardOrigin,custody[2].worldBoardOrigin);for(const k of ['worldMin','worldMax','vertices'])assert.deepEqual(custody[0].worldBounds[k],custody[2].worldBounds[k]);
 return {browser:index.browser,portable,peers,imports,operators,live,capStages,custody}
}
function verifyCharts(resultPath){
 const result=json(resultPath),dir=path.dirname(resultPath),rows=result.chartProofs;
 const names=['report-detail-dark.png','report-detail-light.png','narrow-chart-light.png','narrow-chart-dark.png'];
 assert.deepEqual(rows.map(x=>x.file),names);assert.deepEqual(result.warnings,[]);
 for(const row of rows){
  const narrow=row.file.startsWith('narrow'),o=row.observation,f=o.frame,w=f.width,h=f.height,raw=narrow?fixture.records.find(x=>x.name==='B1').raw:read(path.join(dir,'operator-B1-replayed.json')).toString('utf8');
  const record=canonical(raw);assert.equal(row.rawSHA256,sha(raw));assert.deepEqual(o.receipt,record.snapshot.receipt);assert.equal(row.writesBefore,row.writesAfter);
  assert.equal(row.singleNativeExport,true);assert.equal(f.sequence,o.frameSequenceAfter);
  for(const [file,digest] of [[row.file,row.screenSHA256],[row.derivedCropFile,row.derivedCropSHA256],[row.nativeFile,row.nativeSHA256]])assert.equal(sha(read(path.join(dir,file))),digest);
  const png=read(path.join(dir,row.nativeFile));assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],row.nativeSize);assert.equal(png.length,row.nativeBytes);
  assert.deepEqual(f.backing,row.nativeSize);assert.equal(f.arcs.length,8);
  const X=v=>narrow?52+v/200*(w-74):82+v/200*(w-125),Y=v=>narrow?h-63-v/.35*(h-123):h-70-v/.35*(h-120);
  for(const [i,a] of f.arcs.entries()){const v=solver.template[i];assert.ok(Math.abs(a.x-X(v[1]))<1e-7&&Math.abs(a.y-Y(v[2]))<1e-7);assert.equal(a.r,narrow?3:5)}
  assert.ok(f.texts.every(t=>t.nativeInkPixels>0&&t.viewportInkPixels>0&&t.effectiveGlyphHeightCSS>0));
  if(narrow){assert.ok(f.texts.every(t=>t.effectiveGlyphHeightCSS>=9&&t.nativeInkPixels>=5&&t.viewportInkPixels>=5));assert.equal(row.plotRect.height,300);for(const [i,a] of f.texts.entries())for(const b of f.texts.slice(0,i)){const A=a.bounds,B=b.bounds;assert.ok(!(A.left<B.right+1&&A.right+1>B.left&&A.top<B.bottom+1&&A.bottom+1>B.top))}}
  else{assert.deepEqual(row.nativeSize,[1056,480]);assert.deepEqual([w,h],[1056,480])}
 }
 return rows.map(x=>({file:x.file,sourceRawSHA256:x.rawSHA256,nativeSHA256:x.nativeSHA256,nativeSize:x.nativeSize,minCSSGlyphHeight:Math.min(...x.observation.frame.texts.map(t=>t.effectiveGlyphHeightCSS)),sourceSampleMarkers:x.observation.frame.arcs.length}))
}
async function framing(resultPath){
 const x=json(resultPath),q=canonical(x.commonStateRaw),b=read('public/equipment/08-06/dage-4000.glb'),rig=createRig(T,await decodeOriginal(T,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),solver,{canvasFactory:null});
 rig.project(q.snapshot);rig.root.updateMatrixWorld(true);const rows=[];
 for(const name of ['metric-front.png','metric-rear.png','metric-left.png','metric-right.png','metric-overall.png','narrow-entry-light.png','narrow-focus-light.png','narrow-entry-dark.png','narrow-focus-dark.png']){
  const view=x.screens.find(v=>v.file===name);assert.ok(view);const v=view.camera,rect=view.layout.canvas,camera=new T.OrthographicCamera(-v.horizontalWidthM/2,v.horizontalWidthM/2,v.horizontalWidthM*rect.height/rect.width/2,-v.horizontalWidthM*rect.height/rect.width/2,.00015,20);
  assert.equal(v.horizontalWidthM,1.45);camera.position.fromArray(v.position);camera.lookAt(new T.Vector3(...v.target));camera.updateMatrixWorld(true);camera.updateProjectionMatrix();let min=[Infinity,Infinity],max=[-Infinity,-Infinity],count=0;
  rig.root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera);min=[Math.min(min[0],p.x),Math.min(min[1],p.y)];max=[Math.max(max[0],p.x),Math.max(max[1],p.y)];count++}});
  const inside=min.every(v=>v>=-1)&&max.every(v=>v<=1);rows.push({name,vertices:count,ndcMin:min,ndcMax:max,actualCamera:v,actualCSSCanvas:rect,wholeModelGeometryInside:inside});assert.ok(inside,JSON.stringify(rows.at(-1)))
 }
 return {scope:'Exact source and authored mesh projection from actual camera/canvas, not extra render, pixel ownership or physical geometry certification.',rows}
}
const result={runtime:process.version};
if(at('--generate'))result.generated=generate(at('--generate'));
if(at('--verify'))result.own=verifyDir(at('--verify'));
if(at('--peer'))result.peer=verifyDir(at('--peer'));
if(at('--browser'))result.browser=verifyBrowser(at('--browser'));
if(at('--framing')){result.framing=await framing(at('--framing'));result.charts=verifyCharts(at('--framing'))}
if(at('--out'))dump(at('--out'),result);
console.log(JSON.stringify({runtime:result.runtime,generated:result.generated,own:result.own?.records.length,peer:result.peer?.records.length,browser:result.browser?{portable:result.browser.portable.length,peers:result.browser.peers.length,imports:result.browser.imports.length,operators:result.browser.operators.length,diagnostics:result.browser.live.length,capStages:result.browser.capStages.length,custody:result.browser.custody.length}:null,framing:result.framing?.rows.length,charts:result.charts?.length}));
