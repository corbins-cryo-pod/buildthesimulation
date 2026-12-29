import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const moduleAt=p=>import(pathToFileURL(path.resolve(p)).href);
const T=await moduleAt('public/vendor/three/three.module.js');
const solver=await moduleAt('public/equipment/08-04/solver.mjs');
const {createModel}=await moduleAt('public/equipment-prototypes/08-04/current/state.mjs');
const {decodeOriginal,createRig}=await moduleAt('public/equipment-prototypes/08-04/current/rig.mjs');
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex'),put=(p,b)=>fs.writeFileSync(p,b),dump=(p,x)=>put(p,JSON.stringify(x,null,2)+'\n');
const m=createModel(solver,json('public/equipment/08-04/reference-cases.json')),fixturePath='tests/fixtures/equipment-08-04-portable.json',fixture=json(fixturePath),args=process.argv.slice(2),at=k=>{const i=args.indexOf(k);return i===-1?null:args[i+1]};
assert.equal(sha(read(fixturePath)),'fef1af0aa069dcfabe298bd197bcf91dcf44d3a9fe413ddf58f7976342d34307');assert.equal(fixture.records.length,8);
const expectedVersion=at('--version');if(expectedVersion)assert.equal(process.version,expectedVersion);
const light={type:'light',on:true},off={type:'light',on:false},a={type:'align'},p={type:'park-optics'},d={type:'lower-arm'},r={type:'record'},up={type:'raise-arm'},restore={type:'restore-optics'},lost={type:'lost'},recover={type:'recover'};
const build=input=>[light,{type:'pose',input},a,off,p,d,r],base=[light,a,off,p,d,r],cap=base.slice();while(m.permitted(m.replay(cap).snapshot,r))cap.push(r);const nearcap=cap.slice();cap.push(lost,up,restore,recover);
const histories={empty:[],defaultDry:base,terminal:[...base,up,restore],held:[...base,lost],arbitrary:build({xNm:123456,yNm:-234567,thetaMdeg:-4321}),range:build({xNm:-250000,yNm:250000,thetaMdeg:5000}),jog:[...base,up,restore,light,{type:'jog',axis:'xNm',step:-100},{type:'jog',axis:'thetaMdeg',step:1000},{type:'z',clearanceUm:3500},{type:'z',clearanceUm:3100},a,off,p,d,r,up,restore],cap};
function canonical(raw){assert.equal(m.serialize(m.parse(raw).events),raw);return m.parse(raw)}
function ownGenerate(dir){
 fs.mkdirSync(dir,{recursive:true});const records=[],live=[];
 for(const f of fixture.records){const raw=m.serialize(histories[f.name]);assert.equal(raw,f.raw);assert.equal(sha(raw),f.sha256);const q=canonical(raw);put(path.join(dir,f.name+'.json'),raw);records.push({name:f.name,bytes:Buffer.byteLength(raw),sha256:sha(raw)});
  if(q.snapshot.report){const diagnostic=m.diagnostic(q.snapshot.report),s=JSON.stringify(diagnostic);put(path.join(dir,'live-'+f.name+'.json'),s);live.push({name:f.name,bytes:Buffer.byteLength(s),sha256:sha(s)})}
 }
 const raw=m.serialize(nearcap);assert.equal(canonical(raw).snapshot.revision,156);put(path.join(dir,'nearcap.json'),raw);
 dump(path.join(dir,'runtime-manifest.json'),{runtime:process.version,fixtureSHA256:sha(read(fixturePath)),records,live,nearcap:{sha256:sha(raw),bytes:Buffer.byteLength(raw)}});
 return {records:records.length,live:live.length,nearcapRevision:156}
}
function diffScientific(expected,actual){
 let differences=[],other=[];function walk(a,b,key=''){
  if(typeof a==='number'&&typeof b==='number'){
   if(!Number.isFinite(a)||!Number.isFinite(b)){other.push({key,a,b});return}
   if(!Object.is(a,b)){const d=Math.abs(a-b);differences.push({key,a,b,absolute:d});if(!key.startsWith('live.')||!/(?:Um|deg|overlapFraction|rmsUm|\.centers\.|\.fiducials\.)/.test(key)||d>1e-8)other.push({key,a,b,d})}
   return;
  }
  if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
   if(JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b))){other.push({key,structural:true});return}for(const k of Object.keys(a))walk(a[k],b[k],key?key+'.'+k:k);return;
  }
  if(a!==b)other.push({key,a,b})
 }walk(expected,actual);
 return {finiteAndScientificPass:other.length===0,count:differences.length,maxAbsolute:Math.max(0,...differences.map(x=>x.absolute)),differences,other,scope:'Original solver numerical diagnostic only; canonical journal accepted solely by exact string replay. No physical calibration.'}
}
function verifyDir(dir){
 const a=json(path.join(dir,'runtime-manifest.json'));assert.equal(a.fixtureSHA256,sha(read(fixturePath)));assert.equal(a.records.length,8);
 const rows=[],live=[];
 for(const f of fixture.records){const raw=read(path.join(dir,f.name+'.json')).toString('utf8'),meta=a.records.find(x=>x.name===f.name);assert.equal(raw,f.raw);assert.equal(sha(raw),meta.sha256);assert.equal(Buffer.byteLength(raw),meta.bytes);const q=canonical(raw);rows.push({name:f.name,sha256:sha(raw)});
  if(q.snapshot.report){const diag=read(path.join(dir,'live-'+f.name+'.json')),desc=a.live.find(x=>x.name===f.name);assert.equal(sha(diag),desc.sha256);assert.equal(diag.length,desc.bytes);const delta=diffScientific(m.diagnostic(q.snapshot.report),JSON.parse(diag));live.push({name:f.name,sha256:sha(diag),delta});assert.ok(delta.finiteAndScientificPass,JSON.stringify(delta.other))}
 }
 const nc=read(path.join(dir,'nearcap.json')).toString('utf8');assert.equal(nc,m.serialize(nearcap));assert.equal(sha(nc),a.nearcap.sha256);
 return {runtime:a.runtime,records:rows,live,nearcapSha:sha(nc)}
}
function verifyBrowser(dir){
 const index=json(path.join(dir,'runtime-browser.json'));assert.equal(index.fixtureSHA256,sha(read(fixturePath)));assert.equal(index.portable.length,8);assert.equal(index.peers.length,16);assert.equal(index.imports.length,4);assert.ok(index.operator.length>=4);
 const records=[],imports=[],operators=[],live=[];
 for(const f of index.portable){const raw=read(path.join(dir,f.file)).toString('utf8'),expected=fixture.records.find(x=>x.name===f.name);assert.equal(raw,expected.raw);assert.equal(sha(raw),f.sha256);const q=canonical(raw);records.push(f);
  if(q.snapshot.report){const src=read(path.join(dir,f.liveFile));assert.equal(sha(src),f.liveSHA256);const delta=diffScientific(m.diagnostic(q.snapshot.report),JSON.parse(src));live.push({name:f.name,delta});assert.ok(delta.finiteAndScientificPass,JSON.stringify(delta.other))}
 }
 for(const f of [...index.peers,...index.imports]){const raw=read(path.join(dir,f.file)).toString('utf8');assert.equal(raw,fixture.records.find(x=>x.name===f.name).raw);assert.equal(sha(raw),f.sha256);canonical(raw);(index.imports.includes(f)?imports:records).push(f)}
 for(const f of index.operator){const raw=read(path.join(dir,f.file)).toString('utf8');assert.equal(sha(raw),f.sha256);const q=canonical(raw);assert.equal(q.snapshot.revision,f.revision);operators.push(f)}
 // Actual exported full original solver diagnostic uses the actual trusted operator raw;
 // no runtime number is admitted into session.
 const trusted=canonical(read(path.join(dir,index.trustedReport.rawFile)).toString('utf8'));
 const actual=read(path.join(dir,index.trustedReport.diagnosticFile));assert.equal(sha(actual),index.trustedReport.diagnosticSHA);
 const delta=diffScientific(m.diagnostic(trusted.snapshot.report),JSON.parse(actual));assert.ok(delta.finiteAndScientificPass);live.push({name:'trusted operator diagnostic',delta});
 return {browser:index.browser,records,imports,operators,live}
}
async function framing(resultPath){
 const x=json(resultPath),raw=x.commonStateRaw,q=canonical(raw),buffer=read('public/equipment/08-04/fineplacer-lambda.glb'),rig=createRig(T,await decodeOriginal(T,buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength)),solver,{canvasFactory:null});rig.project(q.snapshot);rig.root.updateMatrixWorld(true);
 const rows=[];for(const name of ['metric-front.png','metric-rear.png','metric-left.png','metric-right.png','metric-overall.png']){
  const view=x.screens.find(v=>v.file===name);assert.ok(view);const v=view.camera,b=view.layout.canvas,camera=new T.OrthographicCamera(-v.horizontalWidthM/2,v.horizontalWidthM/2,v.horizontalWidthM*b.height/b.width/2,-v.horizontalWidthM*b.height/b.width/2,.00015,20);
  camera.position.fromArray(v.position);camera.lookAt(new T.Vector3(...v.target));camera.updateMatrixWorld(true);camera.updateProjectionMatrix();let min=[Infinity,Infinity],max=[-Infinity,-Infinity],count=0;
  rig.root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera);min=[Math.min(min[0],p.x),Math.min(min[1],p.y)];max=[Math.max(max[0],p.x),Math.max(max[1],p.y)];count++}});
  const inside=min.every(v=>v>=-1)&&max.every(v=>v<=1);rows.push({name,vertices:count,ndcMin:min,ndcMax:max,actualCamera:v,actualCSSCanvas:b,wholeModelGeometryInside:inside});assert.ok(inside,JSON.stringify(rows.at(-1)))
 }return {scope:'Exact source + authored non-text mesh projection from actual browser camera/canvas. No extra render, no texture/label occlusion or pixel ownership claim.',rows}
}
const result={runtime:process.version};
if(at('--generate'))result.generated=ownGenerate(at('--generate'));
if(at('--verify'))result.own=verifyDir(at('--verify'));
if(at('--peer'))result.peer=verifyDir(at('--peer'));
if(at('--browser'))result.browser=verifyBrowser(at('--browser'));
if(at('--framing'))result.framing=await framing(at('--framing'));
if(at('--out'))dump(at('--out'),result);
console.log(JSON.stringify({runtime:result.runtime,generated:result.generated,own:result.own?.records.length,peer:result.peer?.records.length,browser:result.browser?{records:result.browser.records.length,imports:result.browser.imports.length,operators:result.browser.operators.length,diagnostics:result.browser.live.length}:null,framing:result.framing?.rows.length}));
